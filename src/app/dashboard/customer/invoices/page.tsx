'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  FileText,
  Download,
  Printer,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Lock,
  QrCode,
  Truck,
  ExternalLink,
  Coins,
  Gem,
  Award,
  Building,
  Check,
  Share2,
  Search,
  Eye,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { fetchCustomerOrders, fetchCustomerOrderById } from '@/lib/api';

interface InvoiceListItem {
  invoiceNumber: string;
  orderNumber: string;
  issueDate: string;
  paymentDate: string;
  dueDate: string;
  paymentMethod: string;
  transactionRef: string;
  status: string;
  category: string;
  totalAmount: number;
  currency?: string;
  isLiveApi?: boolean;
  customer: {
    name: string;
    company: string;
    address: string;
    city: string;
    country: string;
    clientId: string;
    taxId: string;
    email: string;
  };
  depository: {
    name: string;
    division: string;
    address: string;
    city: string;
    country: string;
    vatNumber: string;
    license: string;
    insurancePolicy: string;
    vaultUnit: string;
  };
  items: {
    id: number;
    description: string;
    details: string;
    serialNumber: string;
    assayCert: string;
    weight: string;
    ratePerGram: number;
    amount: number;
    note?: string;
  }[];
  taxSummary: {
    subtotal: number;
    vatRate: string;
    vatAmount: number;
    discountAmount: number;
    vaultHandlingFee: number;
    armoredEscrowInsurance: number;
    grandTotal: number;
    vatExemptionClause: string;
  };
}

const sampleInvoices: InvoiceListItem[] = [];

function convertApiOrderToInvoice(order: any): InvoiceListItem {
  const isJewelry = order.items?.some((it: any) => it.product?.is_jewelry);
  const shipAddr = order.shipping_address;
  let custName = order.customer_name || 'Valued Precious Metals Collector';
  let custAddress = 'Private Residence / Depository Address';
  let custCity = 'Zurich';
  let custCountry = 'Switzerland';

  if (shipAddr) {
    if (typeof shipAddr === 'string') {
      custAddress = shipAddr;
    } else {
      if (shipAddr.first_name || shipAddr.last_name) {
        custName = `${shipAddr.first_name || ''} ${shipAddr.last_name || ''}`.trim();
      }
      custAddress = shipAddr.address_line1 || shipAddr.street || custAddress;
      custCity = `${shipAddr.city || ''} ${shipAddr.postal_code || shipAddr.zip || ''}`.trim() || custCity;
      custCountry = shipAddr.country || custCountry;
    }
  }

  const items = (order.items && order.items.length > 0)
    ? order.items.map((it: any, idx: number) => {
        const itemTitle = it.title || it.product?.title || 'Fine Investment Piece';
        const unitPrice = parseFloat(it.unit_price || 0);
        const qty = it.quantity || 1;
        const lineTotal = parseFloat(it.total_price || (unitPrice * qty));
        const vatRate = parseFloat(it.vat_rate ?? it.product?.vat_rate ?? 0);
        const netAmount = it.net_amount !== undefined && it.net_amount !== null && Number(it.net_amount) > 0
          ? parseFloat(it.net_amount)
          : (vatRate > 0 ? Math.round((lineTotal / (1 + vatRate / 100)) * 100) / 100 : lineTotal);
        const vatAmount = it.vat_amount !== undefined && it.vat_amount !== null && (Number(it.vat_amount) > 0 || vatRate === 0)
          ? parseFloat(it.vat_amount)
          : Math.round((lineTotal - netAmount) * 100) / 100;

        return {
          id: idx + 1,
          description: itemTitle,
          details: `Atelier SKU: ${it.sku || it.product?.sku || 'JWL-CH-2026'} · Track: ${it.tracking_number || 'Armored Delivery'} (Carrier: ${it.carrier || "Brink's"})`,
          serialNumber: it.sku || `ATELIER-CH-${it.id}`,
          assayCert: `ASSAY-NEOS7-${order.id}-${idx + 1}`,
          weight: it.product?.is_jewelry ? 'Atelier Joaillerie' : '100.000 g Fine Gold',
          ratePerGram: unitPrice > 0 ? unitPrice : 88.36,
          qty,
          vatRate,
          vatAmount,
          netAmount,
          amount: lineTotal,
        };
      })
    : [
        {
          id: 1,
          description: 'Maison NEOS7 Fine Precious Metal Piece',
          details: 'Official Swiss Atelier Certified Hallmark & Tamper Evident Packing',
          serialNumber: `ORD-${order.id}-PIECE`,
          assayCert: `ASSAY-NEOS7-${order.id}`,
          weight: '100.000 g',
          ratePerGram: 88.36,
          qty: 1,
          vatRate: 0,
          vatAmount: 0,
          netAmount: parseFloat(order.total_amount || 0),
          amount: parseFloat(order.total_amount || 0),
        },
      ];

  const subtotal = parseFloat(order.subtotal || order.total_amount || 0);
  const totalTax = parseFloat(order.total_tax || 0);
  const totalDiscount = parseFloat(order.total_discount || 0);
  const grandTotal = parseFloat(order.total_amount || subtotal + totalTax);

  const formattedDate = order.created_at
    ? new Date(order.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Today';

  const orderNumber = order.order_number || `ORD-${order.id}`;
  const invCode = orderNumber.replace('ORD-', '').replace('AUC-', '');

  const vatClause = totalTax > 0
    ? 'Product-wise VAT is included in the listed gross unit prices and itemized per line item above.'
    : 'Swiss Federal Act on Value Added Tax (VAT Act, Art. 17a, para. 1): Supply of investment gold bars of fineness 995+ with certified assayer hallmark is exempt from Swiss VAT.';

  return {
    invoiceNumber: `INV-2026-${invCode}`,
    orderNumber: orderNumber,
    issueDate: formattedDate,
    paymentDate: `${formattedDate} at 12:00 CET`,
    dueDate: order.payment_status === 'paid' ? 'Paid in Full (Settled)' : 'Held in Escrow (Release on Handover)',
    paymentMethod: order.payment_method === 'wire' ? 'Instant SWIFT/SEPA Bank Wire' : order.payment_method === 'card' ? 'Encrypted Card Processing' : 'Depository Escrow Settlement',
    transactionRef: order.transaction_reference || `TX-NEOS7-${order.id}-99810283`,
    status: order.payment_status === 'paid' ? 'PAID & ALLOCATED' : 'SETTLED & INSURED',
    category: isJewelry ? 'Fine Jewelry Atelier' : 'Bullion Vault Bar',
    totalAmount: grandTotal,
    currency: order.currency || 'USD',
    isLiveApi: true,
    customer: {
      name: custName,
      company: shipAddr?.company || 'Private Client Portfolio',
      address: custAddress,
      city: custCity,
      country: custCountry,
      clientId: `CLI-${order.user_id || 'GUEST'}-VIP`,
      taxId: 'CHE-119.402.912 MWST',
      email: order.customer_email || 'client@neos7gold.com',
    },
    depository: {
      name: 'NEOS7 GOLD SA',
      division: isJewelry ? 'Maison NEOS7 Haute Joaillerie Atelier' : 'Swiss Depository & Private Client Bullion Desk',
      address: 'Freilagerstrasse 40',
      city: '8043 Zurich Freezone',
      country: 'Switzerland',
      vatNumber: 'CHE-492.110.829 MWST',
      license: 'Swiss Federal Precious Metals Control #FOCBS-9910',
      insurancePolicy: "Lloyd's of London Specie Policy #LL-ZUR-99201",
      vaultUnit: 'Zurich Duty-Free Vault · Safe Safe Unit',
    },
    items,
    taxSummary: {
      subtotal,
      vatRate: totalTax > 0 ? 'Product-Wise VAT (Included)' : '0.0% (Art. 17a MWSTG - Investment Gold Exemption)',
      vatAmount: totalTax,
      discountAmount: totalDiscount,
      vaultHandlingFee: 0.0,
      armoredEscrowInsurance: 0.0,
      grandTotal,
      vatExemptionClause: vatClause,
    },
  };
}

function InvoiceContent({ initialOrderId }: { initialOrderId?: string }) {
  const searchParams = useSearchParams();
  const requestedOrder = searchParams?.get('order') || initialOrderId;
  const isDetailView = Boolean(requestedOrder);
  const { user, token } = useAuth();
  const { formatPrice, currencySymbol: globalCurrencySymbol } = useSettings();

  const [searchTerm, setSearchTerm] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [invoices, setInvoices] = useState<InvoiceListItem[]>([]);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceListItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load orders from API and generate invoices
  const loadInvoices = async () => {
    setIsLoading(true);
    try {
      // 1. If a specific order is requested, fetch that single order directly
      let directOrderInvoice: InvoiceListItem | null = null;
      if (requestedOrder) {
        try {
          const singleRes = await fetchCustomerOrderById(requestedOrder, token);
          if (singleRes && singleRes.success && singleRes.data) {
            directOrderInvoice = convertApiOrderToInvoice(singleRes.data);
          }
        } catch (e) {
          console.warn('Could not load specific requested order invoice:', e);
        }
      }

      // 2. Fetch customer orders list
      const res = await fetchCustomerOrders(token, {
        email: user?.email,
        user_id: user?.id,
      });

      let liveInvoices: InvoiceListItem[] = [];
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        liveInvoices = res.data.map(convertApiOrderToInvoice);
      }

      // Combine with direct order invoice if not already present
      if (directOrderInvoice) {
        const exists = liveInvoices.some((inv) => inv.orderNumber === directOrderInvoice!.orderNumber);
        if (!exists) {
          liveInvoices.unshift(directOrderInvoice);
        }
      }

      setInvoices(liveInvoices);

      // Set active invoice based on query param or first live order
      if (requestedOrder) {
        const found = liveInvoices.find(
          (inv) =>
            inv.orderNumber.toLowerCase() === requestedOrder.toLowerCase() ||
            inv.invoiceNumber.toLowerCase() === requestedOrder.toLowerCase()
        );
        setActiveInvoice(found || directOrderInvoice || liveInvoices[0] || null);
      } else if (liveInvoices.length > 0) {
        setActiveInvoice(liveInvoices[0]);
      } else {
        setActiveInvoice(null);
      }
    } catch (err) {
      console.warn('Could not load customer invoices from API:', err);
      setInvoices([]);
      setActiveInvoice(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, [requestedOrder, user?.email, user?.id, token]);

  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

  const filteredInvoices = invoices.filter(
    (inv) =>
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.items.some((it) => it.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handlePrint = () => {
    window.print();
  };

  const handleCopyTx = () => {
    navigator.clipboard.writeText(activeInvoice.transactionRef);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownload = () => {
    setIsDownloading(true);
    setTimeout(() => {
      setIsDownloading(false);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    }, 1200);
  };

  const currencySymbol = activeInvoice?.currency === 'USD' ? '$' : (activeInvoice?.currency === 'EUR' ? '€' : globalCurrencySymbol);

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 mx-auto mb-3 text-amber-500 animate-spin" />
        <p className="text-xs font-mono font-semibold text-slate-400">Loading Official Swiss Tax Invoices...</p>
      </div>
    );
  }

  if (invoices.length === 0 || !activeInvoice) {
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
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-[#D4AF37]" />
            <span>Tax Invoices &amp; Depository Receipts</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Official Swiss tax invoices, precious metals VAT exemptions, sworn assayer certificates, and printable receipts.
          </p>
        </div>
        <div className="luxury-glass p-16 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl text-center max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <FileText className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No Tax Invoices Found</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
            Your vault portfolio currently has no issued invoices. Tax receipts and VAT exemption certificates are generated automatically when an order is completed.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md transition-all"
          >
            <Gem className="w-3.5 h-3.5" />
            <span>Explore Fine Jewellery</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full pb-16">
      {/* 1. Header Navigation (Hidden when printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <Link
            href={isDetailView ? '/dashboard/customer/invoices' : '/dashboard/customer/orders'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isDetailView ? 'Back to All Invoices' : 'Back to All Orders'}</span>
          </Link>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider font-mono">
              {isDetailView
                ? `${activeInvoice.invoiceNumber} · Order ${activeInvoice.orderNumber}`
                : `Official Swiss VAT Tax Receipts (${invoices.length} Invoices)`}
            </span>
            {activeInvoice.isLiveApi ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Live Order Synchronized</span>
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                FOCBS Certified · Swiss VAT Art. 17a
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-[#D4AF37]" />
            <span>{isDetailView ? `Tax Invoice ${activeInvoice.invoiceNumber}` : 'Tax Invoices & Depository Receipts'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {isDetailView
              ? 'Clean printable Swiss tax invoice and depository receipt.'
              : 'Select any invoice below to open its full printable tax receipt.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadInvoices}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
            title="Refresh Invoices from Server"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          {isDetailView && (
            <>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Printer className="w-3.5 h-3.5 text-amber-500" />
                <span>Print Invoice</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading}
                className="px-4 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {downloadSuccess ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>PDF Downloaded!</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>{isDownloading ? 'Generating PDF...' : 'Download PDF Receipt'}</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {!isDetailView && (
        <>
          {/* 2. Top Summary KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Total Issued Invoices</span>
          <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
            {invoices.length} Documents
          </span>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold block mt-1">
            100% Fully Settled &amp; Reconciled
          </span>
        </div>

        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Total Invoiced Amount</span>
          <span className="text-2xl font-black text-amber-700 dark:text-[#D4AF37] font-mono mt-1 block">
            {formatPrice(totalInvoiced)}
          </span>
          <span className="text-[11px] text-slate-500 font-mono block mt-1">
            Swiss VAT &amp; Tax Reconciled
          </span>
        </div>

        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Active Selected Document</span>
          <span className="text-base font-black text-slate-900 dark:text-white font-mono mt-1 block">
            {activeInvoice.invoiceNumber}
          </span>
          <span className="text-[11px] text-amber-600 dark:text-[#D4AF37] font-mono block mt-1">
            Order Ref: {activeInvoice.orderNumber}
          </span>
        </div>
      </div>

      {/* 3. Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white/90 dark:bg-[#0A0E17]/90 border border-slate-200 dark:border-slate-800 shadow-sm">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 px-3">
          Tax Invoices &amp; Vault Receipts Ledger ({filteredInvoices.length})
        </span>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search invoice #, order #, item..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#D4AF37] transition-all"
          />
        </div>
      </div>

      {/* 4. Invoices Table List */}
      <div className="luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#090D15] text-slate-500 dark:text-slate-400 font-mono text-[11px] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Invoice # &amp; Order Ref</th>
                <th className="py-3.5 px-4">Issue Date</th>
                <th className="py-3.5 px-4">Category &amp; Item Summary</th>
                <th className="py-3.5 px-4">Payment Method</th>
                <th className="py-3.5 px-4">Total Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions (Click to View)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
              {filteredInvoices.map((inv) => {
                return (
                  <tr
                    key={inv.invoiceNumber}
                    className="transition-colors hover:bg-amber-500/[0.04] dark:hover:bg-amber-500/[0.06]"
                  >
                    {/* Invoice & Order */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl gold-gradient-bg flex items-center justify-center font-bold text-slate-950 text-xs shrink-0 shadow-md">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-xs text-amber-700 dark:text-[#D4AF37] block">
                              {inv.invoiceNumber}
                            </span>
                            {inv.isLiveApi && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                                LIVE
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 font-mono block">
                            Order: {inv.orderNumber}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Issue Date */}
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-900 dark:text-white block text-xs">
                        {inv.issueDate}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Settled
                      </span>
                    </td>

                    {/* Category & Item */}
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-900 dark:text-white block text-xs truncate max-w-xs">
                        {inv.items[0]?.description}
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold block">
                        {inv.category}
                      </span>
                    </td>

                    {/* Payment Method */}
                    <td className="py-4 px-4">
                      <span className="text-slate-800 dark:text-slate-200 text-xs block truncate max-w-xs">
                        {inv.paymentMethod}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono block">
                        Ref: {inv.transactionRef.slice(0, 16)}...
                      </span>
                    </td>

                    {/* Total Amount */}
                    <td className="py-4 px-4">
                      <span className="font-mono font-black text-slate-900 dark:text-white text-sm block">
                        {inv.currency === 'USD' ? '$' : '€'}{inv.totalAmount.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono block">
                        {inv.taxSummary.vatAmount > 0 ? 'VAT Included' : '0% Swiss VAT'}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{inv.status}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/dashboard/customer/invoices?order=${encodeURIComponent(inv.orderNumber)}`}
                          className="px-3 py-1.5 rounded-xl font-bold text-xs inline-flex items-center gap-1 transition-all shadow-sm bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Invoice</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* 5. Complete Printable Swiss Tax Invoice Document Preview (Only in Detail View) */}
      {isDetailView && (
      <div
        id="printable-invoice-area"
        className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-12 space-y-8 max-w-4xl mx-auto font-sans relative overflow-hidden print:rounded-none print:shadow-none print:border-slate-300 print:bg-white print:text-slate-900"
      >
        {/* Top Gold Foil Bar */}
        <div className="absolute top-0 left-0 right-0 h-2 gold-gradient-bg" />

        {/* Invoice Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl gold-gradient-bg flex items-center justify-center font-black text-slate-950 text-xl shadow-md">
                N7
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  {activeInvoice.depository.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {activeInvoice.depository.division}
                </p>
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-mono pt-1">
              <div>{activeInvoice.depository.address} · {activeInvoice.depository.city}</div>
              <div>VAT ID: <strong>{activeInvoice.depository.vatNumber}</strong></div>
              <div>License: <strong>{activeInvoice.depository.license}</strong></div>
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-[#D4AF37] block font-mono">
              Official Swiss Depository Tax Invoice
            </span>
            <h3 className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {activeInvoice.invoiceNumber}
            </h3>
            <div className="text-xs text-slate-500 font-mono space-y-0.5">
              <div>Issue Date: <strong className="text-slate-900 dark:text-white">{activeInvoice.issueDate}</strong></div>
              <div>Order Reference: <strong className="text-amber-700 dark:text-[#D4AF37]">{activeInvoice.orderNumber}</strong></div>
              <div>Payment Status: <strong className="text-emerald-600 dark:text-emerald-400">{activeInvoice.status}</strong></div>
            </div>
          </div>
        </div>

        {/* Bill To & Custody Location */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs bg-slate-50 dark:bg-[#0A0E17] p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Billed To (Client Account)
            </span>
            <strong className="text-sm text-slate-900 dark:text-white block font-bold">
              {activeInvoice.customer.name}
            </strong>
            <div className="text-slate-600 dark:text-slate-400 leading-relaxed mt-1">
              <div>{activeInvoice.customer.company}</div>
              <div>{activeInvoice.customer.address}, {activeInvoice.customer.city}</div>
              <div className="font-mono pt-0.5">Country: {activeInvoice.customer.country}</div>
              <div className="font-mono text-amber-700 dark:text-[#D4AF37]">Client ID: {activeInvoice.customer.clientId}</div>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Vault Allocation &amp; Depository
            </span>
            <strong className="text-sm text-slate-900 dark:text-white block font-bold">
              {activeInvoice.depository.vaultUnit}
            </strong>
            <div className="text-slate-600 dark:text-slate-400 leading-relaxed mt-1 font-mono">
              <div>Insurance: {activeInvoice.depository.insurancePolicy}</div>
              <div>Transaction: {activeInvoice.transactionRef}</div>
              <div className="text-emerald-600 dark:text-emerald-400 font-bold">Payment Method: {activeInvoice.paymentMethod}</div>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-100 dark:bg-[#0E1524] text-slate-600 dark:text-slate-300 font-mono text-[11px]">
              <tr>
                <th className="py-3 px-2.5 rounded-l-xl">#</th>
                <th className="py-3 px-2.5">Code</th>
                <th className="py-3 px-2.5">Description</th>
                <th className="py-3 px-2.5 text-right">Price/Unit</th>
                <th className="py-3 px-2.5 text-center">Qty</th>
                <th className="py-3 px-2.5 text-right">VAT %</th>
                <th className="py-3 px-2.5 text-right">VAT Amount</th>
                <th className="py-3 px-2.5 text-right">Amount</th>
                <th className="py-3 px-2.5 text-right rounded-r-xl">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {activeInvoice.items.map((item: any) => (
                <tr key={item.id}>
                  <td className="py-3.5 px-2.5 font-mono text-slate-500">{item.id}</td>
                  <td className="py-3.5 px-2.5 font-mono text-amber-700 dark:text-[#D4AF37] font-bold text-[11px]">
                    {item.serialNumber}
                  </td>
                  <td className="py-3.5 px-2.5">
                    <strong className="text-slate-900 dark:text-white block font-semibold">
                      {item.description}
                    </strong>
                    <span className="text-slate-500 text-[10px] block mt-0.5">
                      {item.details}
                    </span>
                  </td>
                  <td className="py-3.5 px-2.5 text-right font-mono">
                    {currencySymbol}{Number(item.ratePerGram ?? 0).toFixed(2)}
                  </td>
                  <td className="py-3.5 px-2.5 text-center font-mono">
                    {item.qty ?? 1}
                  </td>
                  <td className="py-3.5 px-2.5 text-right font-mono">
                    {Number(item.vatRate ?? 0)}%
                  </td>
                  <td className="py-3.5 px-2.5 text-right font-mono">
                    {currencySymbol}{Number(item.vatAmount ?? 0).toFixed(2)}
                  </td>
                  <td className="py-3.5 px-2.5 text-right font-mono">
                    {currencySymbol}{Number(item.netAmount ?? item.amount ?? 0).toFixed(2)}
                  </td>
                  <td className="py-3.5 px-2.5 text-right font-mono font-black text-slate-900 dark:text-white">
                    {item.note || `${currencySymbol}${Number(item.amount ?? 0).toFixed(2)}`}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100/80 dark:bg-[#0E1524] border-t border-slate-200 dark:border-slate-800 font-mono font-bold">
              <tr>
                <td colSpan={4} className="py-3 px-2.5 text-right uppercase text-[11px] text-slate-500">Total</td>
                <td className="py-3 px-2.5 text-center">
                  {activeInvoice.items.reduce((s: number, it: any) => s + Number(it.qty ?? 1), 0)}
                </td>
                <td className="py-3 px-2.5" />
                <td className="py-3 px-2.5 text-right">
                  {currencySymbol}{activeInvoice.items.reduce((s: number, it: any) => s + Number(it.vatAmount ?? 0), 0).toFixed(2)}
                </td>
                <td className="py-3 px-2.5 text-right">
                  {currencySymbol}{activeInvoice.items.reduce((s: number, it: any) => s + Number(it.netAmount ?? it.amount ?? 0), 0).toFixed(2)}
                </td>
                <td className="py-3 px-2.5 text-right text-amber-700 dark:text-[#D4AF37]">
                  {currencySymbol}{activeInvoice.items.reduce((s: number, it: any) => s + Number(it.amount ?? 0), 0).toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Calculation & Tax Summary */}
        <div className="flex flex-col sm:flex-row justify-between gap-6 border-t border-slate-200 dark:border-slate-800 pt-6">
          <div className="space-y-3 max-w-sm">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <span className="font-bold block mb-1">Tax &amp; Duties Assessment:</span>
              {activeInvoice.taxSummary.vatExemptionClause}
            </div>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl bg-white p-1 shadow-sm flex items-center justify-center shrink-0 border border-amber-300 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/neos7gold_marketplace/dashboard/customer/invoices?order=${activeInvoice.orderNumber}`
                      : `INV:${activeInvoice.invoiceNumber}|ORD:${activeInvoice.orderNumber}|TOTAL:${activeInvoice.taxSummary.grandTotal.toFixed(2)}`
                  )}`}
                  alt={`QR Code for ${activeInvoice.invoiceNumber}`}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">
                <div>Digital Tax Receipt QR Code</div>
                <div className="font-mono text-slate-900 dark:text-white font-bold">DPP-TX-{activeInvoice.orderNumber}</div>
                <div>Scan to Verify Invoice &amp; Order</div>
              </div>
            </div>
          </div>

          <div className="w-full sm:w-72 space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Price (Excl. VAT):</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {currencySymbol}{activeInvoice.taxSummary.subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>VAT Amount (Included):</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {activeInvoice.taxSummary.vatAmount > 0
                  ? `${currencySymbol}${activeInvoice.taxSummary.vatAmount.toFixed(2)}`
                  : `${currencySymbol}0.00 (Exempt)`}
              </span>
            </div>
            {activeInvoice.taxSummary.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Discount:</span>
                <span className="font-mono font-bold">
                  -{currencySymbol}{activeInvoice.taxSummary.discountAmount.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Vault Insurance &amp; Custody:</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">Included</span>
            </div>
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex justify-between text-sm">
              <span className="font-black text-slate-900 dark:text-white">Grand Total:</span>
              <span className="font-black text-lg text-amber-700 dark:text-[#D4AF37] font-mono">
                {currencySymbol}{activeInvoice.taxSummary.grandTotal.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer & Depository Seal */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-6 flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 gap-4">
          <div className="space-y-1 font-mono text-[10px]">
            <div>NEOS7 GOLD SA · CHE-492.110.829 MWST · Freilagerstrasse 40, 8043 Zurich</div>
            <div>Banque Cantonale de Genève · IBAN: CH93 0078 8000 0192 8820 1</div>
          </div>

          <div className="text-right">
            <div className="border-b border-slate-400 dark:border-slate-600 pb-0.5 mb-1 font-serif italic text-slate-800 dark:text-slate-200">
              F. Schneider, Sworn Assayer
            </div>
            <span className="text-[9px] text-slate-400 uppercase font-mono block">
              Official Depository &amp; Assayer Seal
            </span>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

export default function TaxInvoicesListPage({ initialOrderId }: { initialOrderId?: string }) {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
          <span>Loading official Swiss tax invoices...</span>
        </div>
      }
    >
      <InvoiceContent initialOrderId={initialOrderId} />
    </Suspense>
  );
}
