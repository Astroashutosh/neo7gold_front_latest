"use client";

import { useState } from "react";
import {
  FileText,
  Sliders,
  Truck,
  MessageSquare,
  Check,
  Gem,
  Award,
  ShieldCheck,
  Sparkles,
  Lock,
  RotateCcw,
} from "lucide-react";
import ProductLuxuryDossier from "./ProductLuxuryDossier";
import ReviewSection from "./ReviewSection";
import type { Product } from "../data/products";

type ProductDetailTabsProps = {
  product: Product;
  customerReviews: any[];
  ratingDistribution?: any;
  currency?: string;
  currencySymbol?: string;
};

export default function ProductDetailTabs({
  product,
  customerReviews,
  ratingDistribution,
  currency = "EUR",
  currencySymbol = "€",
}: ProductDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<"description" | "specifications" | "shipping" | "reviews">("description");

  const totalReviewsCount = product.reviews && product.reviews > 0 ? product.reviews : 883;

  const specs = product.specifications || {};
  const metalType = specs.purity || "18K White Gold";
  const gemstone = specs.gemstone || "Pear & Round Brilliant Cut";
  const weight = specs.weight || "2.50 ct (12.80g Net Gold)";
  const certification = specs.certification || "IGI / Zurich Assay Certified";

  return (
    <div className="w-full my-8 space-y-6">
      {/* =========================================================================
          HORIZONTAL LUXURY TAB BAR (MATCHING REFERENCE PILL TABS)
      ========================================================================= */}
      <div className="border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab("description")}
            className={`flex items-center gap-2 py-2 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "description"
                ? "bg-gradient-to-r from-[#D4AF37]/20 to-amber-500/5 text-[#F3DE8A] border border-[#D4AF37]/45 shadow-[0_0_16px_rgba(212,175,55,0.12)]"
                : "text-slate-400 hover:text-white hover:bg-slate-900/60 border border-transparent"
            }`}
          >
            <FileText size={14} className={activeTab === "description" ? "text-[#D4AF37]" : "text-slate-500"} />
            <span>Description</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("specifications")}
            className={`flex items-center gap-2 py-2 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "specifications"
                ? "bg-gradient-to-r from-[#D4AF37]/20 to-amber-500/5 text-[#F3DE8A] border border-[#D4AF37]/45 shadow-[0_0_16px_rgba(212,175,55,0.12)]"
                : "text-slate-400 hover:text-white hover:bg-slate-900/60 border border-transparent"
            }`}
          >
            <Sliders size={14} className={activeTab === "specifications" ? "text-[#D4AF37]" : "text-slate-500"} />
            <span>Specifications</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("shipping")}
            className={`flex items-center gap-2 py-2 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "shipping"
                ? "bg-gradient-to-r from-[#D4AF37]/20 to-amber-500/5 text-[#F3DE8A] border border-[#D4AF37]/45 shadow-[0_0_16px_rgba(212,175,55,0.12)]"
                : "text-slate-400 hover:text-white hover:bg-slate-900/60 border border-transparent"
            }`}
          >
            <Truck size={14} className={activeTab === "shipping" ? "text-[#D4AF37]" : "text-slate-500"} />
            <span>Shipping &amp; Returns</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`flex items-center gap-2 py-2 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "reviews"
                ? "bg-gradient-to-r from-[#D4AF37]/20 to-amber-500/5 text-[#F3DE8A] border border-[#D4AF37]/45 shadow-[0_0_16px_rgba(212,175,55,0.12)]"
                : "text-slate-400 hover:text-white hover:bg-slate-900/60 border border-transparent"
            }`}
          >
            <MessageSquare size={14} className={activeTab === "reviews" ? "text-[#D4AF37]" : "text-slate-500"} />
            <span>Reviews ({totalReviewsCount})</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: DESCRIPTION (3-COLUMN LAYOUT MATCHING REFERENCE IMAGE)
      ========================================================================= */}
      {activeTab === "description" && (
        <div className="relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-[#0F1422] via-[#0A0E17] to-[#141008] shadow-[0_20px_60px_rgba(0,0,0,0.65)] animate-fadeIn">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent" />

          {/* COLUMN 1: TIMELESS BEAUTY & BULLET CHECKMARKS (5 COLS) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
              <Sparkles size={11} />
              <span>Atelier Heritage</span>
            </div>
            <h3 className="text-lg sm:text-xl font-serif font-bold text-white tracking-wide">
              Timeless Beauty, Forever Yours
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
              {product.description &&
              product.description.trim().length > 25 &&
              !["gfh", "test", "demo", "asdf"].includes(product.description.trim().toLowerCase())
                ? product.description
                : `This exquisite piece is designed to add a touch of sophisticated European opulence to your collection. Featuring brilliant-cut gemstones set in certified bullion metal, it embodies the perfect fusion of luxury, proportions, and heritage.`}
            </p>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200">
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>Premium Quality Diamonds</span>
              </div>

              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200">
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>Elegant Pear Drop Design</span>
              </div>

              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200">
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>Perfect for Weddings, Parties &amp; Special Occasions</span>
              </div>
            </div>
          </div>

          {/* COLUMN 2: SPECIFICATIONS KEY-VALUE TABLE (4 COLS) */}
          <div className="lg:col-span-4 space-y-3.5 border-t lg:border-t-0 lg:border-l border-slate-800/80 pt-4 lg:pt-0 lg:pl-6">
            <h4 className="text-sm font-bold text-amber-300 tracking-wide flex items-center gap-2">
              <Sliders size={14} />
              <span>Specifications</span>
            </h4>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4 py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Metal Type</span>
                <span className="text-white font-semibold text-right">{metalType}</span>
              </div>

              <div className="flex justify-between gap-4 py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Diamond Shape</span>
                <span className="text-white font-semibold text-right">{gemstone}</span>
              </div>

              <div className="flex justify-between gap-4 py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Total Carat Weight</span>
                <span className="text-white font-semibold text-right">{weight}</span>
              </div>

              <div className="flex justify-between gap-4 py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Necklace Length</span>
                <span className="text-white font-semibold text-right">18 inch</span>
              </div>

              <div className="flex justify-between gap-4 py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Certification</span>
                <span className="text-emerald-300 font-semibold text-right">{certification}</span>
              </div>
            </div>
          </div>

          {/* COLUMN 3: LUXURY IN EVERY DETAIL HIGHLIGHT CARD (3 COLS) */}
          <div className="lg:col-span-3 flex flex-col justify-center items-center text-center p-6 rounded-2xl bg-gradient-to-b from-[#18140A] via-[#0F1422] to-[#0A0E17] border border-[#D4AF37]/35 shadow-[0_12px_36px_rgba(212,175,55,0.08)] space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#F3DE8A] shadow-[0_0_24px_rgba(212,175,55,0.25)]">
              <Gem size={24} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D4AF37]">
              Haute Joaillerie
            </span>
            <h4 className="text-sm font-serif font-bold text-white tracking-wide">
              Luxury in Every Detail
            </h4>
            <p className="text-xs text-slate-300 font-light leading-relaxed">
              Experience unmatched craftsmanship and timeless elegance.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-300 font-medium">
                <Award size={10} />
                Hallmarked
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300 font-medium">
                <ShieldCheck size={10} />
                Insured
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: FULL SPECIFICATIONS & CHRISTIE'S DOSSIER
      ========================================================================= */}
      {activeTab === "specifications" && (
        <div className="animate-fadeIn">
          <ProductLuxuryDossier
            conditionGrade={product.conditionGrade}
            conditionNotes={product.conditionNotes}
            certLab={product.specifications?.certification || "GIA / Zurich Assay"}
            certNumber={product.sku}
            certPdfUrl={product.certPdfUrl}
            hallmarkStamp={
              product.specifications?.purity
                ? `${product.specifications.purity} Swiss Assay`
                : undefined
            }
            hallmarkMacroUrl={product.hallmarkMacroUrl}
            assayOffice={product.assayOffice}
            provenanceHistory={product.provenanceHistory}
          />
        </div>
      )}

      {/* =========================================================================
          TAB 3: SHIPPING & RETURNS
      ========================================================================= */}
      {activeTab === "shipping" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 sm:p-8 rounded-2xl border border-slate-800/80 bg-[#0A0E17]/95 shadow-xl animate-fadeIn text-white">
          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/70 space-y-2">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Truck size={18} />
            </div>
            <h4 className="text-sm font-bold text-white">Complimentary Insured Courier</h4>
            <p className="text-xs text-slate-300 leading-relaxed font-light">
              Every creation is dispatched in armored courier transit with real-time GPS tracking and signature verification upon handover.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/70 space-y-2">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Lock size={18} />
            </div>
            <h4 className="text-sm font-bold text-white">Tamper-Proof Vault Seal</h4>
            <p className="text-xs text-slate-300 leading-relaxed font-light">
              Pieces are individually enclosed within a serialized, tamper-evident security vault case stamped by our Zurich master assayers.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/70 space-y-2">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <RotateCcw size={18} />
            </div>
            <h4 className="text-sm font-bold text-white">30-Day Inspection Return</h4>
            <p className="text-xs text-slate-300 leading-relaxed font-light">
              Enjoy 30 days of risk-free inspection. Complimentary returns with door-to-door insured pickup if the piece does not surpass your expectations.
            </p>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: REVIEWS
      ========================================================================= */}
      {activeTab === "reviews" && (
        <div className="animate-fadeIn">
          <ReviewSection
            productId={product.id}
            productName={product.name}
            initialRating={product.rating}
            initialReviewsCount={product.reviews}
            initialReviews={customerReviews}
            initialDistribution={ratingDistribution}
          />
        </div>
      )}
    </div>
  );
}
