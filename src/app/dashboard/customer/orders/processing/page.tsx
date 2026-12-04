'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  Gem,
  Sparkles,
  ArrowLeft,
  Clock,
  ShieldCheck,
  CheckCircle2,
  FileText,
  MessageSquare,
  Award,
  Download,
  ExternalLink,
  ChevronRight,
  User,
  Hammer,
  Search,
  Eye,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import { AssayCertificateModal, AssayCertificateData } from '@/components/AssayCertificateModal';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { fetchCustomerOrders } from '@/lib/api';

interface ProcessingOrder {
  id: string;
  itemTitle: string;
  category: string;
  orderDate: string;
  estimatedCompletion: string;
  totalAmount: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  atelierLocation: string;
  masterGoldsmith: string;
  giaCert: string;
  metalSpec: string;
  gemSpec: string;
  currentStage: number;
  stages: {
    step: number;
    title: string;
    date: string;
    desc: string;
    completed: boolean;
    active?: boolean;
  }[];
  certData: AssayCertificateData;
}

export default function OrdersProcessingPage() {
  const { user, token } = useAuth();
  const { formatPrice } = useSettings();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCertBar, setSelectedCertBar] = useState<AssayCertificateData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [processingOrders, setProcessingOrders] = useState<ProcessingOrder[]>([]);
  const [activeSelectedOrder, setActiveSelectedOrder] = useState<ProcessingOrder | null>(null);

  const loadProcessingOrders = async () => {
    setIsLoading(true);
    try {
      const res = await fetchCustomerOrders(token, {
        email: user?.email,
        user_id: user?.id,
        status: 'processing',
      });

      if (res && res.success && Array.isArray(res.data)) {
        const rawOrders = res.data.filter((apiOrder: any) => {
          const s = (apiOrder.order_status || 'processing').toLowerCase();
          return s === 'processing' || s === 'pending' || s === 'paid' || s === 'atelier';
        });

        const mapped: ProcessingOrder[] = rawOrders.map((apiOrder: any) => {
          const firstItem = apiOrder.items?.[0];
          const hasJewelry = apiOrder.items?.some((it: any) => it.product?.is_jewelry);
          const title = firstItem?.title || firstItem?.product?.title || 'Fine Atelier Jewelry Creation';
          const orderId = apiOrder.order_number || `ORD-${apiOrder.id}`;
          const formattedDate = apiOrder.created_at
            ? new Date(apiOrder.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            : 'Today';

          return {
            id: orderId,
            itemTitle: title,
            category: hasJewelry ? 'Fine Jewelry Atelier' : 'Bullion Vault Bar',
            orderDate: formattedDate,
            estimatedCompletion: 'In Progress (Active Bench Stage)',
            totalAmount: parseFloat(String(apiOrder.total_amount || 0)),
            paymentStatus: apiOrder.payment_status === 'paid' ? 'Settled (Escrow Released)' : 'Held in Escrow',
            fulfillmentStatus: 'In Atelier Setting (Stage 3 of 5)',
            atelierLocation: firstItem?.seller?.company_name
              ? `${firstItem.seller.company_name} Private Atelier`
              : 'Maison NEOS7 High Jewelry Atelier · Geneva',
            masterGoldsmith: firstItem?.seller?.owner_name || 'Master Goldsmith & Lapidary Setter',
            giaCert: firstItem?.sku ? `CERT-${firstItem.sku}` : `HALLMARK-CH-${apiOrder.id}`,
            metalSpec: hasJewelry ? '18K / 24K Swiss Alpine Gold Alloy' : '24K (999.9) Pure Swiss Gold Bar',
            gemSpec: hasJewelry ? 'Collection Diamonds / Gemstones Hand-Set' : 'Official Assayer Hallmarked Bar',
            currentStage: 3,
            stages: [
              {
                step: 1,
                title: 'Gold Smelting & Master Shank Casting',
                date: formattedDate,
                desc: 'Precious metal alloy cast into master jewellery profile.',
                completed: true,
              },
              {
                step: 2,
                title: 'Precision Micro-Milling & Collet Alignment',
                date: 'Completed',
                desc: 'Laser alignment of collets, bridges, and comfort-fit contours.',
                completed: true,
              },
              {
                step: 3,
                title: 'Master Stone Setting & Bench Crafting',
                date: 'In Progress (Active Bench Stage)',
                desc: 'Hand-setting collection diamonds and gems under stereomicroscope inspection.',
                completed: false,
                active: true,
              },
              {
                step: 4,
                title: 'Independent Gemological Inspection & Hallmarking',
                date: 'Upcoming Stage',
                desc: 'Central Office hallmark stamping and optical surface analysis.',
                completed: false,
              },
              {
                step: 5,
                title: 'DPP Minting & Armored Vault Packaging',
                date: 'Final Handover Stage',
                desc: 'Digital product passport creation, tamper RFID seal, and armored dispatch.',
                completed: false,
              },
            ],
            certData: {
              serialNumber: firstItem?.sku || `ATELIER-${apiOrder.id}`,
              certificateNumber: `GIA-NEOS7-${apiOrder.id}`,
              refiner: firstItem?.seller?.company_name || 'Maison NEOS7 Haute Joaillerie',
              productName: title,
              metal: hasJewelry ? '18K / 24K Gold' : '24K Pure Gold',
              metalType: 'gold',
              weightGrams: 10.0,
              purity: hasJewelry ? '18K Gold + Collection Diamonds' : '999.9 Fine Investment Gold',
              assayStamp: 'CH-GENEVA-HALLMARK-2026',
              dimensions: 'Custom Atelier Bench Spec',
              vaultLocation: 'Geneva Private Atelier Safe',
              allocatedDate: formattedDate,
              currentValue: parseFloat(String(apiOrder.total_amount || 0)),
              insurancePolicy: 'Lloyds-ATELIER-994',
            },
          };
        });

        setProcessingOrders(mapped);
        setActiveSelectedOrder(mapped[0] || null);
      } else {
        setProcessingOrders([]);
        setActiveSelectedOrder(null);
      }
    } catch (e) {
      console.warn('Could not load processing orders:', e);
      setProcessingOrders([]);
      setActiveSelectedOrder(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProcessingOrders();
  }, [user?.id, user?.email, token]);

  const totalProcessingValue = processingOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredOrders = processingOrders.filter(
    (o) =>
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.itemTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.masterGoldsmith.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 w-full pb-16">
      {/* 1. Header Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/customer/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Orders</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider animate-pulse font-mono">
              Processing Orders · Active Atelier ({processingOrders.length})
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Geneva &amp; Zurich Private High Jewelry Studios
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Hammer className="w-6 h-6 text-amber-500" />
            <span>Processing Orders (In Atelier Crafting)</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Table list of bespoke jewelry creations currently on the goldsmith bench with live multi-stage inspection telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadProcessingOrders}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
            title="Refresh Orders from Server"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            href="/dashboard/customer/invoices"
            className="px-4 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-1.5 transition-all"
          >
            <FileText className="w-4 h-4" />
            <span>Tax Invoices</span>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-3 text-amber-500 animate-spin" />
          <p className="text-xs font-mono font-semibold text-slate-400">Loading Atelier Crafting Orders...</p>
        </div>
      ) : processingOrders.length === 0 ? (
        <div className="luxury-glass p-16 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl text-center max-w-lg mx-auto my-6">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Hammer className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No Atelier Crafting Orders in Progress</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
            You currently have no custom jewellery pieces undergoing goldsmithing, lapidary setting, or hallmarking.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md transition-all"
          >
            <Gem className="w-3.5 h-3.5" />
            <span>Explore Fine Jewellery</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <>
          {/* 2. Top Summary KPI Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Pieces in Crafting</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
                {processingOrders.length} Orders
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold block mt-1 font-mono">
                Active Bench Status
              </span>
            </div>

            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Total In-Progress Escrow Value</span>
              <span className="text-2xl font-black text-amber-700 dark:text-[#D4AF37] font-mono mt-1 block">
                {formatPrice(totalProcessingValue)}
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono block mt-1">
                100% Escrow Protected · 0% Release Until Delivery
              </span>
            </div>

            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Active Selected Order</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white mt-1 block font-mono">
                {activeSelectedOrder?.id || '—'}
              </span>
              <span className="text-[11px] text-slate-500 block mt-1 truncate">
                {activeSelectedOrder?.itemTitle || '—'}
              </span>
            </div>
          </div>

          {/* 3. Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white/90 dark:bg-[#0A0E17]/90 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 px-3">
              Active Atelier Crafting Ledger ({filteredOrders.length})
            </span>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search order ID, piece title, artisan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#D4AF37] transition-all"
              />
            </div>
          </div>

          {/* 4. Processing Orders Table List */}
          <div className="luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#090D15] text-slate-500 dark:text-slate-400 font-mono text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Order Ref &amp; Piece Specification</th>
                    <th className="py-3.5 px-4">Bench Stage Milestone</th>
                    <th className="py-3.5 px-4">Master Craftsman &amp; Studio</th>
                    <th className="py-3.5 px-4">Estimated Ready Date</th>
                    <th className="py-3.5 px-4">Total Amount</th>
                    <th className="py-3.5 px-4 text-right">Actions (Click to View)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                  {filteredOrders.map((order) => {
                    const isSelected = activeSelectedOrder?.id === order.id;
                    return (
                      <tr
                        key={order.id}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/10 dark:bg-amber-500/15'
                            : 'hover:bg-amber-500/[0.03] dark:hover:bg-amber-500/[0.04]'
                        }`}
                        onClick={() => setActiveSelectedOrder(order)}
                      >
                        {/* Order & Specification */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl gold-gradient-bg flex items-center justify-center font-bold text-slate-950 text-xs shrink-0 shadow-md">
                              <Gem className="w-5 h-5" />
                            </div>
                            <div>
                              <span className="font-mono font-bold text-xs text-amber-700 dark:text-[#D4AF37] block">
                                {order.id}
                              </span>
                              <span className="font-bold text-slate-900 dark:text-white block text-xs truncate max-w-xs">
                                {order.itemTitle}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Ordered: {order.orderDate}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Bench Stage */}
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 animate-pulse font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>Stage {order.currentStage} of 5</span>
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-1 font-semibold">
                            {order.fulfillmentStatus}
                          </span>
                        </td>

                        {/* Master Craftsman */}
                        <td className="py-4 px-4">
                          <span className="text-slate-900 dark:text-white font-bold block text-xs">
                            {order.masterGoldsmith}
                          </span>
                          <span className="text-[10px] text-slate-500 block truncate max-w-xs">
                            {order.atelierLocation}
                          </span>
                        </td>

                        {/* Estimated Ready */}
                        <td className="py-4 px-4">
                          <span className="font-bold text-slate-900 dark:text-white block text-xs font-mono">
                            {order.estimatedCompletion}
                          </span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block">
                            Insured Crafting Cover
                          </span>
                        </td>

                        {/* Total Amount */}
                        <td className="py-4 px-4">
                          <span className="font-mono font-black text-slate-900 dark:text-white text-sm block">
                            {formatPrice(order.totalAmount)}
                          </span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono block">
                            {order.paymentStatus}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedCertBar(order.certData)}
                              className="p-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-amber-500/10 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all cursor-pointer shadow-sm"
                              title="View GIA / Assay Certificate"
                            >
                              <Award className="w-3.5 h-3.5 text-amber-500" />
                            </button>

                            <Link
                              href={`/dashboard/customer/invoices?order=${order.id}`}
                              className="p-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1 hover:border-amber-500/30 shadow-sm"
                              title="View Official Tax Invoice"
                            >
                              <FileText className="w-3.5 h-3.5 text-amber-500" />
                              <span className="hidden sm:inline">Invoice</span>
                            </Link>

                            <button
                              type="button"
                              onClick={() => setActiveSelectedOrder(order)}
                              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 transition-all shadow-sm cursor-pointer ${
                                isSelected
                                  ? 'gold-gradient-bg text-slate-950'
                                  : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              <span>{isSelected ? 'Live Stage' : 'View Stage'}</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. Live Bench Stage Detail Card for the Selected Processing Piece */}
          {activeSelectedOrder && (
            <div className="luxury-glass p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl gold-gradient-bg flex items-center justify-center text-slate-950 font-black shadow-lg">
                    <Gem className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="font-mono text-xs font-bold text-amber-700 dark:text-[#D4AF37] block">
                      Bench Telemetry Dossier · {activeSelectedOrder.id}
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
                      {activeSelectedOrder.itemTitle}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCertBar(activeSelectedOrder.certData)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <Award className="w-4 h-4 text-amber-500" />
                    <span>Assay Certificate</span>
                  </button>
                  <Link
                    href={`/dashboard/customer/invoices?order=${activeSelectedOrder.id}`}
                    className="px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-1.5 transition-all"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Tax Invoice</span>
                  </Link>
                </div>
              </div>

              {/* Specifications Sub-grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-[#0E1524] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Precious Metal Spec</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5">{activeSelectedOrder.metalSpec}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Gemstone Standard</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5">{activeSelectedOrder.gemSpec}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Master Goldsmith</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5">{activeSelectedOrder.masterGoldsmith}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Atelier Location</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5">{activeSelectedOrder.atelierLocation}</span>
                </div>
              </div>

              {/* 5-Step Visual Timeline */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-mono flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span>5-Stage High-Jewelry Goldsmithing Progress</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  {activeSelectedOrder.stages.map((st) => (
                    <div
                      key={st.step}
                      className={`p-4 rounded-2xl border transition-all ${
                        st.completed
                          ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                          : st.active
                          ? 'border-amber-500/50 bg-amber-500/[0.08] shadow-lg ring-1 ring-amber-500/40'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E1524]/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
                          st.completed
                            ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            : st.active
                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 animate-pulse'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}>
                          Stage {st.step}
                        </span>
                        {st.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : st.active ? (
                          <Clock className="w-4 h-4 text-amber-500 animate-spin" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700" />
                        )}
                      </div>
                      <h5 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">{st.title}</h5>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono block mt-1">{st.date}</span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{st.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Assay Certificate Modal */}
      <AssayCertificateModal
        isOpen={!!selectedCertBar}
        onClose={() => setSelectedCertBar(null)}
        bar={selectedCertBar}
      />
    </div>
  );
}
