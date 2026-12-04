import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import ProductGallery from "./ProductGallery";
import ProductPurchaseActions from "./ProductPurchaseActions";
import ProductPageModals from "./ProductPageModals";
import ProductDetailTabs from "./ProductDetailTabs";
import RecentlyViewed from "./RecentlyViewed";
import SimilarProducts from "./SimilarProducts";
import ProductDynamicFallback from "./ProductDynamicFallback";
import { fetchApiProducts, getProductById, getProductSlug } from "../data/api";
import { products as fallbackProducts, slugify, type Product } from "../data/products";
import { isTryOnSupported } from "../data/tryon";
import { fetchPublicSettings } from "@/lib/api";
import type { Metadata } from "next";

export async function generateStaticParams() {
  const set = new Set<string>();

  // 1. Add all fallback catalogue products by id, slug, apiSlug, name slug
  fallbackProducts.forEach((p) => {
    if (p.id) set.add(String(p.id));
    if (p.slug) set.add(String(p.slug));
    if (p.apiSlug) set.add(String(p.apiSlug));
    if (p.name) set.add(slugify(p.name));
  });

  // 2. Add all API products by id, slug, apiSlug, name slug if available
  try {
    const catalogue = await fetchApiProducts();
    if (Array.isArray(catalogue)) {
      catalogue.forEach((p) => {
        if (p.id) set.add(String(p.id));
        if (p.slug) set.add(String(p.slug));
        if (p.apiSlug) set.add(String(p.apiSlug));
        if (p.name) set.add(slugify(p.name));
      });
    }
  } catch {
    // ignore api fetch error at build time
  }

  // 3. Add explicit IDs and dynamic shell fallback
  set.add("cascade-royal-pear-drop-emerald-earrings");
  set.add("aura-ceylon-sapphire-diamond-pendant");
  set.add("21");
  set.add("23");
  set.add("dynamic");
  set.add("preview");
  for (let i = 1; i <= 60; i++) {
    set.add(String(i));
  }

  return Array.from(set).map((id) => ({ id }));
}

type ProductPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  try {
    const { id } = await params;
    const slug = decodeURIComponent(id);
    if (slug === "dynamic" || slug === "preview") {
      return {
        title: "Fine Jewellery Piece | NEOS7 Gold",
      };
    }
    const product = await getProductById(slug);
    if (!product) {
      return {
        title: "Fine Jewellery Piece | NEOS7 Gold",
      };
    }

    return {
      title: `${product.name} | NEOS7 Fine Jewellery & Solitaires`,
      description:
        product.description ||
        `Explore ${product.name} in high-purity gold and certified diamonds handcrafted by master goldsmiths.`,
      openGraph: {
        title: `${product.name} | NEOS7 Gold`,
        description: product.description,
        images: product.images?.[0] ? [{ url: product.images[0] }] : [],
      },
    };
  } catch {
    return {
      title: "Fine Jewellery Piece | NEOS7 Gold",
    };
  }
}

export default async function ProductDetailPage({
  params,
}: ProductPageProps) {
  const { id } = await params;
  const slug = decodeURIComponent(id);

  if (slug === "dynamic" || slug === "preview") {
    return <ProductDynamicFallback initialSlug={slug} />;
  }

  let product: Product | null = null;
  try {
    product = await getProductById(slug);
  } catch {
    product = null;
  }

  if (!product) {
    return <ProductDynamicFallback initialSlug={slug} />;
  }

  const allProducts = await fetchApiProducts();
  const customerReviews = product.customerReviews ?? [];
  const ratingDistribution = product.ratingDistribution;
  const productSlug = getProductSlug(product);

  let currency = "EUR";
  let currencySymbol = "€";
  let cliveWaitingMinutes = 1;

  try {
    const settingsRes = await fetchPublicSettings();
    if (settingsRes?.success && settingsRes?.data?.settings) {
      currency = settingsRes.data.settings.currency || "EUR";
      currencySymbol = settingsRes.data.settings.currency_symbol || "€";
      cliveWaitingMinutes = parseFloat(settingsRes.data.settings.clive_instant_waiting_minutes || '1') || 1;
    }
  } catch (e) {
    // default fallbacks
  }

  const comparePrice =
    product.price > 1000 ? Math.round(product.price * 1.3) : Math.round(product.price * 1.25);

  const supportsTryOn = Boolean(product.isTryOn ?? isTryOnSupported(product));
  const supportsCLive = Boolean(product.cLiveEnabled ?? true);

  return (
    <main className="luxury-product-page pdp-glamour-root pb-16">
      {/* =========================================================
          BREADCRUMBS
      ========================================================= */}
      <div className="pdp-breadcrumb-wrapper pt-3 pb-2">
        <nav className="pdp-breadcrumbs flex items-center gap-1.5 text-xs text-slate-400 font-medium" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-amber-300 transition">Home</Link>
          <ChevronRight size={13} className="text-slate-600" />
          <Link href="/shop/" className="hover:text-amber-300 transition">Jewellery</Link>
          <ChevronRight size={13} className="text-slate-600" />
          <Link href={`/shop/?category=${encodeURIComponent(product.category)}`} className="hover:text-amber-300 transition">
            {product.category}
          </Link>
          <ChevronRight size={13} className="text-slate-600" />
          <span className="text-white font-semibold truncate max-w-[260px] sm:max-w-none">{product.name}</span>
        </nav>
      </div>

      {/* =========================================================
          MAIN 2-COLUMN LUXURY PRODUCT SHOWCASE
      ========================================================= */}
      <section className="luxury-product-layout">
        {/* LEFT COLUMN: HIGH-RES GALLERY, VALUE PROPS & CONDITIONAL EXPERIENTIAL CARDS */}
        <div className="product-showcase">
          <ProductGallery
            productId={product.id}
            slug={productSlug}
            sku={product.sku}
            price={product.price}
            images={product.images}
            productName={product.name}
            availability={product.availability}
            isTryOn={supportsTryOn}
            cLiveEnabled={supportsCLive}
          />
        </div>

        {/* RIGHT COLUMN: UNIFIED LUXURY PURCHASE DOSSIER */}
        <div className="product-information">
          <div className="information-inner relative lg:sticky lg:top-4 pb-8">
            <ProductPurchaseActions
              product={{
                id: product.id,
                name: product.name,
                slug: productSlug,
                sku: product.sku,
                price: product.price,
                comparePrice,
                rating: product.rating,
                reviews: product.reviews,
                soldCount: "1.2k+",
                tagline: "An epitome of luxury, designed for timeless beauty.",
                images: product.images,
                availability: product.availability,
                goldWeight: product.specifications?.weight,
                purity: product.specifications?.purity,
                seller: product.seller,
                sellerId: product.sellerId,
                sellerSlug: product.sellerSlug,
                sellerInfo: product.sellerInfo,
                category: product.category,
                hasVariations: Boolean(product.hasVariations),
                variants: product.variants,
                isTryOn: supportsTryOn,
                currency,
                currencySymbol,
              }}
            />

            {/* Hidden portal modals triggered by events */}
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
          MIDDLE TABBED SECTION: [Description] [Specifications] [Shipping & Returns] [Reviews]
      ========================================================= */}
      <section className="luxury-dossier-fullwidth-section">
        <ProductDetailTabs
          product={product}
          customerReviews={customerReviews}
          ratingDistribution={ratingDistribution}
          currency={currency}
          currencySymbol={currencySymbol}
        />
      </section>

      {/* =========================================================
          YOU MAY ALSO LIKE (CAROUSEL WITH LEFT/RIGHT ARROWS)
      ========================================================= */}
      <SimilarProducts
        currentProduct={product}
        allProducts={allProducts}
      />

      {/* =========================================================
          RECENTLY VIEWED PRODUCTS (6-GRID RESPONSIVE)
      ========================================================= */}
      <RecentlyViewed currentProduct={product} />
    </main>
  );
}
