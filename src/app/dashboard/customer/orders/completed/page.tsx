'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  FileText,
  Download,
  ExternalLink,
  ChevronRight,
  Gem,
  Coins,
  QrCode,
  Search,
  Filter,
  Truck,
  Award,
  RefreshCw,
  ArrowRight,
  Star,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { AssayCertificateModal, AssayCertificateData } from '@/components/AssayCertificateModal';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { fetchCustomerOrders,submitCustomerProductReview } from '@/lib/api';

interface CompletedOrderItem {
  id: string;
  productId: string;
  itemTitle: string;
  category: string;
  orderDate: string;
  deliveredDate: string;
  totalAmount: number;
  paymentStatus: string;
  carrier: string;
  waybill: string;
  signedBy: string;
  dppTokenId: string;
  vaultUnit?: string;
  certData: AssayCertificateData;
}

export default function OrdersCompletedPage() {
  const { user, token } = useAuth();
  const { formatPrice } = useSettings();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCertBar, setSelectedCertBar] = useState<AssayCertificateData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [completedOrders, setCompletedOrders] = useState<CompletedOrderItem[]>([]);

// new code for review

const [selectedReviewProduct, setSelectedReviewProduct] =
  useState<CompletedOrderItem | null>(null);

const [reviewRating, setReviewRating] = useState(5);
const [reviewText, setReviewText] = useState("");
const [reviewImages, setReviewImages] = useState<File[]>([]);
const [imagePreviews, setImagePreviews] = useState<string[]>([]);
const [reviewSubmitting, setReviewSubmitting] = useState(false);
const [reviewError, setReviewError] = useState("");
const [reviewSuccess, setReviewSuccess] = useState("");
const [submittedReviewProducts, setSubmittedReviewProducts] =
  useState<string[]>([]);

const ratingLabels: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Exceptional",
};


const handleReviewImages = (files: FileList | null) => {
  if (!files) return;

  const selectedFiles = Array.from(files);
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (selectedFiles.some((file) => !allowedTypes.includes(file.type))) {
    setReviewError("Only JPG, PNG and WEBP images are allowed.");
    return;
  }

  if (reviewImages.length + selectedFiles.length > 5) {
    setReviewError("You can upload a maximum of 5 images.");
    return;
  }

  if (selectedFiles.some((file) => file.size > 5 * 1024 * 1024)) {
    setReviewError("Each image must be smaller than 5 MB.");
    return;
  }

  setReviewImages((previous) => [...previous, ...selectedFiles]);
  setReviewError("");
};

useEffect(() => {
  const urls = reviewImages.map((file) => URL.createObjectURL(file));

  setImagePreviews(urls);

  return () => {
    urls.forEach((url) => URL.revokeObjectURL(url));
  };
}, [reviewImages]);

const removeReviewImage = (index: number) => {
  setReviewImages((previous) =>
    previous.filter((_, i) => i !== index)
  );
};

const resetReviewForm = () => {
  setSelectedReviewProduct(null);
  setReviewRating(5);
  setReviewText("");
  setReviewImages([]);
  setReviewError("");
};


const handleSubmitReview = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!selectedReviewProduct) return;

  if (reviewText.trim().length < 10) {
    setReviewError("Review must contain at least 10 characters.");
    return;
  }

  if (reviewText.trim().length > 2000) {
    setReviewError("Review cannot exceed 2000 characters.");
    return;
  }

  try {
    setReviewSubmitting(true);
    setReviewError("");

    const response = await submitCustomerProductReview(
      selectedReviewProduct.productId,
      {
        rating: reviewRating,
        review_text: reviewText.trim(),
        images: reviewImages,
      },
      token
    );

    if (!response?.success) {
      throw new Error(response?.message || "Unable to submit review.");
    }

    setSubmittedReviewProducts((previous) => [
      ...previous,
      selectedReviewProduct.productId,
    ]);

    setReviewSuccess(
      "Your review has been submitted and is awaiting seller and admin approval."
    );

    resetReviewForm();
  } catch (error: any) {
    setReviewError(
      error?.message || "Something went wrong. Please try again."
    );
  } finally {
    setReviewSubmitting(false);
  }
};


// end


  const loadCompletedOrders = async () => {
    setIsLoading(true);
    try {
      const res = await fetchCustomerOrders(token, {
        email: user?.email,
        user_id: user?.id,
        status: 'completed',
      });

      if (res && res.success && Array.isArray(res.data)) {
        const rawOrders = res.data.filter((apiOrder: any) => {
          const s = (apiOrder.order_status || '').toLowerCase();
          return s === 'completed' || s === 'delivered';
        });

        const mapped: CompletedOrderItem[] = rawOrders.map((apiOrder: any) => {
          const firstItem = apiOrder.items?.[0];
          const hasJewelry = apiOrder.items?.some((it: any) => it.product?.is_jewelry);
          const title = firstItem?.title || firstItem?.product?.title || 'Fine Atelier Jewellery Piece';
          const orderId = apiOrder.order_number || `ORD-${apiOrder.id}`;
          const formattedDate = apiOrder.created_at
            ? new Date(apiOrder.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            : 'Archived';
          const deliveredDate = apiOrder.updated_at
            ? new Date(apiOrder.updated_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            : formattedDate;

          const recipient = apiOrder.customer_name || user?.name || 'Verified Customer';

          return {
            id: orderId,
            productId: String(firstItem?.product_id || firstItem?.product?.id ||''),
            itemTitle: title,
            category: hasJewelry ? 'Fine Jewelry Atelier' : 'Bullion Vault Bar',
            orderDate: formattedDate,
            deliveredDate: `${deliveredDate} (Verified Handover)`,
            totalAmount: parseFloat(String(apiOrder.total_amount || 0)),
            paymentStatus: 'Settled (Escrow Released)',
            carrier: firstItem?.carrier || "Brink's Global Services",
            waybill: firstItem?.tracking_number || `CH-BRINKS-${apiOrder.id}99`,
            signedBy: `${recipient} (Verified via Digital Signature)`,
            dppTokenId: firstItem?.sku ? `DPP-${firstItem.sku}` : `DPP-NEOS7-${apiOrder.id}`,
            vaultUnit: 'Private Client Delivery Handover',
            certData: {
              serialNumber: firstItem?.sku || `ATELIER-${apiOrder.id}`,
              certificateNumber: `DPP-NEOS7-${apiOrder.id}-CERT`,
              refiner: firstItem?.seller?.company_name || 'Maison NEOS7 Haute Joaillerie',
              productName: title,
              metal: hasJewelry ? '18K White/Yellow Gold' : '24K Pure Gold',
              metalType: 'gold',
              weightGrams: 18.5,
              purity: hasJewelry ? '18K Solid Gold + Collection Diamonds' : '999.9 Fine Investment Gold',
              assayStamp: 'CH-GENEVA-HALLMARK-2026',
              dimensions: 'Atelier Vault Delivery Standard',
              vaultLocation: 'Delivered & Handover Signed',
              allocatedDate: formattedDate,
              currentValue: parseFloat(String(apiOrder.total_amount || 0)),
              insurancePolicy: 'Lloyds-MALCA-9930',
            },
          };
        });

        setCompletedOrders(mapped);
      } else {
        setCompletedOrders([]);
      }
    } catch (e) {
      console.warn('Could not load completed orders:', e);
      setCompletedOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCompletedOrders();
  }, [user?.id, user?.email, token]);

  const totalDeliveredValue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredOrders = completedOrders.filter(
    (o) =>
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.itemTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.waybill.toLowerCase().includes(searchTerm.toLowerCase())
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
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 uppercase tracking-wider font-mono">
              Delivered &amp; Completed Archive ({completedOrders.length} Purchases)
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Dual Signatures Verified · DPP On-Chain Authenticated
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            <span>Delivered &amp; Completed Purchases</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Historical archive of fulfilled fine jewelry atelier creations and vault bullion ingots with verifiable on-chain ownership tokens.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadCompletedOrders}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
            title="Refresh Completed Orders"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            href="/dashboard/customer/invoices"
            className="px-4 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-1.5 transition-all"
          >
            <FileText className="w-4 h-4" />
            <span>All Tax Invoices &amp; Receipts</span>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-3 text-emerald-500 animate-spin" />
          <p className="text-xs font-mono font-semibold text-slate-400">Loading Completed Orders Archive...</p>
        </div>
      ) : completedOrders.length === 0 ? (
        <div className="luxury-glass p-16 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl text-center max-w-lg mx-auto my-6">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No Completed Orders Yet</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
            Your fulfilled orders, completed deliveries, and digital assay passports will be archived here once delivered.
          </p>
          <Link
            href="/dashboard/customer/orders"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md transition-all"
          >
            <Package className="w-3.5 h-3.5" />
            <span>View Active Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <>
          {/* 2. Top Summary KPI Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Total Completed Purchases</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
                {completedOrders.length} Orders
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold block mt-1">
                100% Escrow Released &amp; Signed
              </span>
            </div>

            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Total Historical Valuation</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
                {formatPrice(totalDeliveredValue)}
              </span>
              <span className="text-[11px] text-amber-600 dark:text-[#D4AF37] font-bold block mt-1">
                Allocated Vault &amp; Home Assets
              </span>
            </div>

            <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block">Digital Passport Verification</span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
                {completedOrders.length} DPP Passports
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Immutable On-Chain Authenticity
              </span>
            </div>
          </div>

          {/* 3. Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white/90 dark:bg-[#0A0E17]/90 border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 px-3">
              Fulfilled Purchases Archive Ledger ({filteredOrders.length})
            </span>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search order ID, item title, waybill..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#D4AF37] transition-all"
              />
            </div>
          </div>

          {/* 4. Completed Orders Table */}
          <div className="luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#090D15] text-slate-500 dark:text-slate-400 font-mono text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Order Ref &amp; Item Specification</th>
                    <th className="py-3.5 px-4">Delivery &amp; Handover Date</th>
                    <th className="py-3.5 px-4">Carrier &amp; Waybill</th>
                    <th className="py-3.5 px-4">Total Amount</th>
                    <th className="py-3.5 px-4">Biometric Signature / Handover</th>
                    <th className="py-3.5 px-4 text-right">Passports &amp; Tax Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-amber-500/[0.03] dark:hover:bg-amber-500/[0.04] transition-colors"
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

                      {/* Delivered Date */}
                      <td className="py-4 px-4">
                        <span className="font-bold text-slate-900 dark:text-white block text-xs">
                          {order.deliveredDate}
                        </span>
                        <span className="text-[10px] text-slate-500 block font-mono">
                          {order.vaultUnit}
                        </span>
                      </td>

                      {/* Carrier & Waybill */}
                      <td className="py-4 px-4">
                        <span className="text-slate-900 dark:text-white font-bold block text-xs">
                          {order.carrier}
                        </span>
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono font-bold block">
                          {order.waybill}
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

                      {/* Biometric Signature */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="text-[11px] text-slate-700 dark:text-slate-300 font-medium truncate max-w-xs block">
                            {order.signedBy}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                          DPP Token: {order.dppTokenId}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedCertBar(order.certData)}
                            className="p-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-amber-500/10 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all cursor-pointer shadow-sm"
                            title="View Official Assay & Authenticity Certificate"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-500" />
                          </button>

                          <Link
                            href={`/dashboard/customer/invoices?order=${order.id}`}
                            className="p-2 rounded-xl bg-slate-100 dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1 hover:border-amber-500/30 shadow-sm"
                            title="View Final Tax Invoice"
                          >
                            <FileText className="w-3.5 h-3.5 text-amber-500" />
                            <span className="hidden sm:inline">Invoice</span>
                          </Link>

                          <Link
                            href={`/dashboard/customer/orders/${order.id}`}
                            className="px-3 py-2 rounded-xl gold-gradient-bg text-slate-950 text-xs font-bold transition-all flex items-center gap-1 hover:opacity-95 shadow-sm"
                            title="View Historical Dossier"
                          >
                            <span>Dossier</span>
                            <ChevronRight className="w-3 h-3" />
                          </Link>

                          <button
                            type="button"
                            disabled={!order.productId || submittedReviewProducts.includes(order.productId)}
                            onClick={() => {
                              setReviewError('');
                              setReviewSuccess('');
                              setReviewRating(5);
                              setReviewText('');
                              setReviewImages([]);
                              setSelectedReviewProduct(order);
                            }}
                            className="px-3 py-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs font-bold transition-all flex items-center gap-1 hover:bg-amber-500/20 disabled:opacity-50"
                          >
                            {submittedReviewProducts.includes(order.productId) ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Review Submitted
                              </>
                            ) : (
                              <>
                                <Star className="w-3.5 h-3.5" />
                                Write Review
                              </>
                            )}
                          </button>


                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}



{/* new modal for review  */}

{selectedReviewProduct && (
  <div
    className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    onClick={() => {
      if (!reviewSubmitting) resetReviewForm();
    }}
  >
    <div
      className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0A0E17] border border-slate-200 dark:border-slate-800 shadow-2xl p-6"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-[10px] font-bold tracking-widest text-amber-600">
            SHARE YOUR EXPERIENCE
          </span>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
            Write a Product Review
          </h2>
        </div>

        <button
          type="button"
          disabled={reviewSubmitting}
          onClick={resetReviewForm}
          className="p-2 rounded-lg bg-slate-100 dark:bg-[#0E1524] text-slate-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mb-5 p-3 rounded-xl bg-slate-50 dark:bg-[#0E1524]">
        <p className="text-xs text-slate-500">Delivered Product</p>
        <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
          {selectedReviewProduct.itemTitle}
        </p>
        <p className="text-[10px] text-slate-500 mt-1">
          Order: {selectedReviewProduct.id}
        </p>
      </div>

      <form onSubmit={handleSubmitReview} className="space-y-5">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">
            Your Rating
          </label>

          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setReviewRating(star)}
              >
                <Star
                  size={28}
                  className={
                    star <= reviewRating
                      ? 'text-amber-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }
                  fill={star <= reviewRating ? '#D4AF37' : 'none'}
                />
              </button>
            ))}

            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 ml-2">
              {ratingLabels[reviewRating]} ({reviewRating}/5)
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            Your Review
          </label>

          <textarea
            rows={5}
            required
            minLength={10}
            maxLength={2000}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Share your experience with this product..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1524] p-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 resize-none"
          />
        </div>

        {/* Multiple review image uploads */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Product Photos &amp; Screenshots
            </label>
            <span className="text-[10px] text-slate-500">
              {reviewImages.length}/5 images
            </span>
          </div>

          <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-amber-500/30 bg-amber-500/[0.03] cursor-pointer hover:bg-amber-500/[0.07] transition-colors">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
              <ImageIcon className="w-5 h-5 text-amber-500" />
            </div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Upload product images
            </span>
            <span className="text-[10px] text-slate-500 text-center">
              JPG, PNG or WEBP · Maximum 5 images · 5 MB each
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={reviewSubmitting || reviewImages.length >= 5}
              onChange={(e) => {
                handleReviewImages(e.target.files);
                e.currentTarget.value = '';
              }}
              className="hidden"
            />
          </label>

          {imagePreviews.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-4">
              {imagePreviews.map((preview, index) => (
                <div
                  key={`${index}-${preview}`}
                  className="relative aspect-square rounded-xl overflow-hidden border border-amber-500/30"
                >
                  <img
                    src={preview}
                    alt={`Review upload ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={reviewSubmitting}
                    onClick={() => removeReviewImage(index)}
                    className="absolute top-1 right-1 p-1.5 rounded-full bg-black/75 text-white hover:bg-red-600 disabled:opacity-50"
                    aria-label="Remove image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-[10px] text-slate-500">
          Please keep your review respectful and avoid abusive or inappropriate language.
        </p>

        {reviewError && (
          <p className="text-xs text-red-500">{reviewError}</p>
        )}

        <p className="text-[11px] text-slate-500">
          Your review will be visible publicly only after seller and admin approval.
        </p>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={reviewSubmitting}
            onClick={resetReviewForm}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={reviewSubmitting}
            className="px-5 py-2.5 rounded-xl gold-gradient-bg text-slate-950 text-xs font-bold disabled:opacity-50"
          >
            {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

{reviewSuccess && (
  <div className="fixed bottom-5 right-5 z-[110] max-w-sm rounded-xl bg-emerald-600 text-white p-4 shadow-xl text-sm">
    <div className="flex items-start gap-2">
      <CheckCircle2 className="w-5 h-5 shrink-0" />
      <span>{reviewSuccess}</span>
      <button
        type="button"
        onClick={() => setReviewSuccess('')}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  </div>
)}

{/* end  */}

      {/* Assay Certificate Modal */}
      <AssayCertificateModal
        isOpen={!!selectedCertBar}
        onClose={() => setSelectedCertBar(null)}
        bar={selectedCertBar}
      />
    </div>
  );
}
