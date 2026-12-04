"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useWishlist } from "../../context/WishlistContext";
import { getProductSlug } from "../data/api";

type StoredProduct = {
  id: string;
  name: string;
  slug?: string;
  price: number;
  image: string;
  category?: string;
  purity?: string;
};

type RecentlyViewedProps = {
  currentProduct: {
    id: string;
    name: string;
    slug?: string;
    price: number;
    images: string[];
    category?: string;
    specifications?: {
      purity?: string;
      weight?: string;
    };
  };
};

const STORAGE_KEY = "neos7_recently_viewed";

// Sample fallback items to ensure 6 beautiful cards display immediately if history is fresh
const SAMPLE_RECENT_ITEMS: StoredProduct[] = [
  {
    id: "sample-p1",
    name: "Classic Diamond Solitaire Ring",
    slug: "classic-diamond-solitaire-ring",
    price: 1299,
    image: "/sample-docs/ring.png",
  },
  {
    id: "sample-p2",
    name: "Royal Pear Drop Emerald Earrings",
    slug: "cascade-royal-pear-drop-emerald-earrings",
    price: 899,
    image: "/sample-docs/earrings.png",
  },
  {
    id: "sample-p3",
    name: "Aura Ceylon Sapphire Diamond Pendant",
    slug: "aura-ceylon-sapphire-diamond-pendant",
    price: 2799,
    image: "/tryon/models/01-listing-hero.webp",
  },
  {
    id: "sample-p4",
    name: "Haute Eternity Diamond Tennis Bracelet",
    slug: "haute-eternity-diamond-tennis-bracelet",
    price: 1499,
    image: "/tryon/products/bracelet-gold-charms.png",
  },
  {
    id: "sample-p5",
    name: "Pavé Diamond Heritage Halo Band",
    slug: "pave-diamond-heritage-halo-band",
    price: 1899,
    image: "/tryon/models/Pendant1.png",
  },
];

export default function RecentlyViewed({
  currentProduct,
}: RecentlyViewedProps) {
  const { formatPrice } = useSettings();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [recentItems, setRecentItems] = useState<StoredProduct[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const existing: StoredProduct[] = raw ? JSON.parse(raw) : [];

      // Filter out current product
      const currentSlug = getProductSlug(currentProduct);
      const others = existing.filter(
        (p) =>
          String(p.id) !== String(currentProduct.id) &&
          (!p.slug || p.slug !== currentSlug)
      );

      // Prepend current product and cap at 12 items
      const updated: StoredProduct[] = [
        {
          id: currentProduct.id,
          name: currentProduct.name,
          slug: currentSlug,
          price: currentProduct.price,
          image: currentProduct.images[0] || "",
          category: currentProduct.category,
          purity: currentProduct.specifications?.purity,
        },
        ...others,
      ].slice(0, 12);

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      // Display at least 6 cards by merging with curated samples if needed
      if (others.length < 5) {
        const merged = [...others, ...SAMPLE_RECENT_ITEMS.filter((s) => s.id !== currentProduct.id)].slice(0, 6);
        setRecentItems(merged);
      } else {
        setRecentItems(others.slice(0, 6));
      }
    } catch (e) {
      console.warn("Could not sync recently viewed products:", e);
      setRecentItems(SAMPLE_RECENT_ITEMS.slice(0, 6));
    }
  }, [currentProduct]);

  if (recentItems.length === 0) {
    return null;
  }

  return (
    <section className="pdp-recently-viewed-section my-10">
      {/* HEADER SECTION (EXACT LIKE SCREENSHOT) */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-wide">
          Recently Viewed Products
        </h2>
        <Link
          href="/shop"
          className="text-xs sm:text-sm font-bold text-slate-300 hover:text-amber-300 flex items-center gap-1.5 transition"
        >
          <span>View All</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* 2-CARD SNAP CAROUSEL ON MOBILE (NO 3RD CARD PEEK) · 6-COL GRID ON DESKTOP */}
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-6 md:gap-3.5 md:overflow-visible md:pb-0">
        {recentItems.map((item) => {
          const itemSlug = item.slug || item.id;
          const inWish = isInWishlist(itemSlug || item.id);

          return (
            <article
              key={item.id}
              className="w-[calc(50%-6px)] shrink-0 snap-start md:w-auto group relative rounded-2xl border border-slate-800/80 bg-[#0A0E17]/95 overflow-hidden shadow-md hover:border-amber-500/40 transition-all duration-300 flex flex-col justify-between"
            >
              {/* FULL-BLEED IMAGE BOX (NO INNER BORDER OR PADDING) */}
              <div className="relative w-full aspect-square overflow-hidden bg-[#141826]">
                <Link
                  href={`/shop/${encodeURIComponent(itemSlug)}/`}
                  className="block w-full h-full"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        "/tryon/models/01-listing-hero.webp";
                    }}
                  />
                </Link>

                {/* FLOATING TOP-RIGHT WISHLIST HEART */}
                <button
                  type="button"
                  onClick={() =>
                    toggleWishlist({
                      id: item.id,
                      name: item.name,
                      slug: itemSlug,
                      sku: `REF-${item.id}`,
                      price: item.price,
                      image: item.image,
                      category: item.category,
                    })
                  }
                  aria-label="Save to Wishlist"
                  className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md border border-slate-700 hover:border-amber-400 flex items-center justify-center text-white transition shadow cursor-pointer"
                >
                  <Heart
                    size={13}
                    className={inWish ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                  />
                </button>
              </div>

              {/* TITLE & PRICE */}
              <div className="p-2.5 sm:p-3">
                <h3 className="text-xs font-semibold text-white tracking-wide truncate">
                  <Link
                    href={`/shop/${encodeURIComponent(itemSlug)}/`}
                    className="hover:text-amber-300 transition"
                  >
                    {item.name}
                  </Link>
                </h3>
                <div className="text-xs font-extrabold text-[#D4AF37] mt-0.5">
                  {formatPrice(item.price)}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
