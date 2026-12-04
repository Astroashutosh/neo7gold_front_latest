'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Gavel,
  Clock,
  Sparkles,
  ShieldCheck,
  Award,
  Gem,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  ExternalLink,
  Flame,
  Truck,
  Building2,
  RefreshCw,
  X,
  CreditCard,
  Lock,
  ChevronRight,
  History,
  SlidersHorizontal,
  DollarSign,
  AlertTriangle,
  Copy,
  Check,
  Eye,
  Shield,
  Zap,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '@/context/AuthContext';
import { useCustomerAuth } from '@/app/context/CustomerAuthContext';
import { useSettings } from '@/context/SettingsContext';
import {
  fetchCustomerAuctions,
  cancelCustomerAutoBid,
  checkoutWonAuction,
  placePublicBid,
  CustomerAuctionSummary,
  CustomerActiveBidItem,
  CustomerWonAuctionItem,
  CustomerBidHistoryItem,
  CustomerAutoBidItem,
  resolveProductImageUrl,
  FALLBACK_PRODUCT_IMAGE,
} from '@/lib/api';

// Live Countdown Badge Component for Active Lots
function LotCountdownTicker({ endsAt, status }: { endsAt: string; status: string }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isEnded: boolean;
  }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isEnded: false,
  });

  useEffect(() => {
    const calculate = () => {
      const diff = Math.max(0, new Date(endsAt).getTime() - Date.now());
      if (status === 'ended' || diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isEnded: true });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds, isEnded: false });
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [endsAt, status]);

  const pad = (n: number) => String(n).padStart(2, '0');

  if (timeLeft.isEnded) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 text-xs font-mono font-bold">
        <Clock className="w-3.5 h-3.5" />
        <span>Bidding Closed</span>
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold shadow-sm">
      <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
      <span>
        {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
        {pad(timeLeft.hours)}h : {pad(timeLeft.minutes)}m : {pad(timeLeft.seconds)}s
      </span>
      <span className="text-[10px] text-amber-500/80 font-sans uppercase tracking-wider font-semibold">
        Remaining
      </span>
    </div>
  );
}

function CustomerAuctionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currency, currencySymbol, formatPrice } = useSettings();
  const mainAuth = useAuth();
  const customerAuth = useCustomerAuth();

  const user = mainAuth?.user || customerAuth?.user;
  const token = mainAuth?.token || customerAuth?.token;
  const isAuthenticated = !!(mainAuth?.user || customerAuth?.user);
  const isLoading = (mainAuth?.isLoading ?? false) && (customerAuth?.isLoading ?? false);

  // Active Tab: 'bids' | 'won' | 'history' | 'autobids'
  const initialTab = searchParams.get('tab') || 'bids';
  const [activeTab, setActiveTab] = useState<'bids' | 'won' | 'history' | 'autobids'>(
    ['bids', 'won', 'history', 'autobids'].includes(initialTab)
      ? (initialTab as any)
      : 'bids'
  );

  const handleTabChange = (tab: 'bids' | 'won' | 'history' | 'autobids') => {
    setActiveTab(tab);
    router.replace(`/dashboard/customer/auctions/?tab=${tab}`, { scroll: false });
  };

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['bids', 'won', 'history', 'autobids'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [summary, setSummary] = useState<CustomerAuctionSummary>({
    active_bids_count: 0,
    leading_count: 0,
    outbid_count: 0,
    won_count: 0,
    unpaid_won_count: 0,
  });
  const [activeBids, setActiveBids] = useState<CustomerActiveBidItem[]>([]);
  const [wonAuctions, setWonAuctions] = useState<CustomerWonAuctionItem[]>([]);
  const [bidHistory, setBidHistory] = useState<CustomerBidHistoryItem[]>([]);
  const [autoBids, setAutoBids] = useState<CustomerAutoBidItem[]>([]);

  // Quick Counter-Bid Modal State
  const [quickBidItem, setQuickBidItem] = useState<CustomerActiveBidItem | null>(null);
  const [counterBidAmount, setCounterBidAmount] = useState<number>(0);
  const [submittingBid, setSubmittingBid] = useState<boolean>(false);

  // Won Lot Checkout Modal State
  const [checkoutLot, setCheckoutLot] = useState<CustomerWonAuctionItem | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<'armored_delivery' | 'vault_custody'>('armored_delivery');
  const [submittingCheckout, setSubmittingCheckout] = useState<boolean>(false);

  // Copied Token State
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const handleCopyToken = (tokenStr: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(tokenStr);
      setCopiedToken(tokenStr);
      setTimeout(() => setCopiedToken(null), 2000);
    }
  };

  // Load Customer Auctions Data
  const loadData = async (isManualRefresh = false) => {
    if (!token) return;
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetchCustomerAuctions(token, user?.id);
      if (res.success && res.data) {
        setSummary(res.data.summary);
        setActiveBids(res.data.active_bids || []);
        setWonAuctions(res.data.won_auctions || []);
        setAutoBids(res.data.auto_bids || []);
        setBidHistory(res.data.bid_history?.items || []);
      }
    } catch (err: any) {
      console.error('Failed to load customer auctions:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && token) {
      loadData();
    } else if (!isLoading && !isAuthenticated) {
      setLoading(false);
    }
  }, [isAuthenticated, isLoading, token, user?.id]);

  // Open Quick Counter-Bid Modal
  const handleOpenCounterBid = (item: CustomerActiveBidItem) => {
    setQuickBidItem(item);
    setCounterBidAmount(item.next_minimum_bid);
  };

  // Submit Quick Counter Bid
  const handleSubmitCounterBid = async () => {
    if (!quickBidItem || !token) return;
    if (counterBidAmount < quickBidItem.next_minimum_bid) {
      Swal.fire({
        icon: 'error',
        title: 'Bid Below Minimum',
        text: `The minimum acceptable next bid is ${formatPrice(quickBidItem.next_minimum_bid)}.`,
        background: '#0d131f',
        color: '#f3f4f6',
        confirmButtonColor: '#d4af37',
      });
      return;
    }

    setSubmittingBid(true);
    try {
      const res = await placePublicBid(quickBidItem.auction_id, counterBidAmount, token);
      if (res.success) {
        await Swal.fire({
          icon: 'success',
          title: 'Leading Bid Placed!',
          text: `You are now the leading bidder at ${formatPrice(counterBidAmount)}!`,
          background: '#0d131f',
          color: '#f3f4f6',
          confirmButtonColor: '#d4af37',
        });
        setQuickBidItem(null);
        loadData(true);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Bid Rejected',
          text: res.message || 'Unable to place bid.',
          background: '#0d131f',
          color: '#f3f4f6',
          confirmButtonColor: '#d4af37',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Bidding Error',
        text: err?.message || 'A network error occurred while placing your bid.',
        background: '#0d131f',
        color: '#f3f4f6',
        confirmButtonColor: '#d4af37',
      });
    } finally {
      setSubmittingBid(false);
    }
  };

  // Cancel Auto-Bid Proxy
  const handleCancelAutoBid = async (autoBidId: number) => {
    const confirm = await Swal.fire({
      title: 'Cancel Proxy Auto-Bid?',
      text: 'Our bidding engine will stop placing automatic raises on your behalf for this lot.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Cancel Proxy',
      cancelButtonText: 'Keep Active',
      background: '#0d131f',
      color: '#f3f4f6',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#374151',
    });

    if (!confirm.isConfirmed || !token) return;

    try {
      const res = await cancelCustomerAutoBid(autoBidId, token);
      if (res.success) {
        Swal.fire({
          icon: 'success',
          title: 'Proxy Cancelled',
          text: 'Your automatic proxy rule has been deactivated.',
          background: '#0d131f',
          color: '#f3f4f6',
          confirmButtonColor: '#d4af37',
        });
        loadData(true);
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err?.message || 'Could not cancel proxy auto-bid.',
        background: '#0d131f',
        color: '#f3f4f6',
        confirmButtonColor: '#d4af37',
      });
    }
  };

  // Proceed to Checkout for Won Lot
  const handleStartCheckout = async () => {
    if (!checkoutLot || !token) return;
    setSubmittingCheckout(true);

    try {
      const res = await checkoutWonAuction(checkoutLot.auction_id, deliveryMode, token);
      if (res.success && res.data?.checkout_url) {
        setCheckoutLot(null);
        await Swal.fire({
          icon: 'success',
          title: 'Settlement Invoice Ready',
          text: `Settlement order ${res.data.order_number || ''} generated successfully!`,
          background: '#0d131f',
          color: '#f3f4f6',
          confirmButtonColor: '#d4af37',
          timer: 1800,
          showConfirmButton: false,
        });
        loadData();
        router.push(res.data.checkout_url);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Checkout Initialization Failed',
          text: res.message || 'Unable to generate settlement invoice.',
          background: '#0d131f',
          color: '#f3f4f6',
          confirmButtonColor: '#d4af37',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err?.message || 'Failed to initiate settlement checkout.',
        background: '#0d131f',
        color: '#f3f4f6',
        confirmButtonColor: '#d4af37',
      });
    } finally {
      setSubmittingCheckout(false);
    }
  };

  if (!isLoading && !isAuthenticated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-center w-full">
        <div className="max-w-md w-full luxury-glass border border-amber-500/30 rounded-3xl p-8 shadow-2xl bg-[#0a0e17]">
          <div className="w-16 h-16 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto mb-4 text-amber-400">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-serif text-white mb-2 font-bold">Collector Access Required</h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            Please authenticate to view your live competitive bids, monitor active auction lots, and access settlement invoices.
          </p>
          <Link
            href="/login/"
            className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-xl gold-gradient-bg text-slate-950 font-bold uppercase tracking-wider text-xs shadow-lg hover:brightness-110 transition-all"
          >
            <span>Collector Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-16">
      {/* 1. Full-Width Editorial Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-6 w-full">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
              <Gavel className="w-3 h-3 text-amber-500" />
              <span>Haute Joaillerie &amp; Bullion Bidding Hub</span>
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              • German &amp; Swiss Assayed Purity • Real-Time Soft-Close Engine
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="text-amber-500 font-serif">⚖️</span>
            <span>My Auction Holdings &amp; Live Bids</span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-4xl leading-relaxed">
            Master collector ledger for your active competitive bids, automated proxy ceiling rules, and settlement options (Brink&apos;s Armored Delivery or Zurich Bonded Vault Custody).
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/40 bg-white dark:bg-[#0A0E17] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
            title="Refresh Live Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-amber-500' : ''}`} />
            <span>Refresh Ledger</span>
          </button>

          <Link
            href="/auctions"
            className="px-5 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md hover:brightness-110 transition-all"
          >
            <Flame className="w-3.5 h-3.5 text-red-700 fill-red-700" />
            <span>Browse Live Lots</span>
          </Link>
        </div>
      </div>

      {/* 2. Full-Width 4-Column Luxury KPI Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
        {/* KPI 1: Active Lots */}
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Active Lots in Play
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Gavel className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-3">
            <span className="text-3xl font-serif font-black text-slate-900 dark:text-white">
              {summary.active_bids_count}
            </span>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
              lots active
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1">
            Competitive bids currently placed
          </span>
        </div>

        {/* KPI 2: Currently Leading */}
        <div className="luxury-glass p-5 rounded-2xl border border-emerald-500/30 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span>Currently Leading</span>
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-3">
            <span className="text-3xl font-serif font-black text-emerald-600 dark:text-emerald-300">
              {summary.leading_count}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400/90 font-bold">
              highest bidder
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1">
            Winning position in live hammer queue
          </span>
        </div>

        {/* KPI 3: Outbid Alerts */}
        <div className="luxury-glass p-5 rounded-2xl border border-red-500/30 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-2xl group-hover:bg-red-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1.5">
              <span>Outbid Alerts</span>
              {summary.outbid_count > 0 && (
                <span className="animate-pulse px-1.5 py-0.5 rounded text-[9px] font-black bg-red-500/20 text-red-400 border border-red-500/40">
                  ACTION
                </span>
              )}
            </span>
            <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-3">
            <span className="text-3xl font-serif font-black text-red-600 dark:text-red-400">
              {summary.outbid_count}
            </span>
            <span className="text-xs text-red-500/90 font-bold">
              counter-bid needed
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1">
            Another collector has raised the bid
          </span>
        </div>

        {/* KPI 4: Won Masterworks */}
        <div className="luxury-glass p-5 rounded-2xl border border-amber-500/30 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>Won Masterworks</span>
              {summary.unpaid_won_count > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/40">
                  {summary.unpaid_won_count} UNPAID
                </span>
              )}
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mt-3">
            <span className="text-3xl font-serif font-black text-amber-600 dark:text-amber-300">
              {summary.won_count}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-bold">
              lots secured
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1">
            Hammer awarded to your collector UID
          </span>
        </div>
      </div>

      {/* 3. Full-Width Navigation Tabs Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800/80 pb-3 flex items-center justify-between gap-4 overflow-x-auto scrollbar-none w-full">
        <div className="flex items-center gap-2">
          {/* Tab 1: Active Bids */}
          <button
            type="button"
            onClick={() => handleTabChange('bids')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'bids'
                ? 'gold-gradient-bg text-slate-950 shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <Gavel className="w-4 h-4" />
            <span>Active Bids</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              activeTab === 'bids' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-amber-400'
            }`}>
              {summary.active_bids_count || activeBids.length}
            </span>
          </button>

          {/* Tab 2: Won Lots */}
          <button
            type="button"
            onClick={() => handleTabChange('won')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'won'
                ? 'gold-gradient-bg text-slate-950 shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Won Lots</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              activeTab === 'won' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-amber-400'
            }`}>
              {summary.won_count || wonAuctions.length}
            </span>
            {summary.unpaid_won_count > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            )}
          </button>

          {/* Tab 3: Proxy Auto-Bids */}
          <button
            type="button"
            onClick={() => handleTabChange('autobids')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'autobids'
                ? 'gold-gradient-bg text-slate-950 shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Proxy Auto-Bids</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              activeTab === 'autobids' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-purple-400'
            }`}>
              {autoBids.length}
            </span>
          </button>

          {/* Tab 4: Bid Archive Ledger */}
          <button
            type="button"
            onClick={() => handleTabChange('history')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'history'
                ? 'gold-gradient-bg text-slate-950 shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Bid Archive Ledger</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              activeTab === 'history' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}>
              {summary.total_bids_count || bidHistory.length}
            </span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 font-mono">
          <span>Server Sync: Active</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        </div>
      </div>

      {/* 4. Tab Contents */}

      {/* TAB 1: ACTIVE BIDS */}
      {activeTab === 'bids' && (
        <div className="w-full">
          {loading ? (
            <div className="py-24 text-center text-slate-500 w-full luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80">
              <RefreshCw className="w-9 h-9 animate-spin mx-auto text-amber-500 mb-3" />
              <p className="text-sm font-medium">Synchronizing live competitive lots...</p>
            </div>
          ) : activeBids.length === 0 ? (
            <div className="py-20 text-center luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80 p-8 w-full bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4 text-amber-500">
                <Gavel className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-2">
                No Active Bids in Progress
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
                You are not currently competing in any live auction lots. Discover verified fine jewelry, royal gold signets, and investment bullion in our public salons.
              </p>
              <Link
                href="/auctions"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gold-gradient-bg text-slate-950 font-bold uppercase tracking-wider text-xs shadow-lg hover:brightness-110"
              >
                <span>Explore Live Public Auctions</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4 w-full">
              {activeBids.map((item) => {
                const imgUrl = resolveProductImageUrl(item.images);

                return (
                  <div
                    key={item.auction_id}
                    className={`luxury-glass rounded-2xl border transition-all shadow-md relative overflow-hidden group w-full ${
                      item.is_leading
                        ? 'border-emerald-500/40 bg-gradient-to-r from-emerald-950/15 via-white/95 dark:via-[#0A0E17]/95 to-white/95 dark:to-[#0A0E17]/95 hover:border-emerald-400'
                        : item.is_outbid
                        ? 'border-red-500/40 bg-gradient-to-r from-red-950/15 via-white/95 dark:via-[#0A0E17]/95 to-white/95 dark:to-[#0A0E17]/95 hover:border-red-400'
                        : 'border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0A0E17]/90'
                    }`}
                  >
                    <div className="p-5 sm:p-6 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-6 w-full">
                      {/* Left: Thumbnail & Visual Badge */}
                      <div className="flex items-start sm:items-center gap-4 sm:gap-6 flex-1 min-w-0">
                        <Link
                          href={`/auctions/${item.lot_token}/`}
                          className="shrink-0 relative group/thumb block rounded-2xl overflow-hidden border border-amber-500/25 shadow-md"
                        >
                          <img
                            src={imgUrl}
                            alt={item.title}
                            className="w-24 h-24 sm:w-28 sm:h-28 object-cover group-hover/thumb:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }}
                          />
                          {item.is_leading ? (
                            <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-ping" />
                              <span>Leading</span>
                            </span>
                          ) : item.is_outbid ? (
                            <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black uppercase tracking-wider shadow-lg animate-pulse flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Outbid</span>
                            </span>
                          ) : null}
                        </Link>

                        {/* Middle: Rich Specifications & Metadata */}
                        <div className="min-w-0 flex-1">
                          {/* Top Tag Row */}
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            {/* Lot Token Pill with Copy */}
                            <button
                              type="button"
                              onClick={() => handleCopyToken(item.lot_token)}
                              className="px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-mono font-bold tracking-wider flex items-center gap-1.5 hover:bg-amber-500/25 transition-colors"
                              title="Click to copy encrypted Lot ID"
                            >
                              <span>{item.lot_token}</span>
                              {copiedToken === item.lot_token ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3 text-amber-500/70" />
                              )}
                            </button>

                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              · Atelier: <strong className="text-slate-700 dark:text-slate-200">{item.seller.name}</strong>
                            </span>

                            {item.has_auto_bid && (
                              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/40 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                                <Zap className="w-3 h-3 text-purple-400" />
                                <span>Proxy Ceiling: {formatPrice(item.auto_bid_max)}</span>
                              </span>
                            )}
                          </div>

                          {/* Lot Title */}
                          <Link
                            href={`/auctions/${item.lot_token}/`}
                            className="text-base sm:text-xl font-serif font-bold text-slate-900 dark:text-white hover:text-amber-500 dark:hover:text-amber-300 transition-colors line-clamp-1 block"
                          >
                            {item.title}
                          </Link>

                          {/* Spec Badges Row */}
                          <div className="flex items-center gap-2.5 mt-2.5 flex-wrap text-xs">
                            {item.jewelry_attribute?.metal_purity && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700">
                                <Gem className="w-3.5 h-3.5 text-amber-500" />
                                <span>{item.jewelry_attribute.metal_purity}</span>
                              </span>
                            )}

                            {item.jewelry_attribute?.gross_weight_grams && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700 font-mono">
                                <span>{item.jewelry_attribute.gross_weight_grams}g Certified</span>
                              </span>
                            )}

                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-bold">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                              <span>GIA / State Assayed</span>
                            </span>

                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[11px] font-bold">
                              <Shield className="w-3.5 h-3.5 text-amber-500" />
                              <span>3-Min Soft-Close Active</span>
                            </span>
                          </div>

                          {/* Live Dynamic Countdown Clock */}
                          <div className="mt-3 flex items-center gap-3">
                            <LotCountdownTicker endsAt={item.ends_at} status={item.status} />
                          </div>
                        </div>
                      </div>

                      {/* Right: Bidding Ledger & Action Console */}
                      <div className="flex flex-col sm:flex-row xl:flex-col items-start sm:items-center xl:items-end justify-between xl:justify-center gap-4 shrink-0 pt-4 xl:pt-0 border-t xl:border-t-0 border-slate-200 dark:border-slate-800/80 min-w-[260px]">
                        {/* Price Panel */}
                        <div className="text-left xl:text-right w-full sm:w-auto xl:w-full">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                            Current Highest Bid
                          </span>
                          <div className="text-2xl sm:text-3xl font-serif font-black text-slate-900 dark:text-white">
                            {formatPrice(item.current_bid)}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Your Last Bid:{' '}
                            <strong className="text-slate-800 dark:text-slate-200 font-serif">
                              {formatPrice(item.user_highest_bid)}
                            </strong>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2.5 w-full sm:w-auto xl:w-full justify-start sm:justify-end">
                          {item.is_outbid ? (
                            <button
                              type="button"
                              onClick={() => handleOpenCounterBid(item)}
                              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-red-600/30 transition-all flex items-center gap-1.5"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>Counter-Bid (+{currencySymbol}{item.minimum_bid_increment})</span>
                            </button>
                          ) : (
                            <span className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-300 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              <span>Leading High Bidder</span>
                            </span>
                          )}

                          <Link
                            href={`/auctions/${item.lot_token}/`}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-amber-500/50 text-slate-800 dark:text-slate-200 text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <span>Live Salon</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WON LOTS */}
      {activeTab === 'won' && (
        <div className="w-full">
          {loading ? (
            <div className="py-24 text-center text-slate-500 w-full luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80">
              <RefreshCw className="w-9 h-9 animate-spin mx-auto text-amber-500 mb-3" />
              <p className="text-sm font-medium">Loading won masterworks...</p>
            </div>
          ) : wonAuctions.length === 0 ? (
            <div className="py-20 text-center luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80 p-8 w-full bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4 text-amber-500">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-2">
                No Won Lots Secured Yet
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
                When you win a live auction lot at the fall of the hammer, it will appear here for settlement, certificate issuance, and delivery or vault depository instructions.
              </p>
              <Link
                href="/auctions"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gold-gradient-bg text-slate-950 font-bold uppercase tracking-wider text-xs shadow-lg hover:brightness-110"
              >
                <span>Participate in Live Auctions</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4 w-full">
              {wonAuctions.map((item) => {
                const imgUrl = resolveProductImageUrl(item.images);
                const isPaid = item.payment_status === 'paid';

                return (
                  <div
                    key={item.auction_id}
                    className="luxury-glass rounded-2xl border border-amber-500/40 bg-white/90 dark:bg-[#0A0E17]/90 p-5 sm:p-6 shadow-xl relative overflow-hidden w-full"
                  >
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 w-full">
                      <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
                        <Link
                          href={`/auctions/${item.lot_token}/`}
                          className="shrink-0 relative group rounded-2xl overflow-hidden border border-amber-500/40 block"
                        >
                          <img
                            src={imgUrl}
                            alt={item.title}
                            className="w-24 h-24 sm:w-28 sm:h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                            }}
                          />
                          <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-md">
                            🏆 Won
                          </span>
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-mono font-bold tracking-wider">
                              {item.lot_token}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              · Atelier: <strong className="text-slate-700 dark:text-slate-200">{item.seller.name}</strong>
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                isPaid
                                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/40'
                                  : 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40'
                              }`}
                            >
                              {isPaid ? 'Payment Settled' : 'Payment Awaiting Settlement'}
                            </span>
                          </div>

                          <Link
                            href={`/auctions/${item.lot_token}/`}
                            className="text-base sm:text-xl font-serif font-bold text-slate-900 dark:text-white hover:text-amber-500 dark:hover:text-amber-300 transition-colors line-clamp-1 block"
                          >
                            {item.title}
                          </Link>

                          <div className="flex items-center gap-4 mt-2.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                              Winning Hammer Price:{' '}
                              <strong className="text-amber-600 dark:text-amber-300 text-sm font-bold font-serif">
                                {formatPrice(item.final_price)}
                              </strong>
                            </span>
                            {item.payment_due_at && !isPaid && (
                              <span className="flex items-center gap-1.5 text-red-500 font-semibold">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Deadline: {new Date(item.payment_due_at).toLocaleString()}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full lg:w-auto justify-end border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-200 dark:border-slate-800">
                        {isPaid ? (
                          <Link
                            href="/dashboard/customer/orders/"
                            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-amber-500 text-slate-800 dark:text-slate-200 text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2"
                          >
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            <span>View Order &amp; Delivery</span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCheckoutLot(item);
                              setDeliveryMode('armored_delivery');
                            }}
                            className="px-6 py-3 rounded-xl gold-gradient-bg text-slate-950 font-bold uppercase tracking-wider text-xs shadow-lg hover:brightness-110 transition-all flex items-center gap-2"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>Proceed to Secure Checkout</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PROXY AUTO-BIDS */}
      {activeTab === 'autobids' && (
        <div className="w-full">
          {loading ? (
            <div className="py-24 text-center text-slate-500 w-full luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80">
              <RefreshCw className="w-9 h-9 animate-spin mx-auto text-amber-500 mb-3" />
              <p className="text-sm font-medium">Loading proxy configurations...</p>
            </div>
          ) : autoBids.length === 0 ? (
            <div className="py-20 text-center luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80 p-8 w-full bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <div className="w-16 h-16 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4 text-purple-400">
                <SlidersHorizontal className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-2">
                No Proxy Rules Configured
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
                You can configure a secret maximum proxy ceiling on any live lot detail page. Our bidding engine will automatically place incremental counter-raises on your behalf up to your ceiling.
              </p>
              <Link
                href="/auctions"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gold-gradient-bg text-slate-950 font-bold uppercase tracking-wider text-xs shadow-lg hover:brightness-110"
              >
                <span>Browse Live Lots</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4 w-full">
              {autoBids.map((ab) => (
                <div
                  key={ab.id}
                  className="luxury-glass rounded-2xl border border-purple-500/30 bg-white/90 dark:bg-[#0A0E17]/90 p-5 sm:p-6 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 w-full"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="px-2.5 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/40 text-xs font-mono font-bold tracking-wider">
                        {ab.lot_token}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        · Configured: {new Date(ab.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <Link
                      href={`/auctions/${ab.lot_token}/`}
                      className="text-base sm:text-xl font-serif font-bold text-slate-900 dark:text-white hover:text-amber-500 line-clamp-1"
                    >
                      {ab.lot_title}
                    </Link>

                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Current Hammer Bid:{' '}
                        <strong className="text-slate-800 dark:text-slate-200 font-serif">
                          {formatPrice(ab.current_auction_bid)}
                        </strong>
                      </span>
                      <span>
                        Configured Proxy Ceiling:{' '}
                        <strong className="text-purple-600 dark:text-purple-300 font-bold font-serif">
                          {formatPrice(ab.maximum_bid)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleCancelAutoBid(ab.id)}
                      className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 text-xs font-bold uppercase tracking-wider transition-all"
                    >
                      Cancel Proxy
                    </button>
                    <Link
                      href={`/auctions/${ab.lot_token}/`}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 text-xs font-bold uppercase tracking-wider transition-all"
                    >
                      View Lot
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BID ARCHIVE LEDGER */}
      {activeTab === 'history' && (
        <div className="w-full">
          {loading ? (
            <div className="py-24 text-center text-slate-500 w-full luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80">
              <RefreshCw className="w-9 h-9 animate-spin mx-auto text-amber-500 mb-3" />
              <p className="text-sm font-medium">Loading bid ledger archive...</p>
            </div>
          ) : bidHistory.length === 0 ? (
            <div className="py-20 text-center luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80 p-8 w-full bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <div className="w-16 h-16 rounded-full bg-slate-500/10 border border-slate-500/20 flex items-center justify-center mx-auto mb-4 text-slate-500">
                <History className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-2">
                No Past Bids Recorded
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Every bid you place is cryptographically recorded in this ledger with timestamps and verification codes.
              </p>
            </div>
          ) : (
            <div className="luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800/80 overflow-hidden shadow-md w-full bg-white/90 dark:bg-[#0A0E17]/90">
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/60">
                      <th className="py-3.5 px-5">Lot ID</th>
                      <th className="py-3.5 px-5">Jewelry / Bullion Piece</th>
                      <th className="py-3.5 px-5">Bid Amount</th>
                      <th className="py-3.5 px-5">Execution Type</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-xs">
                    {bidHistory.map((b) => (
                      <tr key={b.bid_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-5 font-mono font-bold text-amber-600 dark:text-amber-400">
                          {b.lot_token ? (
                            <Link href={`/auctions/${b.lot_token}/`} className="hover:underline">
                              {b.lot_token}
                            </Link>
                          ) : (
                            `#${b.auction_id}`
                          )}
                        </td>
                        <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-white max-w-md truncate">
                          {b.lot_title}
                        </td>
                        <td className="py-3.5 px-5 font-serif font-bold text-slate-900 dark:text-white">
                          {formatPrice(b.bid_amount)}
                        </td>
                        <td className="py-3.5 px-5 text-slate-500 dark:text-slate-400 capitalize">
                          {b.bid_type === 'auto' ? '🤖 Proxy Auto' : '👤 Manual'}
                        </td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              b.status === 'valid'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-slate-500 dark:text-slate-400 font-mono">
                          {new Date(b.bid_time).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Counter-Bid Modal */}
      {quickBidItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0c101c] border border-amber-500/30 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setQuickBidItem(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Flame className="w-4 h-4 text-red-500" />
              <span>Instant Counter-Bid Raise</span>
            </div>
            <h3 className="text-xl font-serif text-white mb-1">{quickBidItem.title}</h3>
            <p className="text-xs text-slate-400 mb-4">
              Lot {quickBidItem.lot_token} · Atelier {quickBidItem.seller.name}
            </p>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 mb-5">
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Current Leading Bid</span>
                <span className="text-white font-bold">{formatPrice(quickBidItem.current_bid)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Minimum Required Raise (+{currencySymbol}{quickBidItem.minimum_bid_increment})</span>
                <span className="text-emerald-400 font-bold">{formatPrice(quickBidItem.next_minimum_bid)}</span>
              </div>
            </div>

            {/* Quick Raise Chips */}
            <div className="flex gap-2 mb-4">
              {[50, 100, 250, 500].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => setCounterBidAmount(quickBidItem.current_bid + inc)}
                  className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold border border-slate-700 hover:border-amber-500/40"
                >
                  +{currencySymbol}{inc}
                </button>
              ))}
            </div>

            {/* Amount Input */}
            <div className="mb-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Your Counter-Bid Amount ({currencySymbol} {currency})
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg font-serif">{currencySymbol}</span>
                <input
                  type="number"
                  min={quickBidItem.next_minimum_bid}
                  step={quickBidItem.minimum_bid_increment}
                  value={counterBidAmount}
                  onChange={(e) => setCounterBidAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-amber-500/30 rounded-xl py-3 pl-9 pr-4 text-xl font-serif font-bold text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setQuickBidItem(null)}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitCounterBid}
                disabled={submittingBid}
                className="flex-1 py-3 rounded-xl gold-gradient-bg text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg hover:brightness-110 disabled:opacity-50"
              >
                {submittingBid ? 'Transmitting Bid...' : `Confirm ${formatPrice(counterBidAmount)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Won Lot Settlement & Delivery Preference Modal */}
      {checkoutLot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0c101c] border border-amber-500/30 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setCheckoutLot(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Lot Won · Settle Invoice</span>
            </div>
            <h3 className="text-xl font-serif text-white mb-1">{checkoutLot.title}</h3>
            <p className="text-xs text-slate-400 mb-5">
              Hammer Price: <strong className="text-amber-300 text-sm font-bold">{formatPrice(checkoutLot.final_price)}</strong>
            </p>

            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Select Fulfillment &amp; Custody Method
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {/* Option 1: Armored Delivery */}
              <div
                onClick={() => setDeliveryMode('armored_delivery')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  deliveryMode === 'armored_delivery'
                    ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_15px_rgba(212,175,55,0.15)]'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <Truck className="w-5 h-5 text-amber-400" />
                  <span className="text-sm font-bold text-white">Armored Delivery</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Direct insured handover to your address via Brink&apos;s Global Services or Loomis International.
                </p>
              </div>

              {/* Option 2: Zurich Vault Custody */}
              <div
                onClick={() => setDeliveryMode('vault_custody')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  deliveryMode === 'vault_custody'
                    ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_15px_rgba(212,175,55,0.15)]'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <Building2 className="w-5 h-5 text-amber-400" />
                  <span className="text-sm font-bold text-white">Zurich Vault Custody</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Store securely in an allocated Swiss bonded depository with minted Digital Product Passport (DPP).
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCheckoutLot(null)}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartCheckout}
                disabled={submittingCheckout}
                className="flex-1 py-3 rounded-xl gold-gradient-bg text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span>{submittingCheckout ? 'Creating Invoice...' : 'Proceed to Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerAuctionsPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-500 font-mono">Loading auctions...</div>}>
      <CustomerAuctionsContent />
    </React.Suspense>
  );
}
