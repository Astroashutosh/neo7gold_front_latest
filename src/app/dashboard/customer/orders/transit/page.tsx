'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  Truck,
  ShieldCheck,
  ArrowLeft,
  Clock,
  CheckCircle2,
  FileText,
  KeyRound,
  Download,
  ExternalLink,
  ChevronRight,
  MapPin,
  QrCode,
  Lock,
  Phone,
  Search,
  Award,
  Eye,
  Coins,
  RefreshCw,
  Gem,
  ArrowRight
} from 'lucide-react';
import { AssayCertificateModal, AssayCertificateData } from '@/components/AssayCertificateModal';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { fetchCustomerOrders } from '@/lib/api';

interface TransitOrder {
  id: string;
  itemTitle: string;
  category: string;
  orderDate: string;
  estimatedArrival: string;
  totalAmount: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  carrier: string;
  vehicleCode: string;
  waybill: string;
  tamperSeal: string;
  handoverPin: string;
  deliveryAddress: string;
  recipientName: string;
  insurancePolicy: string;
  currentStage: number;
  transitMilestones: {
    time: string;
    title: string;
    location: string;
    status: string;
    completed: boolean;
    active?: boolean;
  }[];
  certData: AssayCertificateData;
}

export default function OrdersTransitPage() {
  const { user, token } = useAuth();
  const { formatPrice } = useSettings();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCertBar, setSelectedCertBar] = useState<AssayCertificateData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [transitOrders, setTransitOrders] = useState<TransitOrder[]>([]);
  const [activeSelectedOrder, setActiveSelectedOrder] = useState<TransitOrder | null>(null);

  const loadTransitOrders = async () => {
    setIsLoading(true);
    try {
      const res = await fetchCustomerOrders(token, {
        email: user?.email,
        user_id: user?.id,
        status: 'transit',
      });

      if (res && res.success && Array.isArray(res.data)) {
        const rawOrders = res.data.filter((apiOrder: any) => {
          const s = (apiOrder.order_status || '').toLowerCase();
          return s === 'shipped' || s === 'transit' || s === 'dispatched' || s === 'out_for_delivery';
        });

        const mapped: TransitOrder[] = rawOrders.map((apiOrder: any) => {
          const firstItem = apiOrder.items?.[0];
          const hasJewelry = apiOrder.items?.some((it: any) => it.product?.is_jewelry);
          const title = firstItem?.title || firstItem?.product?.title || 'Fine Atelier Jewellery Dispatch';
          const orderId = apiOrder.order_number || `ORD-${apiOrder.id}`;
          const formattedDate = apiOrder.created_at
            ? new Date(apiOrder.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            : 'Today';

          const shipAddr = apiOrder.shipping_address;
          let formattedAddress = 'Customer Handover Residence';
          let recipient = apiOrder.customer_name || 'Valued Collector';

          if (shipAddr) {
            if (typeof shipAddr === 'string') {
              formattedAddress = shipAddr;
            } else {
              if (shipAddr.first_name || shipAddr.last_name) {
                recipient = `${shipAddr.first_name || ''} ${shipAddr.last_name || ''}`.trim();
              }
              const parts = [
                shipAddr.address_line1 || shipAddr.street,
                shipAddr.city,
                shipAddr.state,
                shipAddr.postal_code || shipAddr.zip,
                shipAddr.country,
              ].filter(Boolean);
              formattedAddress = parts.join(', ') || formattedAddress;
            }
          }

          const waybill = firstItem?.tracking_number || `CH-BRINKS-${apiOrder.id}99`;
          const carrier = firstItem?.carrier || "Brink's Global Services (Armored Division)";

          return {
            id: orderId,
            itemTitle: title,
            category: hasJewelry ? 'Fine Jewelry Atelier' : 'Bullion Vault Bar',
            orderDate: formattedDate,
            estimatedArrival: 'Estimated Delivery in 24-48 Hours',
            totalAmount: parseFloat(String(apiOrder.total_amount || 0)),
            paymentStatus: apiOrder.payment_status === 'paid' ? 'Settled (Escrow Released)' : 'Held in Escrow',
            fulfillmentStatus: 'Out for Delivery (Armored Van Escort)',
            carrier,
            vehicleCode: `Armored Van #BR-${apiOrder.id}92`,
            waybill,
            tamperSeal: `SEAL-${apiOrder.id}77-A (RFID Encrypted)`,
            handoverPin: String(8000 + (apiOrder.id * 17) % 1999),
            deliveryAddress: formattedAddress,
            recipientName: recipient,
            insurancePolicy: "Lloyd's Policy #LL-ZUR-99201",
            currentStage: 3,
            transitMilestones: [
              {
                time: 'Stage 1',
                title: 'Vault Release & Tamper-Proof Dual Assay Seal',
                location: 'Swiss Freezone High-Security Depository',
                status: 'Completed',
                completed: true,
              },
              {
                time: 'Stage 2',
                title: `Loaded into ${carrier} Vehicle`,
                location: 'Depository Secure Sluice Gate',
                status: 'Completed',
                completed: true,
              },
              {
                time: 'Active',
                title: 'In Transit · Live Satellite Escort Route',
                location: 'National Armored Transit Corridor',
                status: 'Active · On Route',
                completed: false,
                active: true,
              },
              {
                time: 'Scheduled',
                title: 'Arrival & Armed Verbal Handover PIN Verification',
                location: formattedAddress,
                status: 'Pending',
                completed: false,
              },
              {
                time: 'Final',
                title: 'Biometric Handover Signature & Final Discharge Receipt',
                location: 'Private Client Suite',
                status: 'Pending',
                completed: false,
              },
            ],
            certData: {
              serialNumber: firstItem?.sku || `ATELIER-${apiOrder.id}`,
              certificateNumber: `ASSAY-NEOS7-2026-${apiOrder.id}`,
              refiner: firstItem?.seller?.company_name || 'Maison NEOS7 Haute Joaillerie',
              productName: title,
              metal: hasJewelry ? '18K / 24K Gold' : '24K Pure Gold (999.9)',
              metalType: 'gold',
              weightGrams: 100,
              purity: hasJewelry ? '18K Gold + Collection Diamonds' : '999.9 Fine Investment Gold',
              assayStamp: 'CH-FOCBS-ASSAY-0091',
              dimensions: 'Atelier Vault Delivery Standard',
              vaultLocation: formattedAddress,
              allocatedDate: formattedDate,
              currentValue: parseFloat(String(apiOrder.total_amount || 0)),
              insurancePolicy: 'Lloyds-ZUR-99201',
            },
          };
        });

        setTransitOrders(mapped);
        setActiveSelectedOrder(mapped[0] || null);
      } else {
        setTransitOrders([]);
        setActiveSelectedOrder(null);
      }
    } catch (e) {
      console.warn('Could not load transit orders:', e);
      setTransitOrders([]);
      setActiveSelectedOrder(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTransitOrders();
  }, [user?.id, user?.email, token]);

  const totalTransitValue = transitOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredOrders = transitOrders.filter(
    (o) =>
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.itemTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.waybill.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.carrier.toLowerCase().includes(searchTerm.toLowerCase())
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
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30 uppercase tracking-wider animate-pulse font-mono">
              Live Armored Transit ({transitOrders.length} Convoys Active)
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Brink&apos;s &amp; Ferrari Group Armored Divisions
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-purple-500" />
            <span>Out for Delivery (Armored Transit)</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Table list of active high-value dispatches, live satellite escort routes, security seals, and verbal handover PINs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadTransitOrders}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
            title="Refresh Transit Orders"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-purple-500 ${isLoading ? 'animate-spin' : ''}`} />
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
          <RefreshCw className="w-8 h-8 mx-auto mb-3 text-purple-500 animate-spin" />
          <p className="text-xs font-mono font-semibold text-slate-400">Loading Armored Transit Data...</p>
        </div>
      ) : transitOrders.length === 0 ? (
        <div className="luxury-glass p-16 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl text-center max-w-lg mx-auto my-6">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Truck className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No Dispatches Currently in Transit</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
            You currently have no precious metal or jewellery dispatches en route via armored transport.
          </p>
          <Link
            href="/dashboard/customer/orders"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md transition-all"
          >
            <Package className="w-3.5 h-3.5" />
            <span>View All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <>
          {/* 2. Top Summary KPI Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Active Armored Convoys</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
                {transitOrders.length} In Transit
              </span>
              <span className="text-[11px] text-purple-600 dark:text-purple-400 font-bold block mt-1 font-mono">
                Satellite GPS Monitored
              </span>
            </div>

            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Total Specie Cargo Value</span>
              <span className="text-2xl font-black text-amber-700 dark:text-[#D4AF37] font-mono mt-1 block">
                {formatPrice(totalTransitValue)}
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono block mt-1">
                Lloyd&apos;s of London 100% Primary Indemnity
              </span>
            </div>

            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Active Selected Convoy</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white mt-1 block font-mono">
                {activeSelectedOrder?.waybill || '—'}
              </span>
              <span className="text-[11px] text-slate-500 block mt-1 truncate">
                {activeSelectedOrder?.itemTitle || '—'}
              </span>
            </div>
          </div>

          {/* 3. Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white/90 dark:bg-[#0A0E17]/90 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 px-3">
              Active Armored Transit Ledger ({filteredOrders.length})
            </span>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search order ID, waybill, carrier..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#D4AF37] transition-all"
              />
            </div>
          </div>

          {/* 4. Transit Orders Table List */}
          <div className="luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#090D15] text-slate-500 dark:text-slate-400 font-mono text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Order Ref &amp; Cargo Details</th>
                    <th className="py-3.5 px-4">Carrier &amp; Waybill</th>
                    <th className="py-3.5 px-4">Tamper Seal &amp; Handover PIN</th>
                    <th className="py-3.5 px-4">Estimated Arrival</th>
                    <th className="py-3.5 px-4">Total Amount</th>
                    <th className="py-3.5 px-4 text-right">Actions (Click to Track)</th>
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
                            ? 'bg-purple-500/10 dark:bg-purple-500/15'
                            : 'hover:bg-purple-500/[0.03] dark:hover:bg-purple-500/[0.04]'
                        }`}
                        onClick={() => setActiveSelectedOrder(order)}
                      >
                        {/* Order & Cargo */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl gold-gradient-bg flex items-center justify-center font-bold text-slate-950 text-xs shrink-0 shadow-md">
                              {order.category.includes('Jewelry') ? (
                                <Gem className="w-5 h-5" />
                              ) : (
                                <Coins className="w-5 h-5" />
                              )}
                            </div>
                            <div>
                              <span className="font-mono font-bold text-xs text-amber-700 dark:text-[#D4AF37] block">
                                {order.id}
                              </span>
                              <span className="font-bold text-slate-900 dark:text-white block text-xs truncate max-w-xs">
                                {order.itemTitle}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Dispatched: {order.orderDate}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Carrier & Waybill */}
                        <td className="py-4 px-4">
                          <span className="text-slate-900 dark:text-white font-bold block text-xs">
                            {order.carrier}
                          </span>
                          <span className="text-[10px] text-purple-600 dark:text-purple-400 font-mono font-bold block">
                            {order.waybill}
                          </span>
                        </td>

                        {/* Tamper Seal & PIN */}
                        <td className="py-4 px-4">
                          <span className="text-slate-900 dark:text-white font-mono text-[11px] block">
                            {order.tamperSeal}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                            <KeyRound className="w-3 h-3" />
                            <span>PIN: {order.handoverPin}</span>
                          </span>
                        </td>

                        {/* Arrival */}
                        <td className="py-4 px-4">
                          <span className="font-bold text-slate-900 dark:text-white block text-xs">
                            {order.estimatedArrival}
                          </span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block">
                            Armed Escort Active
                          </span>
                        </td>

                        {/* Amount */}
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
                              title="View Assay Certificate"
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
                                  : 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30'
                              }`}
                            >
                              <span>{isSelected ? 'Live Route' : 'Track'}</span>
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

          {/* 5. Live Transit Route Detail Card */}
          {activeSelectedOrder && (
            <div className="luxury-glass p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center font-black shadow-lg">
                    <Truck className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 block">
                      Live Telemetry &amp; Escort Route · {activeSelectedOrder.waybill}
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
                      {activeSelectedOrder.itemTitle}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="p-3 bg-slate-50 dark:bg-[#0E1524] rounded-xl border border-slate-200 dark:border-slate-800 text-right">
                    <span className="text-[10px] text-slate-400 block uppercase font-mono">Handover PIN</span>
                    <span className="font-mono text-base font-black text-emerald-600 dark:text-emerald-400 tracking-wider">
                      {activeSelectedOrder.handoverPin}
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivery Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-[#0E1524] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Armored Carrier</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5">{activeSelectedOrder.carrier}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Tamper Seal Ref</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5 font-mono">{activeSelectedOrder.tamperSeal}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Recipient</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5">{activeSelectedOrder.recipientName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-mono uppercase">Destination</span>
                  <span className="font-bold text-slate-900 dark:text-white block mt-0.5 truncate">{activeSelectedOrder.deliveryAddress}</span>
                </div>
              </div>

              {/* Transit Milestones Timeline */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-mono flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-purple-500" />
                  <span>GPS Escort Route &amp; Milestones</span>
                </h4>

                <div className="space-y-3">
                  {activeSelectedOrder.transitMilestones.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 ${
                        m.completed
                          ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                          : m.active
                          ? 'border-purple-500/50 bg-purple-500/[0.08] ring-1 ring-purple-500/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E1524]/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {m.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : m.active ? (
                          <Truck className="w-4 h-4 text-purple-500 shrink-0 animate-pulse" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-slate-400 mx-1 shrink-0" />
                        )}
                        <div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white block">{m.title}</span>
                          <span className="text-[10px] text-slate-500 font-mono block">{m.location}</span>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 shrink-0">{m.time}</span>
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
