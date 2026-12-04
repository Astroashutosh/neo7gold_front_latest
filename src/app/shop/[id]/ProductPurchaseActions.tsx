"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  Zap,
  Heart,
  Check,
  X,
  ShieldCheck,
  Headphones,
  MessageCircle,
  Sparkles,
  ArrowRight,
  Share2,
  Copy,
  Link2,
  Percent,
  Ticket,
} from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAiAssistant } from "../../context/AiAssistantContext";
import { useSettings } from "@/context/SettingsContext";
import { API_BASE_URL, getProductSlug } from "../data/api";

type VariantItem = {
  id?: string | number;
  sku: string;
  price: number;
  compare_at_price?: number;
  weight_grams?: number;
  stock_quantity?: number;
  attributes_json?: {
    metal_tone?: string;
    purity?: string;
    ring_size?: string;
    chain_length?: string;
    [key: string]: any;
  };
  image_url?: string;
};

type ProductPurchaseActionsProps = {
  product: {
    id: string;
    name: string;
    slug?: string;
    sku: string;
    price: number;
    comparePrice?: number | null;
    rating?: number;
    reviews?: number;
    soldCount?: string;
    tagline?: string;
    images: string[];
    availability?: string;
    goldWeight?: string;
    purity?: string;
    seller?: string;
    sellerId?: string | number;
    sellerSlug?: string;
    sellerInfo?: any;
    category?: string;
    hasVariations?: boolean;
    variants?: VariantItem[];
    isTryOn?: boolean;
    currency?: string;
    currencySymbol?: string;
  };
};

export default function ProductPurchaseActions({
  product,
}: ProductPurchaseActionsProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { openWithPrompt } = useAiAssistant();
  const { formatPrice, settings } = useSettings();

  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [offers, setOffers] = useState<any[]>([]);
  const [collectedCode, setCollectedCode] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setShareUrl(window.location.href);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const qs = product.sellerId
      ? `?seller_id=${encodeURIComponent(String(product.sellerId))}`
      : "";
    fetch(`${API_BASE_URL}/promotions/active${qs}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setOffers(json.data);
        }
      })
      .catch(() => { });
    return () => controller.abort();
  }, [product.sellerId]);

  const handleCollectOffer = (code: string) => {
    if (!code) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => { });
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("neos7_collected_coupon", code);
      } catch { }
    }
    setCollectedCode(code);
    setTimeout(() => setCollectedCode(null), 2500);
  };

  const variants = product.variants || [];
  const hasVariants = Boolean(product.hasVariations && variants.length > 0);

  // Available tones parsed strictly from API variants
  const availableTones = useMemo(() => {
    if (!hasVariants) return [];
    const set = new Set<string>();
    variants.forEach((v) => {
      const tone = v.attributes_json?.metal_tone || (v as any).title;
      if (tone) set.add(tone);
    });
    return Array.from(set);
  }, [hasVariants, variants]);

  // Available sizes parsed strictly from API variants
  const availableSizes = useMemo(() => {
    if (!hasVariants) return [];
    const set = new Set<string>();
    variants.forEach((v) => {
      const size =
        v.attributes_json?.ring_size ||
        v.attributes_json?.chain_length ||
        v.attributes_json?.wrist_size ||
        v.attributes_json?.size;
      if (size) set.add(String(size));
    });
    return Array.from(set);
  }, [hasVariants, variants]);

  // Selected tone & size
  const [selectedTone, setSelectedTone] = useState<string>(() => availableTones[0] || "");
  const [selectedSize, setSelectedSize] = useState<string>(() => availableSizes[0] || "");

  // Match backend variant
  const activeVariant = useMemo(() => {
    if (!hasVariants) return null;
    return (
      variants.find((v) => {
        const tone = v.attributes_json?.metal_tone || (v as any).title;
        const size =
          v.attributes_json?.ring_size ||
          v.attributes_json?.chain_length ||
          v.attributes_json?.wrist_size ||
          v.attributes_json?.size;
        const toneMatch = !selectedTone || tone === selectedTone;
        const sizeMatch = !selectedSize || String(size) === selectedSize;
        return toneMatch && sizeMatch;
      }) || variants[0]
    );
  }, [hasVariants, variants, selectedTone, selectedSize]);

  // Price calculation
  const currentPrice = activeVariant ? Number(activeVariant.price) : product.price;

  const comparePrice = useMemo(() => {
    if (activeVariant?.compare_at_price) return Number(activeVariant.compare_at_price);
    if (product.comparePrice) return product.comparePrice;
    return Math.round(currentPrice * 1.3);
  }, [activeVariant, product.comparePrice, currentPrice]);

  const discountPercentage = useMemo(() => {
    if (comparePrice && comparePrice > currentPrice) {
      return Math.round(((comparePrice - currentPrice) / comparePrice) * 100);
    }
    return 23;
  }, [comparePrice, currentPrice]);

  const currentSku = activeVariant ? activeVariant.sku : product.sku;
  const currentWeight = activeVariant?.weight_grams
    ? `${activeVariant.weight_grams} g`
    : product.goldWeight;

  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const slug = getProductSlug(product);
  const inWishlist = isInWishlist(slug || product.id);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleAddToCart = () => {
    addToCart(
      {
        id: product.id,
        name: `${product.name}${selectedTone ? ` (${selectedTone}${selectedSize ? `, ${selectedSize}` : ""})` : ""}`,
        slug,
        sku: currentSku,
        price: currentPrice,
        image: activeVariant?.image_url || product.images[0] || "",
        quantity,
        goldWeight: currentWeight,
        purity: activeVariant?.attributes_json?.purity || product.purity,
        seller: product.seller,
        category: product.category,
      },
      quantity
    );

    setAdded(true);
    showToast(`Added ${quantity} × "${product.name}" to Bag`);
    setTimeout(() => setAdded(false), 2500);
  };

  const handleBuyNow = () => {
    addToCart(
      {
        id: product.id,
        name: `${product.name}${selectedTone ? ` (${selectedTone}${selectedSize ? `, ${selectedSize}` : ""})` : ""}`,
        slug,
        sku: currentSku,
        price: currentPrice,
        image: activeVariant?.image_url || product.images[0] || "",
        quantity,
        goldWeight: currentWeight,
        purity: activeVariant?.attributes_json?.purity || product.purity,
        seller: product.seller,
        category: product.category,
      },
      quantity
    );

    router.push("/shop/checkout/");
  };

  const handleToggleWishlist = () => {
    toggleWishlist({
      id: product.id,
      name: product.name,
      slug,
      sku: currentSku,
      price: currentPrice,
      image: activeVariant?.image_url || product.images[0] || "",
      goldWeight: currentWeight,
      purity: product.purity,
      seller: product.seller,
      category: product.category,
      availability: product.availability,
    });

    if (inWishlist) {
      showToast("Removed from your Wishlist");
    } else {
      showToast("Saved to your Wishlist Collection");
    }
  };

  const handleChatWithSeller = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("neos:open-live-consultation"));
    }
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl || window.location.href);
      setCopied(true);
      showToast("Product link copied to clipboard");
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Social share URLs
  const shareText = `Discover this exquisite ${product.name} on NEOS7 Fine Jewellery`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`;
  const telegramUrl = `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const twitterUrl = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`;

  const sellerName = product.seller || "Neos7 Gold Joaillerie";
  const storeSlug =
    product.sellerSlug ||
    (product.sellerId ? String(product.sellerId) : "") ||
    "pforzheim-fine-goldsmiths";

  return (
    <div className="space-y-3.5">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="pdp-toast-feedback">
          <div className="pdp-toast-sparkle">✦</div>
          <span>{toastMessage}</span>
          <Link href="/shop/cart/" className="pdp-toast-link">
            View Bag →
          </Link>
          <button
            type="button"
            className="pdp-toast-close"
            onClick={() => setToastMessage(null)}
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* =========================================================================
          1. STORE LINK ABOVE TITLE (AMAZON STYLE EXACT LIKE REFERENCE IMAGE)
      ========================================================================= */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/store/${encodeURIComponent(storeSlug)}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-sky-400 hover:text-sky-300 hover:underline transition flex items-center gap-1 group"
        >
          <span>Visit the {sellerName} Store</span>
          <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
        </Link>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#3B2C13] text-[#F3DE8A] border border-[#8C6D2B]">
          <Sparkles size={11} className="text-[#F3DE8A]" />
          <span>PREMIUM QUALITY</span>
        </span>
      </div>

      {/* =========================================================================
          2. PRODUCT TITLE (REFINED SERIF)
      ========================================================================= */}
      {/* <h1 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight leading-snug"> */}
      <h1 className="text-base sm:text-lg font-serif font-bold text-white tracking-tight leading-snug">
        {product.name}
      </h1>

      {/* =========================================================================
          3. RATINGS & SALES PROOF ROW
      ========================================================================= */}
      <div className="flex items-center gap-2 text-xs text-slate-300">
        <div className="flex items-center gap-0.5 text-amber-400">
          {"★".repeat(5)}
          <strong className="text-white font-bold ml-1">
            {product.rating && product.rating > 0 ? product.rating.toFixed(1) : "4.9"}
          </strong>
        </div>
        <span className="text-slate-400">
          ({product.reviews && product.reviews > 0 ? product.reviews : 883} Reviews)
        </span>
        <span className="text-slate-600">|</span>
        <span className="text-slate-300 font-medium">
          {product.soldCount || "1.2k+"} Sold
        </span>
      </div>

      {/* =========================================================================
          4. PRICE ROW WITH COMPARE & DISCOUNT PILL
      ========================================================================= */}
      <div className="flex items-baseline gap-2.5 pt-0.5">
        <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {formatPrice(currentPrice)}
        </span>
        {comparePrice && (
          <span className="text-sm sm:text-base text-slate-500 line-through">
            {formatPrice(comparePrice)}
          </span>
        )}
        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-[#143B2A] text-[#4ADE80] border border-[#22C55E]/30">
          {discountPercentage}% OFF
        </span>
      </div>

      {/* =========================================================================
          5. TAGLINE
      ========================================================================= */}
      <p className="text-xs sm:text-sm text-slate-300 font-light italic leading-relaxed">
        {product.tagline || "An epitome of luxury, designed for timeless beauty."}
      </p>

      {/* =========================================================================
          6. SELECT VARIANT (SHOWN ONLY IF PRODUCT HAS VARIANTS IN DATABASE)
      ========================================================================= */}
      {hasVariants && availableTones.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-semibold text-slate-300 block">
            Select Variant:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {availableTones.map((tone) => {
              const isSelected = selectedTone === tone;
              const matchedVariant = variants.find(
                (v) => (v.attributes_json?.metal_tone || (v as any).title) === tone
              );
              const tonePrice = matchedVariant ? Number(matchedVariant.price) : currentPrice;

              return (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setSelectedTone(tone)}
                  className={`p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between ${isSelected
                    ? "border-amber-400 bg-[#0B0F19] ring-1 ring-amber-400/60 shadow-md"
                    : "border-slate-800 bg-[#0B0F19] hover:border-slate-700"
                    }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${isSelected
                        ? "border-amber-400 bg-amber-400"
                        : "border-slate-500 bg-transparent"
                        }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                    </span>
                    <span
                      className={`text-xs font-bold truncate ${isSelected ? "text-white" : "text-slate-300"
                        }`}
                    >
                      {tone}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono font-bold text-slate-300 pl-5">
                    {formatPrice(tonePrice)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          7. SELECT SIZE (SHOWN ONLY IF PRODUCT HAS SIZES IN VARIANTS)
      ========================================================================= */}
      {hasVariants && availableSizes.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-semibold text-slate-300 block">
            Select Size:
          </label>
          <div className="flex flex-wrap gap-2">
            {availableSizes.map((size) => {
              const isSelected = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] py-1.5 px-3.5 rounded-xl text-xs font-bold border transition-all duration-200 cursor-pointer ${isSelected
                    ? "border-amber-400 bg-[#0B0F19] text-white ring-1 ring-amber-400/50"
                    : "border-slate-800 bg-[#0B0F19] text-slate-400 hover:border-slate-700 hover:text-slate-200"
                    }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          8. PRIMARY ACTION BUTTONS (ADD TO CART + WISHLIST, FOLLOWED BY BUY NOW)
      ========================================================================= */}
      <div className="space-y-2 pt-1.5">
        <div className="flex items-stretch gap-2.5">
          <button
            type="button"
            onClick={handleAddToCart}
            className={`flex-1 py-3 px-6 rounded-xl font-bold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-md ${added
              ? "bg-emerald-500 text-slate-950"
              : "bg-[#D4AF37] hover:bg-[#F3DE8A] text-slate-950 hover:brightness-105 active:scale-[0.99]"
              }`}
          >
            {added ? (
              <>
                <Check size={17} />
                <span>Added to Cart</span>
              </>
            ) : (
              <>
                <ShoppingBag size={17} />
                <span>Add to Cart</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={inWishlist ? "Saved in Wishlist" : "Save to Wishlist"}
            title={inWishlist ? "Saved in Wishlist" : "Save to Wishlist"}
            className="w-12 rounded-xl border border-slate-800 bg-[#0A0E17] hover:border-amber-400 flex items-center justify-center transition-all duration-200 cursor-pointer shadow-md"
          >
            <Heart
              size={18}
              className={inWishlist ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-white"}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={handleBuyNow}
          className="w-full py-3 px-6 rounded-xl font-bold text-sm tracking-wide bg-black hover:bg-slate-900 text-white border border-slate-800 hover:border-amber-500/40 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-[0.99]"
        >
          <Zap size={15} className="text-amber-400 fill-amber-400" />
          <span>Buy Now</span>
        </button>

        {/* Contextual AI Shopping Concierge Triggers */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              openWithPrompt(
                `What matches "${product.name}"?`,
                Number(product.id) || null
              )
            }
            className="py-2 px-3 rounded-xl border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/15 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Sparkles size={13} />
            <span>What Matches This?</span>
          </button>
          <button
            type="button"
            onClick={() =>
              openWithPrompt(
                `Find something similar to "${product.name}" but cheaper`,
                Number(product.id) || null
              )
            }
            className="py-2 px-3 rounded-xl border border-slate-800 hover:border-amber-500/40 bg-[#0A0E17] text-slate-200 hover:text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Sparkles size={13} className="text-amber-400" />
            <span>Similar &amp; Cheaper</span>
          </button>
        </div>
        {/* Compact Icon-Only Social Share Row */}
        <div className="flex items-center justify-between pt-2.5 border-t border-slate-800/60">
          <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
            <Share2 size={14} className="text-amber-400" />
            <span>Share:</span>
          </span>
          <div className="flex items-center gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              title="Share on WhatsApp"
              className="w-10 h-10 rounded-full bg-[#25D366]/15 hover:bg-[#25D366]/30 border border-[#25D366]/40 text-[#25D366] flex items-center justify-center transition hover:scale-105"
            >
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
              </svg>
            </a>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Telegram"
              title="Share on Telegram"
              className="w-10 h-10 rounded-full bg-[#229ED9]/15 hover:bg-[#229ED9]/30 border border-[#229ED9]/40 text-[#229ED9] flex items-center justify-center transition hover:scale-105"
            >
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.52 2.77-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
              </svg>
            </a>
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Facebook"
              title="Share on Facebook"
              className="w-10 h-10 rounded-full bg-[#1877F2]/15 hover:bg-[#1877F2]/30 border border-[#1877F2]/40 text-[#1877F2] flex items-center justify-center transition hover:scale-105"
            >
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
              </svg>
            </a>
            <a
              href={twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on X"
              title="Share on X"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center transition hover:scale-105"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Copy Link"
              title={copied ? "Copied!" : "Copy Link"}
              className="w-10 h-10 rounded-full border border-slate-700 hover:border-amber-400 bg-slate-900/70 text-amber-400 flex items-center justify-center transition hover:scale-105 cursor-pointer"
            >
              {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
            </button>
          </div>
        </div>
      </div>

      {/* Limited Time Offers (Rendered Only When Active Promotions Exist) */}
      {offers.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <span className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
              <Percent size={11} />
            </span>
            <span>Limited Time Offers</span>
          </div>

          <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {offers.map((offer) => {
              const isCollected = collectedCode === offer.code;
              const summaryText =
                offer.description ||
                (offer.discount_type === "percentage"
                  ? `Save ${offer.discount_value}%${offer.min_order_amount ? ` on orders over ${formatPrice(offer.min_order_amount)}` : ""}`
                  : `Save ${formatPrice(offer.discount_value)}${offer.min_order_amount ? ` on orders over ${formatPrice(offer.min_order_amount)}` : ""}`);

              return (
                <div
                  key={offer.id}
                  className="min-w-[260px] flex-1 snap-start rounded-2xl border border-slate-800/90 bg-[#0A0E17]/95 p-3.5 space-y-2.5 shadow-md"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="relative w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <Ticket size={16} />
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black flex items-center justify-center">
                        %
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white truncate">
                        {offer.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                        {summaryText}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 px-3 py-2">
                    <span className="font-mono text-xs font-bold tracking-wider text-white">
                      {offer.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCollectOffer(offer.code)}
                      className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition cursor-pointer"
                    >
                      {isCollected ? "Collected ✓" : "Collect"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          9. ENHANCED SELLER / ATELIER BOX WITH DETAIL & PRODUCT SHARE LINKS (COMMENTED FOR NOW)
      ========================================================================= */}
      {/* <div className="p-4 rounded-2xl border border-slate-800/80 bg-[#0A0E17]/95 space-y-3.5 shadow-xl">
       
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1E2638] to-[#0A0E17] border border-amber-500/40 flex items-center justify-center text-amber-400 font-serif font-black text-[10px] shrink-0 shadow">
            LUXORA
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white">
                Sold by {sellerName}
              </span>
              <span className="w-3.5 h-3.5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[9px] font-bold">
                ✓
              </span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
              <span className="text-amber-400 font-bold">4.9 ★</span>
              <span>(12.5K+ Sales)</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 text-[10px]">99.4% Positive</span>
            </div>
          </div>
        </div>

        <Link
          href={`/store/${encodeURIComponent(storeSlug)}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition group"
        >
          <span>Visit Store</span>
          <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      
      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 pt-1.5 border-t border-slate-800/60">
        <div className="flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-amber-400 shrink-0" />
          <span>100% Authentic Products</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Headphones size={13} className="text-amber-400 shrink-0" />
          <span>24/7 Concierge Support</span>
        </div>
      </div>

     
      <button
        type="button"
        onClick={handleChatWithSeller}
        className="w-full py-2 px-4 rounded-xl border border-slate-800 hover:border-amber-500/40 bg-slate-900/60 hover:bg-slate-900 text-slate-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
      >
        <MessageCircle size={14} className="text-amber-400" />
        <span>Chat with Seller</span>
      </button>

    
      <div className="pt-2 border-t border-slate-800/60 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400 font-medium flex items-center gap-1.5">
            <Share2 size={12} className="text-amber-400" />
            <span>Share this piece:</span>
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={11} className="text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy size={11} />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
        
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on WhatsApp"
            className="flex-1 py-1.5 px-2 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/30 text-[#25D366] text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
            </svg>
            <span>WhatsApp</span>
          </a>

        
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on Telegram"
            className="flex-1 py-1.5 px-2 rounded-lg bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/30 text-[#229ED9] text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.52 2.77-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
            </svg>
            <span>Telegram</span>
          </a>

       
          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on Facebook"
            className="flex-1 py-1.5 px-2 rounded-lg bg-[#1877F2]/15 hover:bg-[#1877F2]/25 border border-[#1877F2]/30 text-[#1877F2] text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
              <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
            </svg>
            <span>Facebook</span>
          </a>

         
          <a
            href={twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on X"
            className="flex-1 py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span>X</span>
          </a>
        </div>
      </div>
    </div> */}
    </div >
  );
}
