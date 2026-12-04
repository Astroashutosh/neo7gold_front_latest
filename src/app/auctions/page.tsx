'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Gavel,
  Clock,
  Sparkles,
  ShieldCheck,
  Award,
  Gem,
  Search,
  Filter,
  ArrowUpRight,
  Lock,
  Building2,
  Flame,
  Coins,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import {
  fetchPublicAuctions,
  PublicAuctionItem,
  resolveProductImageUrl,
  FALLBACK_PRODUCT_IMAGE,
} from '@/lib/api';
import { encodeAuctionId } from '@/lib/auctionIdCodec';
import { useSettings } from '@/context/SettingsContext';

// Sleek Compact Live Countdown Badge Component
function CompactAuctionCountdownBadge({
  startsAt,
  endsAt,
  status,
  serverTime,
}: {
  startsAt: string;
  endsAt: string;
  status: string;
  serverTime?: string;
}) {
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

  useEffect(() => {
    const serverDelta = serverTime ? Date.now() - new Date(serverTime).getTime() : 0;

    const calculateTime = () => {
      const now = Date.now() - serverDelta;
      const startMs = new Date(startsAt).getTime();
      const endMs = new Date(endsAt).getTime();

      if (status === 'ended' || now >= endMs) {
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

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [startsAt, endsAt, status, serverTime]);

  const pad = (n: number) => String(n).padStart(2, '0');

  if (timeLeft.isEnded) {
    return (
      <span className="px-2 py-0.5 rounded-md bg-slate-950/90 backdrop-blur border border-slate-700/80 text-slate-400 text-[9.5px] font-mono font-bold whitespace-nowrap shrink-0 shadow">
        Closed
      </span>
    );
  }

  if (timeLeft.isNotStarted) {
    return (
      <span className="px-2 py-0.5 rounded-md bg-amber-500/20 backdrop-blur border border-amber-500/40 text-amber-300 text-[9.5px] font-mono font-bold whitespace-nowrap shrink-0 shadow">
        Starts in {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
        {pad(timeLeft.hours)}h:{pad(timeLeft.minutes)}m
      </span>
    );
  }

  const isUrgent = timeLeft.days === 0 && timeLeft.hours < 2;

  return (
    <div
      className={`px-2 py-0.5 rounded-md font-mono text-[9.5px] sm:text-[10px] font-bold inline-flex items-center justify-center gap-1 shadow-md backdrop-blur-md whitespace-nowrap shrink-0 ${isUrgent
        ? 'bg-red-950/95 border border-red-500/70 text-red-200 animate-pulse'
        : 'bg-slate-950/90 border border-amber-500/40 text-amber-300'
        }`}
    >
      <Clock className="w-2.5 h-2.5 text-amber-400 shrink-0" />
      <span className="whitespace-nowrap tracking-tight">
        {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
        {pad(timeLeft.hours)}h:{pad(timeLeft.minutes)}m:{pad(timeLeft.seconds)}s
      </span>
    </div>
  );
}

export default function PublicAuctionsPage() {
  const { currencySymbol, formatPrice } = useSettings();
  const [auctions, setAuctions] = useState<PublicAuctionItem[]>([]);
  const [serverTime, setServerTime] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Controls
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'scheduled' | 'ended'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'jewelry' | 'bullion'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'closing_soon' | 'price_low' | 'price_high' | 'most_bids'>(
    'closing_soon'
  );

  // Pagination Configuration: 16 items per page (4 rows x 4 cols on desktop, 8 rows x 2 cols on mobile)
  const ITEMS_PER_PAGE = 16;
  const [currentPage, setCurrentPage] = useState<number>(1);

  const loadAuctions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPublicAuctions();
      if (res.success && res.data) {
        const items = Array.isArray(res.data) ? res.data : res.data.data || [];
        setAuctions(items);
        if (res.server_time) {
          setServerTime(res.server_time);
        }
      } else {
        setError(res.message || 'Failed to load auction listings');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error while fetching auctions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuctions();
  }, []);

  // Filter & Sort Logic
  const filteredAuctions = useMemo(() => {
    let result = [...auctions];

    // Filter by Tab Status
    if (activeTab !== 'all') {
      result = result.filter((a) => a.status === activeTab);
    }

    // Filter by Category
    if (categoryFilter === 'jewelry') {
      result = result.filter((a) => Boolean(a.product?.is_jewelry));
    } else if (categoryFilter === 'bullion') {
      result = result.filter((a) => !a.product?.is_jewelry);
    }

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (a) =>
          a.product?.title?.toLowerCase().includes(q) ||
          a.product?.sku?.toLowerCase().includes(q) ||
          a.seller?.company_name?.toLowerCase().includes(q) ||
          a.product?.jewelry_attribute?.purity?.toLowerCase().includes(q) ||
          a.product?.jewelry_attribute?.metal_type?.toLowerCase().includes(q) ||
          a.product?.jewelry_attribute?.stone_type?.toLowerCase().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      const priceA = a.current_bid ? Number(a.current_bid) : Number(a.starting_price || 0);
      const priceB = b.current_bid ? Number(b.current_bid) : Number(b.starting_price || 0);

      switch (sortBy) {
        case 'closing_soon':
          return new Date(a.ends_at).getTime() - new Date(b.ends_at).getTime();
        case 'price_low':
          return priceA - priceB;
        case 'price_high':
          return priceB - priceA;
        case 'most_bids':
          return (b.valid_bids_count || 0) - (a.valid_bids_count || 0);
        default:
          return 0;
      }
    });

    return result;
  }, [auctions, activeTab, categoryFilter, searchQuery, sortBy]);

  // Reset page when any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, categoryFilter, searchQuery, sortBy]);

  // Pagination Slicing
  const totalPages = Math.max(1, Math.ceil(filteredAuctions.length / ITEMS_PER_PAGE));

  const paginatedAuctions = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAuctions.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAuctions, currentPage]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    if (typeof window !== 'undefined') {
      const topEl = document.getElementById('auction-grid-top');
      if (topEl) {
        topEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 pt-18 pb-24">
      <div className="max-w-[1380px] w-[95%] mx-auto space-y-8">
        {/* Hero Banner Section */}
        <div className="relative rounded-3xl overflow-hidden border border-amber-500/20 bg-gradient-to-b from-[#101726]/90 via-[#0B0F19]/90 to-[#07090E] p-6 sm:p-10 shadow-2xl">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 left-10 w-72 h-72 bg-amber-600/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-4xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>Neos7 Atelier Public Auction Gallery</span>
            </div>

            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extralight tracking-tight text-white leading-tight">
              Live Fine Jewelry &amp;{' '}
              <span className="font-serif italic text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-500">
                Investment Bullion Auctions
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl font-light">
              Participate in live competitive bidding on verified goldsmith masterworks, certified 24k / 18k
              fine jewelry, and LBMA-accredited investment bars. Protected by automated anti-sniping soft-close
              safeguards and minted Digital Product Passports.
            </p>

            {/* Key Trust Guarantees */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">GIA &amp; LBMA Assayed</div>
                  <div className="text-[10px] text-slate-400">German &amp; Swiss verified purity</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Soft-Close Anti-Sniping</div>
                  <div className="text-[10px] text-slate-400">3-min automatic extension</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Allocated Vault Storage</div>
                  <div className="text-[10px] text-slate-400">Zurich &amp; Frankfurt delivery</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Controls & Navigation Bar */}
        <div className="space-y-4" id="auction-grid-top">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            {/* Status Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {[
                { id: 'all', label: 'All Lots', count: auctions.length },
                {
                  id: 'active',
                  label: 'Live Bidding',
                  count: auctions.filter((a) => a.status === 'active').length,
                  live: true,
                },
                {
                  id: 'scheduled',
                  label: 'Scheduled Soon',
                  count: auctions.filter((a) => a.status === 'scheduled').length,
                },
                {
                  id: 'ended',
                  label: 'Closed & Archive',
                  count: auctions.filter((a) => a.status === 'ended').length,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold tracking-wide transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${activeTab === tab.id
                    ? 'gold-gradient-bg text-slate-950 font-bold shadow-md shadow-amber-500/15'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
                    }`}
                >
                  {tab.live && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${activeTab === tab.id
                      ? 'bg-slate-950 text-amber-300 font-bold'
                      : 'bg-slate-800 text-slate-400'
                      }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Category Sub-Filters */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none shrink-0">
              <button
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${categoryFilter === 'all'
                  ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                  : 'text-slate-400 hover:text-white'
                  }`}
              >
                All Categories
              </button>
              <button
                onClick={() => setCategoryFilter('jewelry')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${categoryFilter === 'jewelry'
                  ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                  : 'text-slate-400 hover:text-white'
                  }`}
              >
                <Gem className="w-3.5 h-3.5" />
                Fine Jewelry
              </button>
              <button
                onClick={() => setCategoryFilter('bullion')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${categoryFilter === 'bullion'
                  ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                  : 'text-slate-400 hover:text-white'
                  }`}
              >
                <Coins className="w-3.5 h-3.5" />
                Investment Bullion
              </button>
            </div>
          </div>

          {/* Search & Sort Bar */}
          <div className="p-3 sm:p-4 rounded-2xl bg-[#0C111C]/90 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by lot title, SKU, purity, or atelier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition"
              />
            </div>

            {/* Sort & Refresh */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <span className="text-xs text-slate-400 flex items-center gap-1 whitespace-nowrap">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                Sort:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-1.5 bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-xl focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                <option value="closing_soon">Closing Soonest</option>
                <option value="price_low">Starting Bid: Low to High</option>
                <option value="price_high">Starting Bid: High to Low</option>
                <option value="most_bids">Most Active Bids</option>
              </select>

              <button
                onClick={loadAuctions}
                title="Refresh Live Feeds"
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-amber-400 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Auction Cards Grid: 4 boxes on Desktop, 2 on Mobile */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
            <p className="text-slate-400 text-sm font-medium">Synchronizing live atelier auction feeds...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-center space-y-2">
            <AlertCircle className="w-6 h-6 mx-auto text-rose-400" />
            <div className="text-sm font-semibold">{error}</div>
            <button
              onClick={loadAuctions}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition mt-2 cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="py-24 text-center rounded-3xl border border-slate-800/80 bg-slate-950/40 p-8 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 mx-auto flex items-center justify-center text-amber-400">
              <Gavel className="w-8 h-8 opacity-60" />
            </div>
            <h3 className="text-lg font-bold text-white">No Auction Lots Found</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              There are currently no listed lots matching your selected filter or search query. Check back
              frequently as new fine jewelry and bullion auctions are listed daily.
            </p>
          </div>
        ) : (
          <div>
            {/* The 4-Box Desktop & 2-Box Mobile Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
              {paginatedAuctions.map((auction) => {
                const lotToken = encodeAuctionId(auction.id);
                const prod = auction.product;
                const attr = prod?.jewelry_attribute;
                const dpp = prod?.digital_passport;

                // Extract Specifications
                const purityString =
                  attr?.purity || (prod?.is_jewelry ? '18k (750)' : 'Fine Gold 999.9');
                const weightString = attr?.weight_grams
                  ? `${parseFloat(String(attr.weight_grams)).toFixed(1)}g`
                  : prod?.is_jewelry
                    ? '8.5g'
                    : '100g';
                const certString = attr?.certification ? `${attr.certification}` : 'GIA Assayed';

                const currentBidPrice = auction.current_bid
                  ? Number(auction.current_bid)
                  : Number(auction.starting_price || 0);

                const coverImage =
                  prod?.images && prod.images.length > 0
                    ? resolveProductImageUrl(prod.images[0])
                    : prod?.image_url
                      ? resolveProductImageUrl(prod.image_url)
                      : FALLBACK_PRODUCT_IMAGE;

                return (
                  <div
                    key={auction.id}
                    className="group relative rounded-2xl bg-[#090D16] border border-amber-500/20 hover:border-amber-400/50 transition-all duration-300 overflow-hidden flex flex-col justify-between shadow-lg hover:shadow-xl hover:shadow-amber-500/10"
                  >
                    {/* Compact Image Container with decreased height */}
                    <div className="relative aspect-[4/3] max-h-44 sm:max-h-48 bg-slate-950 overflow-hidden">
                      <img
                        src={coverImage}
                        alt={prod?.title || `Auction Lot #${auction.id}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                        }}
                      />

                      {/* Top Badges */}
                      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5 z-10">
                        {/* 3D WebGI Badge */}
                        {/* <Link
                          href={`/experience/?lot=${lotToken}`}
                          onClick={(e) => e.stopPropagation()}
                          className="px-2 py-0.5 rounded-md bg-slate-950/85 backdrop-blur-md border border-amber-500/40 text-amber-300 text-[9px] font-bold tracking-wider flex items-center gap-1 hover:bg-amber-500 hover:text-slate-950 transition shadow"
                          title="Open 3D WebGI inspection"
                        >
                          <Sparkles className="w-2.5 h-2.5 text-amber-400" />
                          <span>3D ✦</span>
                        </Link> */}

                        {/* Reserve Badge */}
                        {auction.reserve_met ? (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 backdrop-blur-md border border-emerald-500/40 text-emerald-300 text-[9px] font-bold shadow">
                            Reserve Met
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/15 backdrop-blur-md border border-amber-500/40 text-amber-300 text-[9px] font-bold shadow">
                            Reserve Not Met
                          </span>
                        )}
                      </div>

                      {/* Bottom Countdown Strip over Image (Guaranteed 1-Line) */}
                      <div className="absolute bottom-2 inset-x-2 flex items-center justify-center z-10 pointer-events-none">
                        <CompactAuctionCountdownBadge
                          startsAt={auction.starts_at}
                          endsAt={auction.ends_at}
                          status={auction.status}
                          serverTime={serverTime}
                        />
                      </div>
                    </div>

                    {/* Compact & Clean Body Content (Decreased Height & Refined Alignment) */}
                    <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        {/* Purity & Encrypted Lot Token Header */}
                        <div className="flex items-center justify-between text-[10px] mb-1.5 gap-1.5">
                          <span className="font-mono text-amber-400 font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 whitespace-nowrap">
                            {purityString}
                          </span>
                          <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/30 text-amber-300 whitespace-nowrap shadow-sm">
                            {lotToken}
                          </span>
                        </div>

                        {/* Title */}
                        <Link href={`/auctions/${lotToken}/`}>
                          <h2 className="text-xs sm:text-sm font-serif font-bold text-white group-hover:text-amber-400 transition line-clamp-1 leading-snug">
                            {prod?.title || `Auction Lot #${auction.id}`}
                          </h2>
                        </Link>

                        {/* Spec Pills (Weight + Assay Certification + Atelier) */}
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-[9px] font-mono text-slate-300">
                          <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 whitespace-nowrap">
                            {weightString}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-400/90 whitespace-nowrap">
                            {certString}
                          </span>
                          <span className="text-[9px] text-slate-500 truncate max-w-[80px] hidden sm:inline-block">
                            {auction.seller?.company_name || 'Neos7'}
                          </span>
                        </div>
                      </div>

                      {/* Compact Pricing Strip & Place Bid Action */}
                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <div className="flex items-baseline justify-between">
                          <div>
                            <span className="text-[8.5px] text-slate-500 uppercase tracking-wider block font-medium">
                              {auction.current_bid ? 'Current Bid' : 'Starting Bid'}
                            </span>
                            <div className="text-sm sm:text-base font-serif font-bold text-amber-300 whitespace-nowrap">
                              {formatPrice(currentBidPrice)}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-slate-400 font-mono block">
                              {auction.valid_bids_count || 0} {auction.valid_bids_count === 1 ? 'bid' : 'bids'}
                            </span>
                            <span className="text-[8.5px] text-amber-500/80 font-mono whitespace-nowrap">
                              +{currencySymbol}{Number(auction.minimum_bid_increment || 50).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <Link
                          href={`/auctions/${lotToken}/`}
                          className="w-full py-2 px-3 rounded-xl gold-gradient-bg text-slate-950 font-bold text-[11px] sm:text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:opacity-95 shadow-md transition"
                        >
                          <span>Place Bid</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls Bar */}
            <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Results Count Text */}
              <div className="text-xs text-slate-400 font-mono">
                Showing{' '}
                <strong className="text-amber-400">
                  {Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, filteredAuctions.length)}
                </strong>
                –
                <strong className="text-amber-400">
                  {Math.min(currentPage * ITEMS_PER_PAGE, filteredAuctions.length)}
                </strong>{' '}
                of <strong className="text-white">{filteredAuctions.length}</strong> Lots (16 per page)
              </div>

              {/* Page Number Buttons */}
              <div className="flex items-center gap-1.5">
                {/* Previous Button */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs font-semibold text-slate-300 hover:text-white hover:border-amber-500/40 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                {/* Page Number Pills */}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                  const isActive = p === currentPage;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handlePageChange(p)}
                      className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition flex items-center justify-center ${isActive
                        ? 'gold-gradient-bg text-slate-950 shadow-md shadow-amber-500/20'
                        : 'border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-amber-500/40 hover:text-white'
                        }`}
                    >
                      {p}
                    </button>
                  );
                })}

                {/* Next Button */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs font-semibold text-slate-300 hover:text-white hover:border-amber-500/40 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
