"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingBag, ChevronLeft, ChevronRight, Check, Heart, ArrowRight } from "lucide-react";
import { type Product } from "../data/products";
import { getProductSlug } from "../data/api";
import { useSettings } from "@/context/SettingsContext";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";

type SimilarProductsProps = {
  currentProduct: Product;
  allProducts: Product[];
};

export default function SimilarProducts({
  currentProduct,
  allProducts,
}: SimilarProductsProps) {
  const { formatPrice } = useSettings();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);

  // Filter matching pieces
  const matchingPieces = allProducts
    .filter((p) => {
      if (String(p.id) === String(currentProduct.id)) return false;
      if (
        p.saleType === "auction" ||
        p.productType === "auction" ||
        p.category?.toLowerCase() === "auctions" ||
        p.category?.toLowerCase() === "auction"
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const aSameCategory =
        a.category?.toLowerCase() === currentProduct.category?.toLowerCase() ? 1 : 0;
      const bSameCategory =
        b.category?.toLowerCase() === currentProduct.category?.toLowerCase() ? 1 : 0;
      if (aSameCategory !== bSameCategory) return bSameCategory - aSameCategory;

      const aDiff = Math.abs(a.price - currentProduct.price);
      const bDiff = Math.abs(b.price - currentProduct.price);
      return aDiff - bDiff;
    })
    .slice(0, 10);

  const checkScroll = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    const node = carouselRef.current;
    if (node) {
      node.addEventListener("scroll", checkScroll, { passive: true });
      window.addEventListener("resize", checkScroll);
      return () => {
        node.removeEventListener("scroll", checkScroll);
        window.removeEventListener("resize", checkScroll);
      };
    }
  }, [matchingPieces]);

  if (matchingPieces.length === 0) {
    return null;
  }

  const handleScroll = (direction: "left" | "right") => {
    if (carouselRef.current) {
      const el = carouselRef.current;
      const step = window.innerWidth < 640 ? el.clientWidth + 12 : 250 * 2 + 32;
      el.scrollBy({
        left: direction === "left" ? -step : step,
        behavior: "smooth",
      });
      setTimeout(checkScroll, 350);
    }
  };

  const handleQuickAdd = (piece: Product) => {
    const pieceSlug = getProductSlug(piece);
    addToCart({
      id: piece.id,
      name: piece.name,
      slug: pieceSlug,
      sku: piece.sku,
      price: piece.price,
      image: piece.images[0] || "",
      quantity: 1,
      goldWeight: piece.specifications?.weight,
      purity: piece.specifications?.purity,
      seller: piece.seller,
      category: piece.category,
    });
    setAddedId(piece.id);
    setTimeout(() => setAddedId(null), 2500);
  };

  return (
    <section className="pdp-similar-products-section my-10">
      {/* HEADER SECTION (EXACT LIKE SCREENSHOT) */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-wide">
          You May Also Like
        </h2>
        <Link
          href={`/shop/?category=${encodeURIComponent(currentProduct.category || "")}`}
          className="text-xs sm:text-sm font-bold text-slate-300 hover:text-amber-300 flex items-center gap-1.5 transition"
        >
          <span>View All</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* CAROUSEL TRACK WITH LEFT & RIGHT ARROWS */}
      <div className="relative group">
        {/* LEFT ARROW BUTTON */}
        <button
          type="button"
          onClick={() => handleScroll("left")}
          disabled={!canScrollLeft}
          aria-label="Slide Left"
          className={`absolute -left-3 sm:-left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#0A0E18]/90 hover:bg-[#0A0E18] text-white border border-slate-700/80 hover:border-amber-400 flex items-center justify-center transition-all shadow-xl cursor-pointer ${
            !canScrollLeft ? "opacity-30 pointer-events-none" : "opacity-90 hover:opacity-100 hover:scale-105"
          }`}
        >
          <ChevronLeft size={20} />
        </button>

        {/* CAROUSEL CONTAINER (EXACTLY 2 CARDS ON MOBILE, NO 3RD CARD PEEK) */}
        <div
          ref={carouselRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto pb-3 pt-2 scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {matchingPieces.map((piece) => {
            const pieceSlug = getProductSlug(piece);
            const isJustAdded = addedId === piece.id;
            const inWish = isInWishlist(pieceSlug || piece.id);
            const comparePrice = piece.price > 1000 ? Math.round(piece.price * 1.3) : Math.round(piece.price * 1.25);

            return (
              <article
                key={piece.id}
                className="w-[calc(50%-6px)] sm:w-[250px] shrink-0 snap-start rounded-2xl border border-slate-800/80 bg-[#0A0E17]/95 overflow-hidden shadow-lg hover:border-amber-500/40 transition-all duration-300 flex flex-col justify-between"
              >
                {/* FULL-BLEED IMAGE BOX (NO INNER BORDER OR PADDING) */}
                <div className="relative w-full aspect-square overflow-hidden bg-[#141826]">
                  <Link href={`/shop/${encodeURIComponent(pieceSlug)}/`} className="block w-full h-full">
                    <img
                      src={piece.images[0]}
                      alt={piece.name}
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </Link>

                  {/* TOP-RIGHT FLOATING WISHLIST HEART */}
                  <button
                    type="button"
                    onClick={() =>
                      toggleWishlist({
                        id: piece.id,
                        name: piece.name,
                        slug: pieceSlug,
                        sku: piece.sku,
                        price: piece.price,
                        image: piece.images[0] || "",
                        seller: piece.seller,
                        category: piece.category,
                      })
                    }
                    aria-label="Save to Wishlist"
                    className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md border border-slate-700 hover:border-amber-400 flex items-center justify-center text-white transition shadow cursor-pointer"
                  >
                    <Heart
                      size={15}
                      className={inWish ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                    />
                  </button>
                </div>

                {/* CONTENT & ACTION */}
                <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    {/* TITLE */}
                    <h3 className="text-xs sm:text-sm font-bold text-white tracking-wide truncate">
                      <Link
                        href={`/shop/${encodeURIComponent(pieceSlug)}/`}
                        className="hover:text-amber-300 transition"
                      >
                        {piece.name}
                      </Link>
                    </h3>

                    {/* PRICE & COMPARE PRICE */}
                    <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 pt-1">
                      <strong className="text-xs sm:text-base font-extrabold text-[#D4AF37]">
                        {formatPrice(piece.price)}
                      </strong>
                      <span className="text-[10px] sm:text-xs text-slate-500 line-through">
                        {formatPrice(comparePrice)}
                      </span>
                    </div>
                  </div>

                  {/* GOLD FULL-WIDTH ADD TO CART BUTTON */}
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(piece)}
                    className={`w-full py-2 px-2.5 sm:py-2.5 sm:px-4 rounded-xl font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md ${
                      isJustAdded
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-[#D4AF37] hover:bg-[#F3DE8A] text-slate-950 hover:brightness-110 active:scale-[0.99]"
                    }`}
                  >
                    {isJustAdded ? (
                      <>
                        <Check size={14} />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={14} />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* RIGHT ARROW BUTTON */}
        <button
          type="button"
          onClick={() => handleScroll("right")}
          disabled={!canScrollRight}
          aria-label="Slide Right"
          className={`absolute -right-3 sm:-right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#0A0E18]/90 hover:bg-[#0A0E18] text-white border border-slate-700/80 hover:border-amber-400 flex items-center justify-center transition-all shadow-xl cursor-pointer ${
            !canScrollRight ? "opacity-30 pointer-events-none" : "opacity-90 hover:opacity-100 hover:scale-105"
          }`}
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}
