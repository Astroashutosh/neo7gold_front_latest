
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Clock,
  AlertCircle,
  Loader2,
} from 'lucide-react';

import {
  fetchCustomerKycOverview,
  CustomerKycOverview,
  CustomerKycTier,
} from '@/lib/api';

export default function CustomerKYCPage() {
  const [kycData, setKycData] = useState<CustomerKycOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    const loadKycOverview = async () => {
      try {
        const response = await fetchCustomerKycOverview();

        if (!response.success || !response.data) {
          throw new Error(response.message || 'Unable to load KYC details.');
        }

        if (active) {
          setKycData(response.data);
          setErrorMessage('');
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load KYC details.'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadKycOverview();

    return () => {
      active = false;
    };
  }, []);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'verified':
      case 'approved':
        return 'Verified';
      case 'pending':
        return 'Under Review';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Available';
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'completed':
      case 'verified':
      case 'approved':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
      case 'pending':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
      case 'rejected':
        return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
      default:
        return 'bg-slate-500/10 text-slate-500';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[300px] flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" />
        Loading verification details...
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="p-5 rounded-2xl border border-rose-500/30 bg-rose-500/5 text-rose-500 text-sm">
        <AlertCircle className="w-5 h-5 inline mr-2" />
        {errorMessage}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="ml-3 underline font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!kycData) return null;

  const tiers = [...kycData.tiers].sort((a, b) => a.tier - b.tier);
  const tier3 = tiers.find((tier) => tier.tier === 3);
  const tier3Submitted = ['pending', 'approved', 'verified'].includes(
    tier3?.status || ''
  );

  return (
    <div className="space-y-6 w-full pb-12">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 uppercase tracking-wider font-mono">
              Identity Verification
            </span>

            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Account Security &amp; Buying Limits
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            My Verification Level &amp; Buying Limits
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Check your current identity level, yearly gold &amp; jewelry purchase limits, and vault storage access.
          </p>
        </div>

        {kycData.current_tier < 3 && !tier3Submitted && (
          <Link
            href="/dashboard/customer/kyc/request"
            className="px-4 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-2 cursor-pointer transition-all self-start sm:self-auto"
          >
            <Sparkles className="w-4 h-4" />
            <span>Increase Buying Limit (Tier 3)</span>
          </Link>
        )}
      </div>

      {/* Current Tier */}
      <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gold-gradient-bg flex items-center justify-center text-slate-950">
            <ShieldCheck className="w-5 h-5" />
          </div>

          <div>
            <p className="text-xs text-slate-500">Your Current Verification Level</p>
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
              Tier {String(kycData.current_tier).padStart(2, '0')}
            </p>
          </div>
        </div>
      </div>

      {/* Tier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {tiers.map((tier: CustomerKycTier) => {
          const isActive = tier.tier === kycData.current_tier;
          const isTier3 = tier.tier === 3;

          return (
            <div
              key={tier.tier}
              className={`luxury-glass p-6 rounded-2xl shadow-md space-y-4 relative ${
                isActive
                  ? 'border-2 border-amber-500/40 bg-amber-500/5 shadow-xl'
                  : isTier3
                  ? 'border border-purple-500/30 bg-white/90 dark:bg-[#0A0E17]/90'
                  : 'border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90'
              }`}
            >
              {isActive && (
                <span className="absolute -top-3 right-4 px-3 py-0.5 rounded-full text-[9px] font-black gold-gradient-bg text-slate-950 uppercase tracking-widest shadow-md">
                  Active Tier
                </span>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-bold uppercase tracking-wider font-mono ${
                  isTier3
                    ? 'text-purple-600 dark:text-purple-400'
                    : isActive
                    ? 'text-amber-700 dark:text-[#D4AF37]'
                    : 'text-slate-500'
                }`}>
                  Tier {String(tier.tier).padStart(2, '0')}
                  {isActive ? ' · ACTIVE' : ''}
                </span>

                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${getStatusClass(tier.status)}`}>
                  {getStatusLabel(tier.status)}
                </span>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {tier.name}
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  {tier.description}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1524] text-xs font-mono space-y-2">

                <div className="flex justify-between gap-2 text-slate-500">
                  <span>Annual Trading Limit:</span>
                  <span className="font-bold text-slate-900 dark:text-white text-right">
                    {tier.annual_limit}
                  </span>
                </div>

                <div className="flex justify-between gap-2 text-slate-500">
                  <span>{isTier3 ? 'Armored Courier:' : 'Vault Access:'}</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300 text-right">
                    {tier.vault_access}
                  </span>
                </div>

                {tier.insurance_limit && (
                  <div className="flex justify-between gap-2 text-slate-500">
                    <span>Insurance Limit:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 text-right">
                      {tier.insurance_limit}
                    </span>
                  </div>
                )}

                {tier.concierge && (
                  <div className="flex justify-between gap-2 text-slate-500">
                    <span>Dedicated Concierge:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 text-right">
                      {tier.concierge}
                    </span>
                  </div>
                )}
              </div>

              {isTier3 && tier.case_reference && (
                <div className="p-3 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2">
                  <p className="text-[10px] text-slate-500">Case Reference</p>
                  <p className="text-xs font-bold text-purple-600 dark:text-purple-400 break-all">
                    {tier.case_reference}
                  </p>

                  {tier.admin_remark && (
                    <p className="text-xs text-slate-500">
                      Compliance Remark: {tier.admin_remark}
                    </p>
                  )}
                </div>
              )}

              {isTier3 && tier.status === 'rejected' && (
                <Link
                  href="/dashboard/customer/kyc/request"
                  className="w-full py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-500/20 flex items-center justify-center gap-1.5 transition-all"
                >
                  Resubmit Tier 3 Request
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}

              {isTier3 && tier.status === 'available' && (
                <Link
                  href="/dashboard/customer/kyc/request"
                  className="w-full py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-500/20 flex items-center justify-center gap-1.5 transition-all"
                >
                  Apply for Tier 3 Upgrade
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}

              {isTier3 && tier.status === 'pending' && (
                <div className="flex items-center gap-2 text-amber-500 text-xs font-bold">
                  <Clock className="w-4 h-4" />
                  Your application is under review
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
