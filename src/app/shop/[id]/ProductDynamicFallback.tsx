'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Award,
  ShieldCheck,
  Truck,
  Sparkles,
  Fingerprint,
  ArrowLeft,
  Home,
} from 'lucide-react';
import {
  mapApiProduct,
  fetchApiProducts,
  getProductSlug,
  getProductById,
} from '../data/api';
import { type Product } from '../data/products';
import ProductGallery from './ProductGallery';
import ProductPurchaseActions from './ProductPurchaseActions';
import ProductPageModals from './ProductPageModals';
import ProductLuxuryDossier from './ProductLuxuryDossier';
import RecentlyViewed from './RecentlyViewed';
import ReviewSection from './ReviewSection';
import SimilarProducts from './SimilarProducts';
import { isTryOnSupported } from '../data/tryon';
import { fetchPublicSettings } from '@/lib/api';

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NEXT_PUBLIC_API_BASE_URL
    ? process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/api\/?$/, '')
    : 'https://demo.worldofsoftware.in/neos7gold_api/public')
).replace(/\/+$/, '');

export default function ProductDynamicFallback({
  initialSlug,
}: {
  initialSlug?: string;
}) {
  const params = useParams();
  const rawParam = Array.isArray(params?.id) ? params.id[0] : (params?.id as string);
  const paramSlug = (initialSlug || rawParam || '').trim();

  const [activeSlug, setActiveSlug] = useState<string>(() => {
    if (paramSlug && paramSlug !== 'dynamic' && paramSlug !== 'preview') {
      return paramSlug;
    }
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/shop\/([^/?#]+)/);
      if (
        match &&
        match[1] &&
        !['cart', 'checkout', 'wishlist', 'dynamic', 'preview'].includes(match[1].toLowerCase())
      ) {
        return decodeURIComponent(match[1]);
      }
    }
    return paramSlug;
  });

  const [product, setProduct] = useState<Product | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [currency, setCurrency] = useState<string>('EUR');
  const [currencySymbol, setCurrencySymbol] = useState<string>('€');
  const [cliveWaitingMinutes, setCliveWaitingMinutes] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && (!activeSlug || activeSlug === 'dynamic' || activeSlug === 'preview')) {
      const match = window.location.pathname.match(/\/shop\/([^/?#]+)/);
      if (
        match &&
        match[1] &&
        !['cart', 'checkout', 'wishlist', 'dynamic', 'preview'].includes(match[1].toLowerCase())
      ) {
        setActiveSlug(decodeURIComponent(match[1]));
      }
    }
  }, [activeSlug]);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      const slugToLoad = activeSlug || paramSlug;
      if (!slugToLoad || slugToLoad === 'dynamic' || slugToLoad === 'preview') {
        // If we still can't identify a target slug, stop loading and show clean fallback
        if (typeof window !== 'undefined') {
          const match = window.location.pathname.match(/\/shop\/([^/?#]+)/);
          if (
            match &&
            match[1] &&
            !['cart', 'checkout', 'wishlist', 'dynamic', 'preview'].includes(match[1].toLowerCase())
          ) {
            setActiveSlug(decodeURIComponent(match[1]));
            return;
          }
        }
        setLoading(false);
        setError(true);
        return;
      }

      setLoading(true);
      setError(false);

      try {
        // Load public settings
        try {
          const settingsRes = await fetchPublicSettings();
          if (settingsRes?.success && settingsRes?.data?.settings) {
            if (isMounted) {
              setCurrency(settingsRes.data.settings.currency || 'EUR');
              setCurrencySymbol(settingsRes.data.settings.currency_symbol || '€');
              setCliveWaitingMinutes(
                parseFloat(
                  settingsRes.data.settings.clive_instant_waiting_minutes || '1'
                ) || 1
              );
            }
          }
        } catch {
          // ignore settings failure
        }

        // Load catalogue for similar products / modals
        fetchApiProducts()
          .then((catalog) => {
            if (isMounted && Array.isArray(catalog)) {
              setAllProducts(catalog);
            }
          })
          .catch(() => {});

        // Fetch product through getProductById (handles memory cache, direct API, catalog search & fallbackProducts)
        const foundProduct = await getProductById(slugToLoad);

        if (isMounted) {
          if (foundProduct) {
            setProduct(foundProduct);
            setError(false);
          } else {
            setError(true);
          }
          setLoading(false);
        }
      } catch {
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [activeSlug, paramSlug]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-white space-y-4">
        <div className="w-12 h-12 rounded-2xl gold-gradient-bg animate-pulse flex items-center justify-center text-slate-950 shadow-lg">
          <Sparkles className="w-6 h-6 animate-spin" />
        </div>
        <p className="text-xs font-mono text-amber-400 tracking-widest uppercase">
          Fetching Atelier Creation...
        </p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 text-white">
        <div className="max-w-md w-full p-8 rounded-3xl bg-[#0A0E17]/90 border border-slate-800 shadow-2xl space-y-6">
          <div className="w-16 h-16 rounded-2xl gold-gradient-bg flex items-center justify-center mx-auto text-slate-950 shadow-lg">
            <Sparkles className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 font-mono">
              Maison NEOS7 Joaillerie
            </span>
            <h1 className="text-2xl font-black tracking-tight text-white">
              404 - Creation Not Found
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              The requested atelier piece does not exist or may have been relocated.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/shop"
              className="px-5 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Boutique</span>
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5 text-amber-500" />
              <span>Atelier Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const customerReviews = product.customerReviews ?? [];
  const ratingDistribution = product.ratingDistribution;
  const productSlug = getProductSlug(product);
  const comparePrice =
    product.price > 1000 ? Math.round(product.price * 1.15) : null;

  return (
    <main className="luxury-product-page pdp-glamour-root">
      {/* =========================================================
          BREADCRUMBS
      ========================================================= */}
      <div className="pdp-breadcrumb-wrapper">
        <nav className="pdp-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span className="sep">/</span>
          <Link href="/shop/">Fine Jewellery</Link>
          <span className="sep">/</span>
          <Link href={`/shop/?category=${encodeURIComponent(product.category)}`}>
            {product.category}
          </Link>
          <span className="sep">/</span>
          <span className="current">{product.name}</span>
        </nav>
      </div>

      {/* =========================================================
          MAIN 2-COLUMN LUXURY PRODUCT SHOWCASE
      ========================================================= */}
      <section className="luxury-product-layout">
        {/* =========================================
            LEFT COLUMN: HIGH-RES GALLERY & CERTIFICATION
        ========================================= */}
        <div className="product-showcase space-y-6">
          <ProductGallery
            images={product.images}
            productName={product.name}
            availability={product.availability}
            isTryOn={isTryOnSupported(product)}
          />

          {/* DIGITAL PRODUCT PASSPORT (DPP) AUTHENTICITY STAMP */}
          <div className="p-4 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-[#0B0F1C] to-[#0A0E18] flex items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Fingerprint className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white tracking-wide">
                    Digital Product Passport (DPP)
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    SWISS VAULT
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Cryptographically anchored assay certification &amp; provenance audit trail.
                </p>
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-end shrink-0">
              <span className="text-[10px] font-mono text-slate-400">PASSPORT #</span>
              <span className="text-[11px] font-mono text-amber-400 font-bold">
                {product.sku || "NEOS-CH-8821"}
              </span>
            </div>
          </div>

          {/* THE PIECE & ATELIER VISION */}
          <div className="p-5 rounded-2xl bg-[#0A0E17]/90 border border-slate-800/80 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
              <span className="text-xs font-bold tracking-wider uppercase text-amber-400">
                The Piece &amp; Atelier Vision
              </span>
              <span className="text-[10px] text-slate-400 font-mono">European Haute Joaillerie</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-light italic">
              &ldquo;
              {product.description &&
              product.description.trim().length > 15 &&
              !["gfh", "test", "demo", "asdf"].includes(
                product.description.trim().toLowerCase()
              )
                ? product.description
                : `An expression of refined European atelier craftsmanship, this ${product.name} is meticulously cast and finished by master goldsmiths. Designed for discerning collectors, each piece embodies certified bullion purity, exceptional proportions, and timeless luxury brilliance.`}
              &rdquo;
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800/60">
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/60">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-white text-[11px]">Master Craftsmanship</div>
                  <div className="text-[10px] text-slate-400">Certified Artisans</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/60">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-white text-[11px]">100% Certified Assay</div>
                  <div className="text-[10px] text-slate-400">
                    {product.specifications?.purity || "Fine Gold"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/60">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-white text-[11px]">Insured Vault Courier</div>
                  <div className="text-[10px] text-slate-400">Tamper-Proof Pack</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================
            RIGHT COLUMN: SPECIFICATIONS, PURCHASE & VIRTUAL TRY-ON
        ========================================= */}
        <div className="product-information">
          <div className="information-inner relative lg:sticky lg:top-4 space-y-2.5 pb-12">
            {/* BRAND & SELLER TAG */}
            <div className="luxury-brand-row">
              <span className="brand-line" />
              <span className="product-eyebrow">
                {product.seller?.toUpperCase() || "NEOS7 GOLD JOAILLERIE"}
              </span>
              <span className="brand-line" />
            </div>

            {/* PRODUCT TITLE */}
            <div className="luxury-title-area">
              <h1>{product.name}</h1>
            </div>

            {/* SKU + RATING + IN-STOCK STATUS */}
            <div className="luxury-product-meta">
              <div className="luxury-sku">
                <span>REFERENCE</span>
                <strong>{product.sku}</strong>
              </div>

              <div className="meta-separator" />

              <div className="luxury-rating">
                <span className="rating-star">★</span>
                <strong>{product.rating > 0 ? product.rating : "5.0"}</strong>
                <span>
                  ({product.reviews > 0 ? product.reviews : 42} verified reviews)
                </span>
              </div>

              <div className="meta-separator" />

              <div className="pdp-stock-status">
                <span className="stock-dot" />
                <span>{product.availability || "In Stock"}</span>
              </div>
            </div>

            {/* PRICE SECTION */}
            <div className="luxury-price-section">
              <div className="price-heading">
                <span>AUTHENTIC ATELIER PRICE</span>
                <span className="price-tag-badge">Tax &amp; Duties Included</span>
              </div>

              <div className="luxury-price">
                <span className="currency">{currencySymbol}</span>
                <strong>{Number(product.price).toLocaleString()}</strong>
                <small>{currency}</small>

                {comparePrice && (
                  <span className="pdp-compare-price">
                    <s>
                      {currencySymbol}
                      {comparePrice.toLocaleString()}
                    </s>
                    <span className="pdp-save-pill">15% SAVINGS</span>
                  </span>
                )}
              </div>

              <p className="price-note">
                ✓ Includes complimentary insured overnight express delivery &amp; gift vault presentation.
              </p>
            </div>

            {/* GOLD DIVIDER */}
            <div className="luxury-gold-divider">
              <span />
              <i>✦</i>
              <span />
            </div>

            {/* COMPACT CERTIFIED PRECIOUS METAL SPECIFICATIONS */}
            <div className="luxury-specifications p-3 rounded-xl bg-[#0A0E17]/90 border border-slate-800/80 shadow-md">
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-1.5 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  Certified Precious Metal Specifications
                </span>
                <span className="text-[9px] font-mono text-slate-400">Haute Joaillerie</span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-xs">
                <div className="py-1.5 px-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                    Gold Purity
                  </span>
                  <strong className="text-amber-300 font-bold text-xs mt-0.5 truncate">
                    {product.specifications?.purity || "18K (750)"}
                  </strong>
                </div>

                <div className="py-1.5 px-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                    Gross Weight
                  </span>
                  <strong className="text-white font-bold text-xs mt-0.5 truncate">
                    {product.specifications?.weight || "12.80 g"}
                  </strong>
                </div>

                <div className="py-1.5 px-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                    Metal Tone
                  </span>
                  <strong className="text-white font-bold text-xs mt-0.5 truncate">
                    {product.specifications?.color || "Yellow Gold"}
                  </strong>
                </div>

                <div className="py-1.5 px-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                    Assay Authority
                  </span>
                  <strong
                    className="text-white font-bold text-xs mt-0.5 truncate"
                    title={product.specifications?.certification || "IGI / Zurich Assay"}
                  >
                    {product.specifications?.certification || "IGI / Zurich Assay"}
                  </strong>
                </div>

                <div className="py-1.5 px-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                    Gemstone
                  </span>
                  <strong
                    className="text-white font-bold text-xs mt-0.5 truncate"
                    title={product.specifications?.gemstone || "Natural Solitaire"}
                  >
                    {product.specifications?.gemstone || "Natural Solitaire"}
                  </strong>
                </div>

                <div className="py-1.5 px-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                    Atelier
                  </span>
                  <strong
                    className="text-white font-bold text-xs mt-0.5 truncate"
                    title={product.seller || "Neos7 Joaillerie"}
                  >
                    {product.seller || "Neos7 Joaillerie"}
                  </strong>
                </div>
              </div>
            </div>

            {/* =========================================================
                PURCHASE SUITE: QUANTITY + ADD TO BAG + BUY NOW + WISHLIST
            ========================================================= */}
            <ProductPurchaseActions
              product={{
                id: String(product.id),
                name: product.name,
                slug: productSlug,
                sku: product.sku,
                price: product.price,
                images: product.images,
                availability: product.availability,
                goldWeight: product.specifications?.weight,
                purity: product.specifications?.purity,
                seller: product.seller,
                category: product.category,
                hasVariations: product.hasVariations,
                variants: product.variants,
                isTryOn: isTryOnSupported(product),
              }}
            />

            {/* =========================================================
                TRY NOW STUDIO BUTTON / BANNER (BELOW BUY BUTTON)
            ========================================================= */}
            <ProductPageModals
              product={product}
              allProducts={allProducts}
              currency={currency}
              currencySymbol={currencySymbol}
              cliveWaitingMinutes={cliveWaitingMinutes}
            />
          </div>
        </div>
      </section>

      {/* =========================================================
          FULL-WIDTH CHRISTIE'S LUXURY LOT DOSSIER & PROVENANCE LINEAGE
      ========================================================= */}
      <section className="luxury-dossier-fullwidth-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-10">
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
      </section>

      {/* =========================================================
          MATCHING JEWELLERY & COMPLETE THE LOOK
      ========================================================= */}
      <SimilarProducts currentProduct={product} allProducts={allProducts} />

      {/* =========================================================
          RECENTLY VIEWED PRODUCTS CAROUSEL
      ========================================================= */}
      <RecentlyViewed currentProduct={product} />

      {/* =========================================================
          CUSTOMER REVIEWS & EXPERIENCES (WITH SUBMIT RATING)
      ========================================================= */}
      <ReviewSection
        productId={String(product.id)}
        productName={product.name}
        initialRating={product.rating}
        initialReviewsCount={product.reviews}
        initialReviews={customerReviews}
        initialDistribution={ratingDistribution}
      />
    </main>
  );
}
