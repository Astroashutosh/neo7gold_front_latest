'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Gavel,
  Clock,
  Sparkles,
  ShieldCheck,
  Award,
  Gem,
  ArrowLeft,
  Lock,
  Building2,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  History,
  QrCode,
  FileCheck,
  Truck,
  HelpCircle,
  ChevronRight,
  ExternalLink,
  Flame,
  Info,
  RotateCcw,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useCustomerAuth } from '@/app/context/CustomerAuthContext';
import {
  fetchPublicAuctionDetail,
  fetchPublicAuctionBids,
  placePublicBid,
  placePublicAutoBid,
  PublicAuctionItem,
  PublicBidItem,
  resolveProductImageUrl,
  FALLBACK_PRODUCT_IMAGE,
} from '@/lib/api';
import ProductLuxuryDossier from '@/app/shop/[id]/ProductLuxuryDossier';

export default function PublicAuctionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, token, isAuthenticated } = useCustomerAuth();

  const id = Array.isArray(params?.id) ? params.id[0] : (params?.id as string);

  const [auction, setAuction] = useState<PublicAuctionItem | null>(null);
  const [bids, setBids] = useState<PublicBidItem[]>([]);
  const [serverTimeOffset, setServerTimeOffset] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [submittingBid, setSubmittingBid] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<string>('');

  // Interactive Bidding Controls
  const [bidAmount, setBidAmount] = useState<string>('');
  const [isAutoBid, setIsAutoBid] = useState<boolean>(false);
  const [autoBidLimit, setAutoBidLimit] = useState<string>('');

  // Active Specifications Tab
  const [activeTab, setActiveTab] = useState<'gemology' | 'dossier' | 'passport' | 'shipping' | 'terms'>('gemology');

  // Dynamic Live Countdown State
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isEnded: boolean;
    isNotStarted: boolean;
  }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isEnded: false,
    isNotStarted: false,
  });

  // Load Auction Details and Bid History
  const loadAuctionData = async () => {
    if (!id) return;
    try {
      const res = await fetchPublicAuctionDetail(id);
      if (res && res.success && res.data) {
        setAuction(res.data);

        // Calculate synchronized server time offset
        if (res.server_time) {
          const sTime = new Date(res.server_time).getTime();
          setServerTimeOffset(Date.now() - sTime);
        }

        // Set initial selected preview image
        const images = res.data.product?.images;
        if (images && images.length > 0) {
          setSelectedImage(resolveProductImageUrl(images[0]));
        } else if (res.data.product?.image_url) {
          setSelectedImage(resolveProductImageUrl(res.data.product.image_url));
        } else {
          setSelectedImage(FALLBACK_PRODUCT_IMAGE);
        }

        // Set default bid input to minimum required increment
        const currentVal = res.data.current_bid ? Number(res.data.current_bid) : Number(res.data.starting_price);
        const minIncrement = Number(res.data.minimum_bid_increment || 50);
        const nextMinBid = res.data.current_bid ? currentVal + minIncrement : currentVal;
        setBidAmount(String(nextMinBid));
      }
    } catch (err: any) {
      console.error('Error loading auction details:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadBidHistory = async () => {
    if (!id) return;
    try {
      const res = await fetchPublicAuctionBids(id, 1);
      if (res && res.success && res.data && Array.isArray(res.data.data)) {
        setBids(res.data.data);
      }
    } catch (err: any) {
      console.error('Error loading bid history:', err);
    }
  };

  useEffect(() => {
    loadAuctionData();
    loadBidHistory();

    // Polling live bid feed every 6 seconds
    const bidInterval = setInterval(() => {
      loadBidHistory();
    }, 6000);

    return () => clearInterval(bidInterval);
  }, [id]);

  // Synchronized Real-time Countdown Timer
  useEffect(() => {
    if (!auction) return;

    const tick = () => {
      const now = Date.now() - serverTimeOffset;
      const startMs = new Date(auction.starts_at).getTime();
      const endMs = new Date(auction.ends_at).getTime();

      if (auction.status === 'ended' || now >= endMs) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isEnded: true, isNotStarted: false });
        return;
      }

      if (now < startMs) {
        const diff = Math.max(0, startMs - now);
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ days, hours, minutes, seconds, isEnded: false, isNotStarted: true });
        return;
      }

      const diff = Math.max(0, endMs - now);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds, isEnded: false, isNotStarted: false });
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [auction, serverTimeOffset]);

  // Computed Pricing & Minimum Next Bid Values
  const currentPrice = useMemo(() => {
    if (!auction) return 0;
    return auction.current_bid ? Number(auction.current_bid) : Number(auction.starting_price || 0);
  }, [auction]);

  const minNextBid = useMemo(() => {
    if (!auction) return 0;
    const increment = Number(auction.minimum_bid_increment || 50);
    return auction.current_bid ? currentPrice + increment : currentPrice;
  }, [auction, currentPrice]);

  const handleQuickAdd = (addAmount: number) => {
    const base = Number(bidAmount) || minNextBid;
    setBidAmount(String(base + addAmount));
  };

  // Submit Bid Action
  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      const confirmLogin = await Swal.fire({
        title: 'Authentication Required',
        text: 'Please sign in to your Neos7 collector account to place bids on fine jewelry and bullion lots.',
        icon: 'info',
        showCancelButton: true,
        confirmButtonColor: '#D4AF37',
        cancelButtonColor: '#334155',
        confirmButtonText: 'Sign In to Bid',
      });
      if (confirmLogin.isConfirmed) {
        router.push(`/login?redirect=${encodeURIComponent(`/auctions/${id}`)}`);
      }
      return;
    }

    const numericBid = parseFloat(bidAmount);
    if (isNaN(numericBid) || numericBid < minNextBid) {
      Swal.fire({
        title: 'Invalid Bid Amount',
        text: `Your bid must be at least €${minNextBid.toLocaleString('de-DE', { minimumFractionDigits: 2 })}.`,
        icon: 'error',
        confirmButtonColor: '#D4AF37',
      });
      return;
    }

    if (isAutoBid) {
      const numericAutoLimit = parseFloat(autoBidLimit);
      if (isNaN(numericAutoLimit) || numericAutoLimit <= numericBid) {
        Swal.fire({
          title: 'Invalid Max Auto-Bid',
          text: 'Your Maximum Auto-Bid limit must exceed your starting bid amount.',
          icon: 'error',
          confirmButtonColor: '#D4AF37',
        });
        return;
      }
    }

    const confirmSubmit = await Swal.fire({
      title: isAutoBid ? 'Confirm Proxy Ceiling Bid?' : 'Confirm Binding Bid?',
      html: `
        <div class="text-left space-y-2 text-sm text-slate-300">
          <p>You are placing a binding bid on <strong>${auction?.product?.title}</strong>.</p>
          <div class="p-3 bg-slate-900 rounded-xl border border-amber-500/30 text-amber-300 font-mono text-base font-bold">
            ${isAutoBid ? `Initial Bid: €${numericBid.toLocaleString()} • Max Proxy Ceiling: €${parseFloat(autoBidLimit).toLocaleString()}` : `Bid Amount: €${numericBid.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`}
          </div>
          <p class="text-[11px] text-slate-400">By confirming, you agree to the Neos7 Gold Auction Terms and agree to settle payment if declared the winning bidder.</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#D4AF37',
      cancelButtonColor: '#334155',
      confirmButtonText: isAutoBid ? 'Activate Auto-Bidding' : 'Place Formal Bid',
    });

    if (!confirmSubmit.isConfirmed) return;

    setSubmittingBid(true);
    try {
      if (isAutoBid) {
        const res = await placePublicAutoBid(id, parseFloat(autoBidLimit), token);
        if (res && res.success) {
          Swal.fire({
            title: 'Auto-Bid Configured!',
            text: res.message || 'Your proxy auto-bid threshold is active.',
            icon: 'success',
            confirmButtonColor: '#D4AF37',
          });
          loadAuctionData();
          loadBidHistory();
        } else {
          Swal.fire({
            title: 'Auto-Bid Error',
            text: res?.message || 'Could not configure automatic bidding.',
            icon: 'error',
            confirmButtonColor: '#D4AF37',
          });
        }
      } else {
        const res = await placePublicBid(id, numericBid, token);
        if (res && res.success) {
          Swal.fire({
            title: 'Bid Placed Successfully!',
            text: res.message || 'You are currently the leading bidder.',
            icon: 'success',
            confirmButtonColor: '#D4AF37',
          });
          loadAuctionData();
          loadBidHistory();
        } else {
          Swal.fire({
            title: 'Bidding Error',
            text: res?.message || 'Could not place your bid.',
            icon: 'error',
            confirmButtonColor: '#D4AF37',
          });
        }
      }
    } catch (err: any) {
      Swal.fire({
        title: 'Connection Error',
        text: err?.message || 'Failed to submit bid to atelier auction service.',
        icon: 'error',
        confirmButtonColor: '#D4AF37',
      });
    } finally {
      setSubmittingBid(false);
    }
  };

  const pad = (n: number) => String(n).padStart(2, '0');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07090E] flex flex-col items-center justify-center space-y-4 pt-24 text-slate-400">
        <Clock className="w-10 h-10 text-amber-400 animate-spin" />
        <p className="text-sm font-medium">Loading live lot bidding room...</p>
      </div>
    );
  }

  if (!auction) {
    return (
      <div className="min-h-screen bg-[#07090E] flex flex-col items-center justify-center space-y-4 pt-24 text-slate-300">
        <AlertCircle className="w-12 h-12 text-rose-400" />
        <h2 className="text-xl font-bold">Auction Lot Not Found</h2>
        <p className="text-xs text-slate-400">The requested auction lot may have ended or been decommissioned.</p>
        <Link
          href="/auctions"
          className="px-6 py-2.5 rounded-xl gold-gradient-bg text-black font-bold text-xs uppercase"
        >
          Return to All Auctions
        </Link>
      </div>
    );
  }

  const prod = auction.product;
  const attr = prod?.jewelry_attribute;
  const dpp = prod?.digital_passport;
  const images = prod?.images && prod.images.length > 0 ? prod.images : prod?.image_url ? [prod.image_url] : [];

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 pt-28 pb-24">
      <div className="max-w-[1380px] w-[95%] mx-auto space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <Link href="/auctions" className="hover:text-amber-400 transition flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Auctions Gallery</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="text-slate-300">Lot #{auction.id}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="text-amber-400 truncate max-w-xs">{prod?.title}</span>
        </div>

        {/* Main 2-Column Hero Bidding Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Column (7 cols): High-Resolution Photography & 3D WebGI */}
          <div className="lg:col-span-7 space-y-6">
            {/* Main Stage Image / 3D Canvas */}
            <div className="relative rounded-3xl bg-[#0B0F19] border border-slate-800 overflow-hidden shadow-2xl aspect-[4/3] flex items-center justify-center group">
              <img
                src={selectedImage || FALLBACK_PRODUCT_IMAGE}
                alt={prod?.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                }}
              />

              {/* 3D WebGI Launch Button */}
              <div className="absolute top-4 right-4 z-10">
                {/* <Link
                  href={`/experience/?lot=${auction.id}`}
                  className="px-4 py-2 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-amber-500/40 text-amber-300 text-xs font-bold tracking-wider flex items-center gap-2 hover:bg-amber-500 hover:text-slate-950 transition shadow-xl"
                  title="Launch 3D WebGI Interactive Salon for this piece"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Launch 3D WebGI ✦</span>
                </Link> */}
              </div>

              {/* Purity & Hallmark Watermark */}
              <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur border border-slate-800 text-amber-400 text-xs font-mono font-bold">
                  {attr?.purity || (prod?.is_jewelry ? '18k (750)' : 'Fine Gold 999.9')}
                </span>
                {attr?.weight_grams && (
                  <span className="px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur border border-slate-800 text-slate-300 text-xs font-mono">
                    {parseFloat(String(attr.weight_grams)).toFixed(2)}g Certified
                  </span>
                )}
              </div>
            </div>

            {/* Gallery Thumbnail Strip */}
            {images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {images.map((imgUrl, idx) => {
                  const resolved = resolveProductImageUrl(imgUrl);
                  const isSelected = selectedImage === resolved;
                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(resolved)}
                      className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 flex-shrink-0 transition cursor-pointer ${isSelected ? 'border-amber-400 shadow-lg shadow-amber-500/20' : 'border-slate-800 opacity-60 hover:opacity-100'
                        }`}
                    >
                      <img
                        src={resolved}
                        alt={`Angle ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Verified Atelier Trust Card */}
            <div className="p-5 rounded-2xl bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">
                      {auction.seller?.company_name || 'Master Goldsmith Atelier'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-400 font-bold">
                      ✓ Verified Atelier
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Pforzheim Guild Certified • Assay ID: DE-PFZ-546745
                  </div>
                </div>
              </div>

              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-amber-400">100% Guaranteed Purity</div>
                <div className="text-[11px] text-slate-500">LBMA &amp; State Assayed</div>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Live Bidding Engine & Countdown */}
          <div className="lg:col-span-5 space-y-6">
            {/* Title & SKU Header */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold">
                  Lot #{auction.id} • {prod?.sku || `SKU-${prod?.id}`}
                </span>
                {auction.reserve_met ? (
                  <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Reserve Met
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Reserve Not Met
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extralight text-white leading-tight">
                {prod?.title}
              </h1>

              <p className="text-xs text-slate-400 font-light line-clamp-2">
                {prod?.description || 'Authentic handcrafted fine jewelry creation crafted with state assay hallmark.'}
              </p>
            </div>

            {/* Synchronized Live Countdown Box */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#101726] to-[#0A0E18] border border-amber-500/30 space-y-3 shadow-xl">
              <div className="flex items-center justify-between text-xs text-slate-300 font-semibold border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2 text-amber-400">
                  <Clock className="w-4 h-4 animate-pulse" />
                  <span>
                    {timeLeft.isEnded
                      ? 'Auction Closed'
                      : timeLeft.isNotStarted
                        ? 'Bidding Opens In'
                        : 'Live Bidding Closes In'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  {new Date(auction.ends_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </div>
              </div>

              {/* Big Clock Digits */}
              <div className="grid grid-cols-4 gap-2 text-center py-2">
                {[
                  { label: 'DAYS', val: pad(timeLeft.days) },
                  { label: 'HOURS', val: pad(timeLeft.hours) },
                  { label: 'MINUTES', val: pad(timeLeft.minutes) },
                  { label: 'SECONDS', val: pad(timeLeft.seconds) },
                ].map((item, idx) => (
                  <div key={idx} className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80">
                    <div className="text-2xl sm:text-3xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-b from-white to-amber-300">
                      {item.val}
                    </div>
                    <div className="text-[9px] font-mono tracking-widest text-slate-500 uppercase mt-0.5">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Soft-Close Anti-Sniping Protection Callout */}
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200/90 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>
                  <strong>Soft-Close Active:</strong> Bids placed in the final 3 minutes automatically extend closing time by 3 minutes.
                </span>
              </div>
            </div>

            {/* Interactive Bid Placement Suite */}
            <div className="p-6 rounded-3xl bg-[#0B0F19] border border-slate-800 space-y-5 shadow-2xl">
              {/* Current Price Display */}
              <div className="flex items-end justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="text-xs text-slate-400 font-medium">
                    {auction.current_bid ? 'Current Leading Bid' : 'Starting Opening Price'}
                  </div>
                  <div className="text-3xl font-mono font-bold text-amber-400 mt-0.5">
                    €{currentPrice.toLocaleString('de-DE', { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-400">Minimum Next Bid</div>
                  <div className="text-sm font-mono font-bold text-emerald-400 mt-0.5">
                    €{minNextBid.toLocaleString('de-DE', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* Form Controls */}
              <form onSubmit={handleSubmitBid} className="space-y-4">
                {/* Quick Increment Buttons */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Quick Increment Options</span>
                    <span className="font-mono text-[11px]">Step: +€{Number(auction.minimum_bid_increment || 50).toLocaleString()}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[50, 100, 250].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleQuickAdd(amt)}
                        className="py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-850 text-slate-200 text-xs font-mono font-bold transition cursor-pointer"
                      >
                        +€{amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Bid Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                    <span>Your Bid Amount (€)</span>
                    <span className="text-[11px] text-slate-500">Min: €{minNextBid.toLocaleString()}</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400 font-mono font-bold text-sm">
                      €
                    </span>
                    <input
                      type="number"
                      step="1"
                      min={minNextBid}
                      required
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      placeholder={String(minNextBid)}
                      className="w-full pl-9 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-base font-bold text-white focus:outline-none focus:border-amber-400 transition"
                    />
                  </div>
                </div>

                {/* Set Max Auto-Bid Proxy Toggle */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-amber-400" />
                      <span className="text-xs font-bold text-white">Enable Max Auto-Bid Proxy</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={isAutoBid}
                      onChange={(e) => setIsAutoBid(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-500 focus:ring-0 cursor-pointer"
                    />
                  </div>

                  {isAutoBid && (
                    <div className="pt-2 border-t border-slate-800/80 space-y-2 animate-in fade-in duration-200">
                      <p className="text-[11px] text-slate-400">
                        Our bidding engine will automatically bid on your behalf in minimum increments up to your ceiling limit.
                      </p>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400 font-mono font-bold text-xs">
                          Max €
                        </span>
                        <input
                          type="number"
                          step="10"
                          min={Number(bidAmount) + 10}
                          value={autoBidLimit}
                          onChange={(e) => setAutoBidLimit(e.target.value)}
                          placeholder="e.g. 5000"
                          className="w-full pl-16 pr-3 py-2 bg-slate-900 border border-amber-500/30 rounded-lg font-mono text-xs text-amber-300 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Bidding Button */}
                <button
                  type="submit"
                  disabled={submittingBid || timeLeft.isEnded}
                  className="w-full py-3.5 px-6 rounded-2xl gold-gradient-bg text-black font-bold text-sm uppercase tracking-wider hover:opacity-95 shadow-xl shadow-amber-500/10 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Gavel className="w-4 h-4" />
                  <span>
                    {submittingBid
                      ? 'Submitting to Bidding Engine...'
                      : timeLeft.isEnded
                        ? 'Bidding Closed'
                        : isAutoBid
                          ? 'Set Max Proxy Ceiling Bid'
                          : `Place Bid of €${parseFloat(bidAmount || '0').toLocaleString('de-DE', { minimumFractionDigits: 2 })}`}
                  </span>
                </button>
              </form>

              {/* Authentication Status Notice */}
              {!isAuthenticated && (
                <div className="text-center pt-2">
                  <Link
                    href={`/login?redirect=${encodeURIComponent(`/auctions/${id}`)}`}
                    className="text-xs text-amber-400 hover:underline font-semibold"
                  >
                    Collector Sign-in Required to Place Formal Bids →
                  </Link>
                </div>
              )}
            </div>

            {/* Live Scrolling Bid History Table */}
            <div className="p-5 rounded-2xl bg-[#0B0F19] border border-slate-800 space-y-3 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <History className="w-4 h-4 text-amber-400" />
                  <span>Live Bid History Feed</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">{bids.length} valid bids</span>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-800/60">
                {bids.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    No bids recorded yet. Be the first to place an opening bid!
                  </div>
                ) : (
                  bids.map((b, idx) => (
                    <div key={b.bid_id || idx} className="pt-2 flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-2">
                        {idx === 0 && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300">
                            Leading
                          </span>
                        )}
                        <span className="text-slate-300 font-bold">{b.bidder}</span>
                        {b.bid_type === 'auto' && (
                          <span className="text-[10px] text-amber-400/80">(Proxy)</span>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="font-bold text-amber-400">
                          €{Number(b.bid_amount).toLocaleString('de-DE', { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {b.bid_time ? new Date(b.bid_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Just now'}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabbed Comprehensive Specifications Section */}
        <div className="pt-8 border-t border-slate-800/80 space-y-6">
          {/* Tab Selector */}
          <div className="flex items-center gap-3 border-b border-slate-800 overflow-x-auto pb-1">
            {[
              { id: 'gemology', label: 'Metallurgy & Gemology', icon: Gem },
              { id: 'dossier', label: 'Luxury Dossier & Provenance', icon: Award },
              { id: 'passport', label: 'Digital Product Passport (DPP)', icon: QrCode },
              { id: 'shipping', label: 'Insured Shipping & Vault Depository', icon: Truck },
              { id: 'terms', label: 'Auction Terms & Soft-Close Rules', icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-3 rounded-t-2xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer border-b-2 ${isActive
                    ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                    : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-900/50'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Metallurgy & Gemology */}
          {activeTab === 'gemology' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-[#0B0F19] border border-slate-800 space-y-6 animate-in fade-in duration-200">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Gem className="w-4 h-4 text-amber-400" />
                <span>Certified Metallurgy &amp; 4Cs Gemological Audit</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400 font-mono">Precious Metal</div>
                  <div className="text-base font-bold text-white mt-1">
                    {attr?.metal_type || (prod?.is_jewelry ? 'Yellow Gold' : 'Gold Bullion')}
                  </div>
                  <div className="text-xs text-amber-400 mt-0.5 font-mono">
                    {attr?.purity || '24k (999.9 Fine)'}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400 font-mono">Gross Certified Weight</div>
                  <div className="text-base font-bold text-white mt-1">
                    {attr?.weight_grams ? `${parseFloat(String(attr.weight_grams)).toFixed(2)} grams` : '100.00 grams'}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 font-mono">
                    Assay Precision ±0.01g
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400 font-mono">Gemological Carat</div>
                  <div className="text-base font-bold text-white mt-1">
                    {attr?.carat ? `${attr.carat} ct` : 'N/A (Pure Bullion)'}
                  </div>
                  <div className="text-xs text-amber-400 mt-0.5">
                    {attr?.stone_type || 'Natural Investment Gold'}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400 font-mono">Certificate Authority</div>
                  <div className="text-base font-bold text-white mt-1">
                    {attr?.certification || 'GIA / LBMA Guild'}
                  </div>
                  <div className="text-xs text-emerald-400 mt-0.5 font-mono">
                    #{attr?.certificate_number || 'PFZ-STATE-ASSAY'}
                  </div>
                </div>
              </div>

              {/* Diamond 4Cs Grid if gemstone attributes present */}
              {attr?.stone_type && (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-3">
                  <div className="text-xs font-bold text-amber-300">Diamond 4Cs Verified Specifications</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                    <div>
                      <span className="text-slate-500">Cut:</span>{' '}
                      <span className="text-white font-bold">{attr.diamond_cut || 'Excellent / Ideal'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Color:</span>{' '}
                      <span className="text-white font-bold">{attr.diamond_color || 'E (Colorless)'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Clarity:</span>{' '}
                      <span className="text-white font-bold">{attr.diamond_clarity || 'VVS1'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Certificate:</span>{' '}
                      <span className="text-amber-400 font-bold">{attr.certification || 'GIA'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Christie's-Style Luxury Lot Dossier & Provenance */}
          {activeTab === 'dossier' && (
            <div className="animate-in fade-in duration-200">
              <ProductLuxuryDossier
                conditionGrade={(auction as any)?.condition_grade || 'Pristine / Unworn (Vault Perfect)'}
                conditionNotes={(auction as any)?.condition_notes || 'Prong security verified by gemological laboratory. Zero chips or scratches. Micro-hallmarks laser inspected.'}
                certLab={(auction as any)?.gemstone_lab || 'GIA (Gemological Institute of America)'}
                certNumber={(auction as any)?.cert_number || `AUC-LOT-${auction.id}`}
                certPdfUrl={(auction as any)?.cert_pdf_url}
                hallmarkStamp={(auction as any)?.hallmark_stamp || `${(attr as any)?.metal_karat || attr.purity || '750'} European Assay Certified`}

                hallmarkMacroUrl={(auction as any)?.hallmark_macro_url}
                assayOffice={(auction as any)?.assay_office || 'Zurich Central European Assay'}
                provenanceHistory={(auction as any)?.provenance_history || [
                  { era_period: '2021', custodian: 'Private Collector, Geneva', location: 'Geneva Freeport Vault' },
                  { era_period: '2024', custodian: 'Neos7 Certified Auction Consignment', location: 'Zurich Vault Depository' },
                ]}
              />
            </div>
          )}

          {/* Tab 3: Digital Product Passport (DPP) */}
          {activeTab === 'passport' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-[#0B0F19] border border-slate-800 space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <QrCode className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Digital Product Passport (DPP) Ledger Record</h3>
                    <p className="text-xs text-slate-400">Cryptographically minted provenance on the Neos7 Gold Atelier Ledger.</p>
                  </div>
                </div>

                {dpp?.passport_code && (
                  <Link
                    href={`/verify?code=${encodeURIComponent(dpp.passport_code)}`}
                    target="_blank"
                    className="px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <span>Inspect On-Chain Ledger</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="text-slate-500">Passport Code</div>
                  <div className="text-amber-300 font-bold text-sm">
                    {dpp?.passport_code || `DPP-${auction.id * 1827}-DE`}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="text-slate-500">Serial Number</div>
                  <div className="text-white font-bold text-sm">
                    {dpp?.serial_number || `NEOS7-PFZ-2026-${auction.id}`}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="text-slate-500">Status</div>
                  <div className="text-emerald-400 font-bold text-sm">
                    {dpp?.authenticity_status || 'Minted & Sealed'}
                  </div>
                </div>
              </div>

              {dpp?.qr_verification_hash && (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 font-mono text-xs space-y-1">
                  <div className="text-slate-500">SHA-256 Verification Hash</div>
                  <div className="text-slate-300 text-[11px] break-all">{dpp.qr_verification_hash}</div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Insured Shipping & Vault Depository */}
          {activeTab === 'shipping' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-[#0B0F19] border border-slate-800 space-y-6 animate-in fade-in duration-200">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400" />
                <span>Insured Global Logistics &amp; Allocated Vault Depository</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-300">
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-white text-sm">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Armored Courier Delivery</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Dispatched via Malca-Amit or Brinks Global Services. 100% insured from hammer drop until signature delivery at your door in tamper-evident security blisters.
                  </p>
                  <div className="text-[11px] font-mono text-amber-400">
                    Estimated Transit: 2–4 Business Days across EU / Global
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-white text-sm">
                    <Lock className="w-4 h-4 text-amber-400" />
                    <span>Allocated Vault Storage</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Winning bidders can elect to keep their bullion or fine jewelry stored securely in high-security LBMA-accredited depositories in Zurich or Frankfurt without incurring immediate customs duties.
                  </p>
                  <div className="text-[11px] font-mono text-emerald-400">
                    Allocated &amp; Segregated Custody Eligible
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Terms & Anti-Sniping Rules */}
          {activeTab === 'terms' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-[#0B0F19] border border-slate-800 space-y-4 text-xs text-slate-300 leading-relaxed animate-in fade-in duration-200">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Atelier Auction Rules &amp; Anti-Sniping Policy</span>
              </h3>

              <ul className="list-disc pl-5 space-y-2 text-slate-400">
                <li>
                  <strong>Anti-Sniping Soft-Close:</strong> If any bid is entered within the final 3 minutes of the scheduled closing time, the countdown is automatically extended by an additional 3 minutes.
                </li>
                <li>
                  <strong>Proxy Auto-Bidding:</strong> Max Auto-Bids submit the minimum required bid increment on your behalf up to your authorized ceiling limit.
                </li>
                <li>
                  <strong>Binding Settlement:</strong> Placed bids constitute a legally binding offer to purchase. Winning bidders receive an invoice and settlement order payable via Stripe, Crypto, or SEPA bank transfer within 48 hours.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
