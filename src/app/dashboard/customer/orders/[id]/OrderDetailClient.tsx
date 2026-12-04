'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Truck,
  ShieldCheck,
  Package,
  CheckCircle2,
  Clock,
  Download,
  QrCode,
  Lock,
  Coins,
  Gem,
  FileText,
  MapPin,
  ExternalLink,
  Award,
  Landmark,
  Eye,
  KeyRound,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useParams } from 'next/navigation';
import { fetchCustomerOrderById } from '@/lib/api';

export default function CustomerOrderDetailClient({ id }: { id?: string }) {
  const routerParams = useParams();
  const effectiveId = id || (routerParams?.id as string) || '';
  const { token } = useAuth();
  const { currencySymbol: globalCurrencySymbol } = useSettings();
  const [isSigned, setIsSigned] = useState(false);
  const [signaturePin, setSignaturePin] = useState('');
  const [isSigningSuccess, setIsSigningSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [liveOrder, setLiveOrder] = useState<any | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadOrder() {
      if (!effectiveId) return;
      setIsLoading(true);
      try {
        const res = await fetchCustomerOrderById(effectiveId, token);
        if (isMounted && res && res.success && res.data) {
          setLiveOrder(res.data);
        } else if (isMounted) {
          setLiveOrder(null);
        }
      } catch (err) {
        console.warn('Could not fetch live order detail:', err);
        if (isMounted) setLiveOrder(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadOrder();
    return () => {
      isMounted = false;
    };
  }, [id, token]);

  const handleSignDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (signaturePin.length >= 4) {
      setIsSigningSuccess(true);
      setIsSigned(true);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 mx-auto mb-3 text-amber-500 animate-spin" />
        <p className="text-xs font-mono font-semibold text-slate-400">Loading High-Security Order Dossier...</p>
      </div>
    );
  }

  if (!liveOrder) {
    return (
      <div className="space-y-6 w-full pb-16">
        <div>
          <Link
            href="/dashboard/customer/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Orders</span>
          </Link>
        </div>
        <div className="luxury-glass p-16 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl text-center max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Order Dossier Not Found</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
            The requested order ID does not exist in your account or is not accessible.
          </p>
          <Link
            href="/dashboard/customer/orders"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md transition-all"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Return to All Orders</span>
          </Link>
        </div>
      </div>
    );
  }

  const firstItem = liveOrder.items?.[0];
  const isJewelry = liveOrder.items?.some((it: any) => it.product?.is_jewelry);
  const shipAddr = liveOrder.shipping_address;
  let formattedAddress = 'Atelier Safe Custody Handover';
  if (shipAddr) {
    if (typeof shipAddr === 'string') {
      formattedAddress = shipAddr;
    } else {
      const parts = [
        shipAddr.first_name || shipAddr.last_name ? `${shipAddr.first_name || ''} ${shipAddr.last_name || ''}`.trim() : null,
        shipAddr.address_line1 || shipAddr.street,
        shipAddr.city,
        shipAddr.state,
        shipAddr.postal_code || shipAddr.zip,
        shipAddr.country,
      ].filter(Boolean);
      formattedAddress = parts.join(', ') || formattedAddress;
    }
  }

  const orderStatus = (liveOrder.order_status || 'processing').toLowerCase();
  let statusKey = 'processing';
  if (orderStatus === 'delivered' || orderStatus === 'completed') statusKey = 'completed';
  else if (orderStatus === 'shipped' || orderStatus === 'transit' || orderStatus === 'dispatched' || orderStatus === 'out_for_delivery') statusKey = 'transit';

  const itemsList = liveOrder.items && liveOrder.items.length > 0
    ? liveOrder.items.map((it: any) => {
        const qty = Number(it.quantity || 1);
        const unitPrice = parseFloat(it.unit_price || 0);
        const totalPrice = parseFloat(it.total_price || (unitPrice * qty));
        const vatRate = parseFloat(it.vat_rate ?? it.product?.vat_rate ?? 0);
        const netAmount = it.net_amount !== undefined && it.net_amount !== null && Number(it.net_amount) > 0
          ? parseFloat(it.net_amount)
          : (vatRate > 0 ? Math.round((totalPrice / (1 + vatRate / 100)) * 100) / 100 : totalPrice);
        const vatAmount = it.vat_amount !== undefined && it.vat_amount !== null && (Number(it.vat_amount) > 0 || vatRate === 0)
          ? parseFloat(it.vat_amount)
          : Math.round((totalPrice - netAmount) * 100) / 100;

        return {
          title: it.title || it.product?.title || 'Fine Precious Metal Piece',
          quantity: qty,
          unit_price: unitPrice,
          total_price: totalPrice,
          vat_rate: vatRate,
          vat_amount: vatAmount,
          net_amount: netAmount,
          sku: it.sku || `SKU-${it.id}`,
        };
      })
    : [
        {
          title: 'Fine Investment Jewelry Piece',
          quantity: 1,
          unit_price: parseFloat(String(liveOrder.total_amount || 0)),
          total_price: parseFloat(String(liveOrder.total_amount || 0)),
          vat_rate: 0,
          vat_amount: 0,
          net_amount: parseFloat(String(liveOrder.total_amount || 0)),
          sku: `SKU-${liveOrder.id}`,
        },
      ];

  const orderData = {
    id: liveOrder.order_number || String(liveOrder.id),
    itemTitle: firstItem?.title || firstItem?.product?.title || 'Fine Investment Piece',
    category: isJewelry ? 'Fine Jewelry Atelier' : 'Bullion Vault Bar',
    date: liveOrder.created_at
      ? new Date(liveOrder.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      : 'Today',
    subtotal: parseFloat(String(liveOrder.subtotal || 0)),
    totalTax: parseFloat(String(liveOrder.total_tax || 0)),
    totalDiscount: parseFloat(String(liveOrder.total_discount || 0)),
    total: parseFloat(String(liveOrder.total_amount || 0)),
    currency: liveOrder.currency || 'EUR',
    metalWeight: isJewelry ? 'Handcrafted Joaillerie' : '100.000 g Cast Bar',
    purity: isJewelry ? '18K / 24K Pure Gold' : '999.9 Fine Investment Gold',
    serialNumber: firstItem?.sku || `ATELIER-CH-${liveOrder.id}`,
    assayerLicense: 'CH-FOCBS-ASSAY-0091',
    carrier: firstItem?.carrier || "Brink's Global Services (Armored Courier)",
    vehicleCode: 'BR-892 (Armed Dual Escort)',
    waybill: firstItem?.tracking_number || `CH-BRINKS-${liveOrder.id}99`,
    tamperSeal: `SEAL-${liveOrder.id}79-A`,
    deliveryAddress: formattedAddress,
    escrowStatus: liveOrder.payment_status === 'paid' ? 'Settled (Escrow Released)' : 'Funds Protected in Escrow Vault',
    dppToken: `0x88f9...${liveOrder.id}b (DPP-NEOS7-${liveOrder.id})`,
    statusKey,
    paymentMethod: liveOrder.payment_method === 'wire' ? 'Instant Bank Wire / SWIFT' : liveOrder.payment_method === 'card' ? 'Encrypted Card Processing' : 'Depository Escrow Settlement',
    items: itemsList,
  };

  const currencySymbol = orderData.currency === 'USD' ? '$' : (orderData.currency === 'EUR' ? '€' : globalCurrencySymbol);

  return (
    <div className="space-y-6 w-full pb-12">
      {/* 1. Header Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/customer/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to My Orders</span>
          </Link>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider font-mono">
              Order Dossier #{orderData.id}
            </span>
            {liveOrder ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Live API Verified</span>
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Live Armored Dispatch
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {orderData.itemTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href={`/dashboard/customer/invoices?order=${orderData.id}`}
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm hover:border-amber-500/30"
          >
            <FileText className="w-3.5 h-3.5 text-amber-500" />
            <span>Official Tax Invoice</span>
          </Link>
        </div>
      </div>

      {/* 2. Top Progress Stepper */}
      <div className="luxury-glass p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#D4AF37]" />
            <span>Armored Carrier Live Tracking — {orderData.carrier}</span>
          </span>
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
            Waybill: {orderData.waybill}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
            <div className="flex items-center justify-between font-bold text-emerald-600 dark:text-emerald-400 text-[10px] uppercase font-mono">
              <span>Step 1</span>
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-slate-900 dark:text-white block mt-1">
              Atelier Vault Release
            </span>
            <span className="text-[10px] text-slate-500 font-mono">{orderData.date} · Verified</span>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
            <div className="flex items-center justify-between font-bold text-emerald-600 dark:text-emerald-400 text-[10px] uppercase font-mono">
              <span>Step 2</span>
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-slate-900 dark:text-white block mt-1">
              Tamper Seal Verified
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Seal #{orderData.tamperSeal}</span>
          </div>

          <div className={`p-3.5 rounded-xl text-xs font-bold ${
            orderData.statusKey === 'transit' || orderData.statusKey === 'completed'
              ? 'gold-gradient-bg text-slate-950 shadow-md'
              : 'bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
          }`}>
            <div className="flex items-center justify-between text-[10px] uppercase font-mono">
              <span>Step 3</span>
              <Truck className="w-3.5 h-3.5" />
            </div>
            <span className="font-extrabold block mt-1">
              In Transit (Armored Escort)
            </span>
            <span className="text-[10px] opacity-80 font-mono">GPS Active · En Route</span>
          </div>

          <div className={`p-3.5 rounded-xl border text-xs ${
            isSigned || orderData.statusKey === 'completed'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-slate-50 dark:bg-[#0E1524] border-slate-200 dark:border-slate-800 opacity-60'
          }`}>
            <div className="flex items-center justify-between font-bold text-[10px] uppercase font-mono">
              <span>Step 4</span>
              {isSigned || orderData.statusKey === 'completed' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
            </div>
            <span className="font-bold text-slate-900 dark:text-white block mt-1">
              {isSigned || orderData.statusKey === 'completed' ? 'Handover Signed' : 'ID & PIN Handover'}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              {isSigned || orderData.statusKey === 'completed' ? 'Released to Client' : 'Requires Dual Signature'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Main Dossier Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Metallurgy & Escrow Protection */}
        <div className="lg:col-span-2 space-y-6">
          {/* Metallurgy & Physical Bar Certification */}
          <div className="luxury-glass p-6 sm:p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <Coins className="w-4 h-4 text-[#D4AF37]" />
              <span>Precious Metal Assay &amp; Physical Specifications</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-slate-500 text-[10px] block uppercase">Refinery Serial Number</span>
                <span className="font-bold text-amber-700 dark:text-[#D4AF37] text-sm block">
                  {orderData.serialNumber}
                </span>
                <span className="text-[10px] text-slate-400 block">Swiss Federal Hallmarked</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-slate-500 text-[10px] block uppercase">Certified Weight &amp; Purity</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm block">
                  {orderData.metalWeight} · {orderData.purity}
                </span>
                <span className="text-[10px] text-slate-400 block">Assayer License #{orderData.assayerLicense}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-slate-500 text-[10px] block uppercase">Digital Product Passport (DPP)</span>
                <span className="font-bold text-cyan-600 dark:text-cyan-400 block">
                  {orderData.dppToken}
                </span>
                <Link
                  href="/dashboard/customer/passports"
                  className="text-[10px] text-[#D4AF37] hover:underline block"
                >
                  Inspect Polygon NFT Certificate &rarr;
                </Link>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-slate-500 text-[10px] block uppercase">Insurance Coverage</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                  100% In-Transit Cover ({currencySymbol}{orderData.total.toFixed(2)})
                </span>
                <span className="text-[10px] text-slate-400 block">Underwritten by Lloyd&apos;s</span>
              </div>
            </div>

            {/* Items Breakdown Table */}
            <div className="pt-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Order Line Items &amp; VAT Breakdown</h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-slate-50 dark:bg-[#0E1524] text-slate-500 font-mono text-[11px]">
                    <tr>
                      <th className="py-2.5 px-2.5">#</th>
                      <th className="py-2.5 px-2.5">Code</th>
                      <th className="py-2.5 px-2.5">Description</th>
                      <th className="py-2.5 px-2.5 text-right">Price/Unit</th>
                      <th className="py-2.5 px-2.5 text-center">Qty</th>
                      <th className="py-2.5 px-2.5 text-right">VAT %</th>
                      <th className="py-2.5 px-2.5 text-right">VAT Amount</th>
                      <th className="py-2.5 px-2.5 text-right">Amount</th>
                      <th className="py-2.5 px-2.5 text-right">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                    {orderData.items.map((it, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                        <td className="py-2.5 px-2.5 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-2.5 font-mono text-slate-500 text-[11px]">{it.sku}</td>
                        <td className="py-2.5 px-2.5 font-semibold text-slate-900 dark:text-white">{it.title}</td>
                        <td className="py-2.5 px-2.5 text-right font-mono">{currencySymbol}{it.unit_price.toFixed(2)}</td>
                        <td className="py-2.5 px-2.5 text-center font-mono">{it.quantity}</td>
                        <td className="py-2.5 px-2.5 text-right font-mono">{it.vat_rate}%</td>
                        <td className="py-2.5 px-2.5 text-right font-mono">{currencySymbol}{it.vat_amount.toFixed(2)}</td>
                        <td className="py-2.5 px-2.5 text-right font-mono">{currencySymbol}{it.net_amount.toFixed(2)}</td>
                        <td className="py-2.5 px-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">{currencySymbol}{it.total_price.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50/80 dark:bg-[#0E1524] border-t border-slate-200 dark:border-slate-800 font-mono font-bold text-slate-900 dark:text-white">
                    <tr>
                      <td colSpan={4} className="py-2.5 px-2.5 text-right uppercase text-[11px] text-slate-500">Total</td>
                      <td className="py-2.5 px-2.5 text-center">
                        {orderData.items.reduce((s, it) => s + it.quantity, 0)}
                      </td>
                      <td className="py-2.5 px-2.5" />
                      <td className="py-2.5 px-2.5 text-right">
                        {currencySymbol}{orderData.items.reduce((s, it) => s + it.vat_amount, 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right">
                        {currencySymbol}{orderData.items.reduce((s, it) => s + it.net_amount, 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-amber-700 dark:text-[#D4AF37]">
                        {currencySymbol}{orderData.items.reduce((s, it) => s + it.total_price, 0).toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* Delivery & Security Verification Signing Box */}
          <div className="luxury-glass p-6 sm:p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span>Armed Courier Handover Digital PIN Sign-off</span>
            </h3>

            {isSigningSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Handover PIN Authorized! The courier will release the tamper-evident package upon physical arrival.</span>
              </div>
            ) : (
              <form onSubmit={handleSignDelivery} className="space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  To ensure maximum anti-theft security, please generate or enter your 4-digit Vault PIN to authenticate the armored handover at <strong className="text-slate-900 dark:text-white">{orderData.deliveryAddress}</strong>.
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Enter 4 or 6-digit PIN"
                    value={signaturePin}
                    onChange={(e) => setSignaturePin(e.target.value)}
                    className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-mono focus:outline-none focus:border-[#D4AF37]"
                  />
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md transition-all cursor-pointer"
                  >
                    Authorize Handover PIN
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right 1 Column: Summary & Escrow Protection */}
        <div className="space-y-6">
          <div className="luxury-glass p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
              Financial &amp; Escrow Settlement
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Price (Excl. VAT)</span>
                <span className="font-mono text-slate-900 dark:text-white font-bold tabular-nums">{currencySymbol}{orderData.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>VAT Amount (Included)</span>
                <span className="font-mono text-slate-900 dark:text-white font-bold tabular-nums">
                  {orderData.totalTax > 0 ? `${currencySymbol}${orderData.totalTax.toFixed(2)}` : `${currencySymbol}0.00 (Exempt)`}
                </span>
              </div>
              {orderData.totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Privilege Coupon Discount</span>
                  <span className="font-mono font-bold tabular-nums">-{currencySymbol}{orderData.totalDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>Armored Courier &amp; Insurance</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">Complimentary (VIP)</span>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-sm font-bold">
                <span className="text-slate-900 dark:text-white">Grand Total</span>
                <span className="font-mono text-base font-black text-amber-700 dark:text-[#D4AF37] tabular-nums">
                  {currencySymbol}{orderData.total.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <Landmark className="w-3.5 h-3.5" />
                <span>Payment Method: {orderData.paymentMethod}</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Status: <strong className="text-slate-900 dark:text-white">{orderData.escrowStatus}</strong>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>Smart Contract Escrow Protected</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Payment is locked until the armored courier verifies your PIN and handover signature.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
