'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Search,
  Filter,
  Download,
  Gem,
  Coins,
  QrCode,
  FileText,
  Lock,
  ChevronRight,
  TrendingUp,
  Hammer,
  Eye,
  Award,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { AssayCertificateModal, AssayCertificateData } from '@/components/AssayCertificateModal';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { fetchCustomerOrders } from '@/lib/api';

interface CustomerOrder {
  id: string;
  itemTitle: string;
  category: 'Bullion Vault Bar' | 'Fine Jewelry Atelier' | 'Bespoke Diamond Ring';
  orderDate: string;
  totalAmount: number;
  paymentStatus: 'Settled (Escrow Released)' | 'Held in Escrow' | 'Instant Wire Cleared';
  fulfillmentStatus: 'Out for Delivery (Armored)' | 'In Atelier Setting' | 'Delivered & Vault Signed';
  carrier: string;
  waybill: string;
  dppTokenId?: string;
  statusKey: 'processing' | 'transit' | 'completed';
  isLiveApi?: boolean;
  certData: AssayCertificateData;
}

export default function CustomerOrdersPage() {
  const { user, token } = useAuth();
  const { formatPrice, currencySymbol } = useSettings();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'processing' | 'transit' | 'completed'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [selectedCertBar, setSelectedCertBar] = useState<AssayCertificateData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [liveOrders, setLiveOrders] = useState<CustomerOrder[]>([]);

  const loadCustomerOrders = async () => {
    setIsLoading(true);
    try {
      const res = await fetchCustomerOrders(token, {
        email: user?.email,
        user_id: user?.id,
      });

      if (res && res.success && Array.isArray(res.data)) {
        const mappedOrders: CustomerOrder[] = res.data.map((apiOrder: any) => {
          const firstItem = apiOrder.items?.[0];
          const hasJewelry = apiOrder.items?.some((it: any) => it.product?.is_jewelry);
          const itemCount = apiOrder.items?.length || 1;
          const extraText = itemCount > 1 ? ` (+${itemCount - 1} more items)` : '';
          const title = firstItem?.title || firstItem?.product?.title || 'Fine Investment Piece';

          const status = (apiOrder.order_status || 'processing').toLowerCase();
          const paymentStatus = (apiOrder.payment_status || 'pending').toLowerCase();

          let mappedPayment: CustomerOrder['paymentStatus'] = 'Held in Escrow';
          if (paymentStatus === 'paid') mappedPayment = 'Settled (Escrow Released)';
          else if (paymentStatus === 'wire') mappedPayment = 'Instant Wire Cleared';

          let mappedFulfillment: CustomerOrder['fulfillmentStatus'] = 'In Atelier Setting';
          let mappedStatusKey: CustomerOrder['statusKey'] = 'processing';

          if (status === 'completed' || status === 'delivered') {
            mappedFulfillment = 'Delivered & Vault Signed';
            mappedStatusKey = 'completed';
          } else if (status === 'shipped' || status === 'transit' || status === 'dispatched' || status === 'out_for_delivery') {
            mappedFulfillment = 'Out for Delivery (Armored)';
            mappedStatusKey = 'transit';
          }

          const orderId = apiOrder.order_number || `ORD-${apiOrder.id}`;
          const formattedDate = apiOrder.created_at
            ? new Date(apiOrder.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            : 'Today';

          return {
            id: orderId,
            itemTitle: `${title}${extraText}`,
            category: hasJewelry ? 'Fine Jewelry Atelier' : 'Bullion Vault Bar',
            orderDate: formattedDate,
            totalAmount: parseFloat(String(apiOrder.total_amount || 0)),
            paymentStatus: mappedPayment,
            fulfillmentStatus: mappedFulfillment,
            carrier: firstItem?.carrier || "Brink's Global Services",
            waybill: firstItem?.tracking_number || `CH-BRINKS-${apiOrder.id}99`,
            dppTokenId: firstItem?.sku ? `DPP-${firstItem.sku}` : `DPP-NEOS7-${apiOrder.id}`,
            statusKey: mappedStatusKey,
            isLiveApi: true,
            certData: {
              serialNumber: firstItem?.sku || `ATELIER-${apiOrder.id}`,
              certificateNumber: `ASSAY-NEOS7-2026-${apiOrder.id}`,
              refiner: firstItem?.seller?.company_name || 'Maison NEOS7 Haute Joaillerie',
              productName: title,
              metal: hasJewelry ? '18K / 24K Swiss Gold Joaillerie' : '24K Fine Gold Cast Ingot (999.9 Au)',
              metalType: 'gold',
              weightGrams: 100,
              purity: hasJewelry ? '18K White/Yellow Gold + Natural Diamonds' : '999.9 Fine Investment Gold',
              assayStamp: 'CH-FOCBS-ASSAY-0091',
              dimensions: 'Atelier Vault Delivery Standard',
              vaultLocation: apiOrder.shipping_address?.city
                ? `${apiOrder.shipping_address.city} Transit Vault`
                : 'Zurich Duty-Free Vault · Safe Safe Unit',
              allocatedDate: formattedDate,
              currentValue: parseFloat(String(apiOrder.total_amount || 0)),
              insurancePolicy: 'Lloyds-ZUR-99201',
            },
          };
        });

        setLiveOrders(mappedOrders);
      } else {
        setLiveOrders([]);
      }
    } catch (e) {
      console.warn('Could not load live customer orders:', e);
      setLiveOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerOrders();
  }, [user?.id, user?.email, token]);

  const orders = liveOrders;
  const totalValue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const processingCount = orders.filter((o) => o.statusKey === 'processing').length;
  const transitCount = orders.filter((o) => o.statusKey === 'transit').length;
  const completedCount = orders.filter((o) => o.statusKey === 'completed').length;
  const hasLiveOrdersCount = orders.filter((o) => o.isLiveApi).length;

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.itemTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.waybill.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || order.statusKey === filterStatus;
    const matchesCategory = filterCategory === 'all' || order.category === filterCategory;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <div className="space-y-6 w-full pb-16">
      {/* 1. Header Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider font-mono">
              Jewelry Atelier &amp; Bullion Orders
            </span>
            {hasLiveOrdersCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Live API Connected ({hasLiveOrdersCount} Live Order{hasLiveOrdersCount > 1 ? 's' : ''})</span>
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Lloyd&apos;s 100% In-Transit &amp; Escrow Security
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Package className="w-6 h-6 text-[#D4AF37]" />
            <span>All Orders &amp; Purchases</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Master status ledger for your fine jewelry creations, armored dispatches, digital assay certificates, and tax invoices.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadCustomerOrders}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
            title="Refresh Orders from Atelier Backend"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            href="/dashboard/customer/invoices"
            className="px-4 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-1.5 transition-all"
          >
            <FileText className="w-4 h-4" />
            <span>Tax Invoices &amp; Receipts</span>
          </Link>
        </div>
      </div>

      {/* 2. Top Summary KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Total Purchases</span>
          <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
            {orders.length} Orders
          </span>
          <span className="text-[11px] text-amber-600 dark:text-[#D4AF37] font-bold block mt-1">
            {formatPrice(totalValue)} Portfolio Total
          </span>
        </div>

        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">In Atelier / Crafting</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1 block">
            {processingCount} Orders
          </span>
          <span className="text-[11px] text-slate-400 block mt-1">Goldsmith &amp; Gem Setting SLA</span>
        </div>

        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Armored Transit</span>
          <span className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono mt-1 block">
            {transitCount} Orders
          </span>
          <span className="text-[11px] text-slate-400 block mt-1">Brink&apos;s &amp; Ferrari Armored</span>
        </div>

        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Vault Custody / Handover</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
            {completedCount} Orders
          </span>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold block mt-1">
            100% Insured Custody
          </span>
        </div>
      </div>

      {/* 3. Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {(['all', 'processing', 'transit', 'completed'] as const).map((key) => (
            <button
              key={key}
              onClick={() => setFilterStatus(key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                filterStatus === key
                  ? 'gold-gradient-bg text-slate-950 shadow-sm'
                  : 'bg-white dark:bg-[#0E1524] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
              }`}
            >
              {key === 'all' ? 'All Orders' : key}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search Order Ref, Waybill, Product..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="all">All Categories</option>
            <option value="Bullion Vault Bar">Bullion Vault Bar</option>
            <option value="Fine Jewelry Atelier">Fine Jewelry Atelier</option>
          </select>
        </div>
      </div>

      {/* 4. Complete Orders Table Ledger */}
      <div className="luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#D4AF37]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              All Orders &amp; Purchases Ledger ({filteredOrders.length} Items)
            </h3>
          </div>
          <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
            100% Escrow &amp; Insured Fulfillment
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#090D15] text-slate-500 dark:text-slate-400 font-mono text-[11px] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Order Ref &amp; Item Specification</th>
                <th className="py-3.5 px-4">Category &amp; Date</th>
                <th className="py-3.5 px-4">Total Amount</th>
                <th className="py-3.5 px-4">Carrier &amp; Waybill</th>
                <th className="py-3.5 px-4">Current Status</th>
                <th className="py-3.5 px-4 text-right">Actions (Click to View Page)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <RefreshCw className="w-8 h-8 mx-auto mb-3 text-amber-500 animate-spin" />
                    <p className="text-xs font-mono font-semibold text-slate-300">Synchronizing Vault &amp; Atelier Orders...</p>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto shadow-inner">
                        <Package className="w-7 h-7" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {searchTerm || filterStatus !== 'all' || filterCategory !== 'all'
                          ? 'No matching orders found'
                          : 'No Orders Placed Yet'}
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {searchTerm || filterStatus !== 'all' || filterCategory !== 'all'
                          ? 'Try resetting your search query or filters to view all orders.'
                          : 'Your portfolio currently has no jewelry atelier or bullion orders. Browse our fine jewelry collection to place your first bespoke creation.'}
                      </p>
                      <div className="pt-2">
                        <Link
                          href="/shop"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md transition-all"
                        >
                          <Gem className="w-3.5 h-3.5" />
                          <span>Explore Jewellery Collection</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-amber-500/[0.03] dark:hover:bg-amber-500/[0.04] transition-colors group"
                >
                  {/* Order & Specification */}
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
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/customer/orders/${order.id}`}
                            className="font-mono font-bold text-xs text-amber-700 dark:text-[#D4AF37] hover:underline block"
                          >
                            {order.id}
                          </Link>
                          {order.isLiveApi && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                              LIVE
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/dashboard/customer/orders/${order.id}`}
                          className="font-bold text-slate-900 dark:text-white block text-xs truncate max-w-xs hover:text-[#D4AF37] transition-colors"
                        >
                          {order.itemTitle}
                        </Link>
                        {order.dppTokenId && (
                          <span className="text-[10px] text-slate-400 font-mono block">
                            DPP Token: {order.dppTokenId}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Category & Date */}
                  <td className="py-4 px-4">
                    <span className="text-slate-800 dark:text-slate-200 font-semibold block text-xs">
                      {order.category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono block">
                      Ordered {order.orderDate}
                    </span>
                  </td>

                  {/* Total Amount & Escrow */}
                  <td className="py-4 px-4">
                    <span className="font-mono font-black text-slate-900 dark:text-white text-sm block">
                      {formatPrice(order.totalAmount)}
                    </span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono block">
                      {order.paymentStatus}
                    </span>
                  </td>

                  {/* Carrier & Waybill */}
                  <td className="py-4 px-4">
                    <span className="text-slate-800 dark:text-slate-200 font-semibold block">
                      {order.carrier}
                    </span>
                    <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 font-bold block">
                      {order.waybill}
                    </span>
                  </td>

                  {/* Status Badge */}
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        order.statusKey === 'transit'
                          ? 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30 animate-pulse'
                          : order.statusKey === 'processing'
                          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          order.statusKey === 'transit'
                            ? 'bg-purple-500'
                            : order.statusKey === 'processing'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                      <span>{order.fulfillmentStatus}</span>
                    </span>
                  </td>

                  {/* Actions: Click to View Respective Page & Certificate Modal */}
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Assay Certificate Modal Trigger Button */}
                      <button
                        type="button"
                        onClick={() => setSelectedCertBar(order.certData)}
                        className="p-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-amber-500/10 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all cursor-pointer shadow-sm"
                        title="View Official Assay & Authenticity Certificate"
                      >
                        <Award className="w-3.5 h-3.5 text-amber-500" />
                      </button>

                      {/* Tax Invoice Direct Link */}
                      <Link
                        href={`/dashboard/customer/invoices?order=${order.id}`}
                        className="p-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1 hover:border-amber-500/30 shadow-sm"
                        title="View Official Tax Invoice"
                      >
                        <FileText className="w-3.5 h-3.5 text-amber-500" />
                        <span className="hidden sm:inline">Invoice</span>
                      </Link>

                      {/* Order Dossier Tracking Link */}
                      <Link
                        href={`/dashboard/customer/orders/${order.id}`}
                        className="px-3 py-2 rounded-xl gold-gradient-bg text-slate-950 text-xs font-bold transition-all flex items-center gap-1 hover:opacity-95 shadow-sm"
                        title="Open Full High-Security Order Dossier"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">Dossier</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Assay Certificate Full Pop-up Modal */}
      <AssayCertificateModal
        isOpen={!!selectedCertBar}
        onClose={() => setSelectedCertBar(null)}
        bar={selectedCertBar}
      />
    </div>
  );
}
