'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Lock,
  Package,
  RotateCcw,
  TrendingUp,
  ArrowRight,
  Truck,
  Scale,
  Coins,
  QrCode,
  Flame,
  Download,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import {
  fetchCustomerDashboardOverview,
  CustomerDashboardOverviewData,
} from '@/lib/api';

export default function CustomerDashboardOverview() {
  const { user, token } = useAuth();
  const { formatPrice } = useSettings();

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [data, setData] = useState<CustomerDashboardOverviewData | null>(null);

  // Spot calculation states
  const [calcGrams, setCalcGrams] = useState<number>(50);
  const [calcMetal, setCalcMetal] = useState<'gold' | 'silver' | 'platinum'>('gold');

  const loadDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetchCustomerDashboardOverview(token, {
        user_id: user?.id,
        email: user?.email,
      });

      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load customer dashboard overview:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, user?.id, user?.email]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Derived Spot rates from API with sensible fallbacks
  const spotRates = {
    gold: data?.spot_rates?.gold?.per_gram || 72.87,
    silver: data?.spot_rates?.silver?.per_gram || 0.95,
    platinum: data?.spot_rates?.platinum?.per_gram || 31.87,
  };

  const calculatedValue = formatPrice(calcGrams * (spotRates[calcMetal] || 0));

  return (
    <div className="space-y-6 w-full pb-12">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider">
              {data?.user?.kyc_badge || 'Private Client Vault'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {data?.user?.depository_location || 'Zurich Depository'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Welcome back, {data?.user?.name || user?.name || 'Private Client'}</span>
            {loading && <RefreshCw className="w-5 h-5 text-amber-500 animate-spin" />}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Your allocated physical precious metals holdings, active atelier jewelry orders, and insured vault certificates.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => loadDashboardData(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-amber-500' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            href="/dashboard/customer/vault"
            className="px-4 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-2 cursor-pointer transition-all"
          >
            <Lock className="w-4 h-4" />
            <span>View My Stored Gold &amp; Bars</span>
          </Link>
        </div>
      </div>

      {/* 2. Institutional KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Vault Valuation */}
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Value of Stored Gold</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-[#D4AF37]">
              <Lock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {formatPrice(data?.kpis?.total_stored_value || 0)}
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+{data?.kpis?.appreciation_percent ?? 2.3}% YoY spot appreciation</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Insurance:</span>
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {data?.kpis?.insurance_policy || "Lloyd’s 100% Insured"}
            </span>
          </div>
        </div>

        {/* KPI 2: Allocated Fine Gold */}
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Allocated Fine Gold</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {(data?.kpis?.allocated_gold_grams || 0).toLocaleString('en-US', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}{' '}
              g
            </span>
            <div className="text-[11px] text-amber-700 dark:text-amber-400 font-medium mt-1 font-mono">
              999.9 Fine Au (~{formatPrice(data?.kpis?.gold_valuation_eur || 0)})
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Physical Bars:</span>
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {data?.kpis?.gold_bars_count || 0} Serialized Bars
            </span>
          </div>
        </div>

        {/* KPI 3: Silver & Platinum Pool */}
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Silver &amp; Platinum Pool</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {((data?.kpis?.silver_grams || 0) + (data?.kpis?.platinum_grams || 0)).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              g
            </span>
            <div className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium mt-1 font-mono">
              {data?.kpis?.silver_platinum_summary || '0g 999 Silver · 0g Platinum'}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Depository:</span>
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {data?.kpis?.depository_name || 'Zurich Duty-Free Vault'}
            </span>
          </div>
        </div>

        {/* KPI 4: Active Orders & Deliveries */}
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Orders &amp; Dispatches</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {data?.kpis?.active_orders_count ?? 0} Active
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-purple-600 dark:text-purple-400 font-bold truncate">
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{data?.kpis?.active_orders_subtext || '0 Active Dispatches'}</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Status / ETA:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 truncate">
              {data?.kpis?.next_arrival_text || 'All Orders Delivered'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Main Grid: Active Armored Delivery + Live Valuation Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Dispatch Tracker Card (Left 2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {data?.dispatch ? (
            <div className="luxury-glass p-6 sm:p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-700 dark:text-purple-300 uppercase">
                      Dispatch #{data.dispatch.order_number}
                    </span>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      {data.dispatch.status === 'completed' || data.dispatch.status === 'delivered' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Truck className="w-3.5 h-3.5" />
                      )}
                      <span>{data.dispatch.status_badge}</span>
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                    {data.dispatch.item_title}
                  </h3>
                </div>

                <Link
                  href={`/dashboard/customer/orders/${data.dispatch.order_number}`}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 self-start"
                >
                  <span>Live GPS Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Stepper */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {data.dispatch.steps.map((stepItem) => {
                  if (stepItem.status === 'done') {
                    return (
                      <div
                        key={stepItem.step}
                        className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs"
                      >
                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold block">
                          STEP {stepItem.step} · DONE
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white block mt-0.5">
                          {stepItem.name}
                        </span>
                        <span className="text-[10px] text-slate-500">{stepItem.sub}</span>
                      </div>
                    );
                  }

                  if (stepItem.status === 'active') {
                    return (
                      <div
                        key={stepItem.step}
                        className="p-3 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs shadow-md"
                      >
                        <span className="text-[10px] font-mono text-slate-900 block">
                          STEP {stepItem.step} · ACTIVE
                        </span>
                        <span className="font-extrabold block mt-0.5">{stepItem.name}</span>
                        <span className="text-[10px] text-slate-900/80">{stepItem.sub}</span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={stepItem.step}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-xs opacity-60"
                    >
                      <span className="text-[10px] font-mono text-slate-400 block">
                        STEP {stepItem.step} · PENDING
                      </span>
                      <span className="font-bold text-slate-700 dark:text-slate-300 block mt-0.5">
                        {stepItem.name}
                      </span>
                      <span className="text-[10px] text-slate-500">{stepItem.sub}</span>
                    </div>
                  );
                })}
              </div>

              {/* Courier Info Bar */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-[#D4AF37] flex items-center justify-center font-bold">
                    {data.dispatch.carrier_short || 'SEC'}
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      {data.dispatch.carrier}
                    </span>
                    <span className="text-slate-500 font-mono text-[11px]">
                      {data.dispatch.courier_description}
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono font-bold self-start sm:self-auto">
                  {data.dispatch.waybill}
                </span>
              </div>
            </div>
          ) : (
            <div className="luxury-glass p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-[#D4AF37] flex items-center justify-center mx-auto">
                <Package className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                No Active Dispatches
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Your customized fine jewelry atelier creations and allocated vault bar dispatches will appear here with live tracking.
              </p>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Explore Fine Jewelry Boutique</span>
              </Link>
            </div>
          )}

          {/* Allocated Vault Bars List */}
          <div className="luxury-glass p-6 sm:p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#D4AF37]" />
                  <span>My Stored Gold &amp; Silver Bars</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Serialized bars safely stored under your name in the high-security Swiss Vault.
                </p>
              </div>
              <Link
                href="/dashboard/customer/vault"
                className="text-xs font-bold text-amber-700 dark:text-[#D4AF37] hover:underline"
              >
                View All Stored Bars &rarr;
              </Link>
            </div>

            <div className="space-y-3">
              {data?.stored_bars && data.stored_bars.length > 0 ? (
                data.stored_bars.map((bar) => (
                  <div
                    key={bar.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${
                          bar.metal_type === 'gold'
                            ? 'gold-gradient-bg text-slate-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono'
                        }`}
                      >
                        {bar.weight_display}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          {bar.title}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          Serial: <strong className="text-amber-700 dark:text-[#D4AF37]">{bar.serial_number}</strong> · Assay{' '}
                          {bar.purity}{' '}
                          {bar.metal_type === 'gold' ? 'Au' : bar.metal_type === 'silver' ? 'Ag' : 'Pt'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-900 dark:text-white font-mono block">
                          {formatPrice(bar.valuation_eur)}
                        </span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                          Allocated In-Vault
                        </span>
                      </div>
                      <Link
                        href="/dashboard/customer/vault"
                        className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-amber-500/20 text-slate-700 dark:text-slate-300 hover:text-[#D4AF37] transition-all"
                        title="Download Vault Certificate"
                      >
                        <Download className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-dashed border-slate-200 dark:border-slate-800 text-center">
                  <p className="text-xs text-slate-500">
                    No allocated physical bars currently registered under your account.
                  </p>
                  <Link
                    href="/dashboard/customer/vault"
                    className="text-xs font-bold text-amber-700 dark:text-[#D4AF37] hover:underline mt-1 inline-block"
                  >
                    Explore Vault Custody Solutions &rarr;
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Instant Spot Calculator & Digital Product Passports */}
        <div className="space-y-6">
          {/* Live LBMA Metal Calculator */}
          <div className="luxury-glass p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-500" />
                Live Spot Fix Calculator
              </span>
              <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                LIVE LBMA
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500">Select Metal</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCalcMetal('gold')}
                    className={`py-2 rounded-xl font-bold transition-all cursor-pointer ${
                      calcMetal === 'gold'
                        ? 'gold-gradient-bg text-slate-950 shadow-sm'
                        : 'bg-slate-100 dark:bg-[#0E1524] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Gold (Au)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcMetal('silver')}
                    className={`py-2 rounded-xl font-bold transition-all cursor-pointer ${
                      calcMetal === 'silver'
                        ? 'bg-cyan-500 text-slate-950 shadow-sm'
                        : 'bg-slate-100 dark:bg-[#0E1524] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Silver (Ag)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcMetal('platinum')}
                    className={`py-2 rounded-xl font-bold transition-all cursor-pointer ${
                      calcMetal === 'platinum'
                        ? 'bg-purple-500 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-[#0E1524] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Platinum
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                  <span>Weight (Grams)</span>
                  <span className="font-mono text-slate-900 dark:text-white font-bold">{calcGrams} g</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="1000"
                  step="5"
                  value={calcGrams}
                  onChange={(e) => setCalcGrams(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-center space-y-1">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">
                  Spot Valuation Estimate
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white font-mono block">
                  {calculatedValue}
                </span>
                <span className="text-[10px] text-slate-400 font-mono block">
                  Rate: {formatPrice(spotRates[calcMetal])}/g · 0% VAT (Au)
                </span>
              </div>

              <Link
                href="/dashboard/customer/buyback/new"
                className="w-full py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center justify-center gap-1.5 transition-all block text-center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Lock Valuation &amp; Sell-Back</span>
              </Link>
            </div>
          </div>

          {/* Digital Product Passports (DPP) Spotlight */}
          <div className="luxury-glass p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-cyan-400" />
                Digital Product Passports
              </span>
              <span className="text-[10px] font-mono font-bold text-cyan-600 dark:text-cyan-400">
                {data?.passports_count || (data?.passports ? data.passports.length : 0)} MINTED
              </span>
            </div>

            {data?.passports && data.passports.length > 0 ? (
              <div className="space-y-3">
                {data.passports.slice(0, 2).map((passport) => (
                  <div
                    key={passport.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                        {passport.product_title}
                      </span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                        {passport.authenticity_status || 'GIA Certified'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono truncate">
                      Token ID: #{passport.passport_code} · {passport.blockchain_network || 'Polygon L2'}
                    </p>
                    <Link
                      href="/dashboard/customer/passports"
                      className="text-[11px] font-bold text-[#D4AF37] hover:underline block pt-1"
                    >
                      View 3D Hologram Certificate &rarr;
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-center">
                <p className="text-xs text-slate-500">
                  No digital passports minted yet. Passports are generated upon order allocation.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
