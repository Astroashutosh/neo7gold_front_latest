"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Award,
  Sparkles,
  MapPin,
  Star,
  CheckCircle2,
  Share2,
  Truck,
  RotateCcw,
  Search,
  Filter,
  Eye,
  ShoppingBag,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Camera,
  Check,
  ArrowRight,
  Gem,
  Flame,
  BadgeCheck,
  X,
  Copy,
  Link2,
  Mail,
  Send,
  Smartphone,
} from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useSettings } from "@/context/SettingsContext";
import { type Product } from "../../shop/data/products";
import { type StorefrontData, getProductSlug } from "../../shop/data/api";
import { siteAsset } from "@/app/site";

function resolveAsset(path?: string, fallback: string = "necklace.jpg"): string {
  if (!path) return siteAsset(fallback);
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("//") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  return siteAsset(path);
}

type StorefrontClientProps = {
  data: StorefrontData;
};

// Sub-categories map for dropdowns
const CATEGORY_SUBMENUS: Record<string, string[]> = {
  "Bangles & Bracelets": [
    "All Bangles & Bracelets",
    "Solid 24K Gold Bangles",
    "Diamond Tennis Bracelets",
    "Cuff & Link Bracelets",
  ],
  "Haute Earrings & Drops": [
    "All Earrings & Drops",
    "Solitaire Diamond Studs",
    "Chandelier & Drop Earrings",
    "Hand-Finished Gold Hoops",
  ],
  "Gold Necklace": [
    "All Gold Necklaces",
    "Royal Chains & Colliers",
    "Solitaire & Diamond Pendants",
    "Classical Chokers",
  ],
  "Rings & Solitaires": [
    "All Rings & Solitaires",
    "Solitaire Engagement Rings",
    "Diamond Eternity Bands",
    "Cocktail & Gemstone Rings",
  ],
  "Gold Coins & Bullion": [
    "All Bullion & Coins",
    "1oz LBMA Mint Bars",
    "10g Investment Gold",
    "Collector Proof Editions",
  ],
  "Bespoke Bridal": [
    "All Bridal Sets",
    "Grandmaster Wedding Bands",
    "Bridal Neckpieces",
    "Engagement Sets",
  ],
};

export default function StorefrontClient({ data }: StorefrontClientProps) {
  const { seller, products = [], categories = [] } = data;
  const { addToCart } = useCart();
  const { formatPrice } = useSettings();

  const [activeNavTab, setActiveNavTab] = useState<string>("home");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(1420);
  const [copied, setCopied] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);

  // Pagination State: 12 pieces by default, load next 12 on demand
  const [visibleCount, setVisibleCount] = useState(12);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Reset pagination when category, subcategory, search, or sort changes
  useEffect(() => {
    setVisibleCount(12);
  }, [selectedCategory, selectedSubCategory, searchQuery, sortBy]);

  // Hero Slider State for Home Tab
  const [currentSlide, setCurrentSlide] = useState(0);

  // Fixed Menu on scroll state: locks to top-0 when scrolled into view
  const [isMenuFixed, setIsMenuFixed] = useState(false);
  const menuAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!menuAnchorRef.current) return;
      const rect = menuAnchorRef.current.getBoundingClientRect();
      setIsMenuFixed(rect.top <= 0);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Right-Side Slide-Over Menu (Amazon Brand Store Style)
  const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
  const [drawerActiveCategory, setDrawerActiveCategory] = useState<string | null>(null);

  // Share Modal State (Amazon Storefront Share Sheet Style)
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareHostname, setShareHostname] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setShareUrl(window.location.href);
      setShareHostname(window.location.host);
    }
  }, []);

  // Close drawer or share modal on Escape key and lock body scroll when open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (shareModalOpen) setShareModalOpen(false);
        if (sideDrawerOpen) setSideDrawerOpen(false);
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", handleKeyDown);
      if (sideDrawerOpen || shareModalOpen) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "";
      }
    };
  }, [sideDrawerOpen, shareModalOpen]);

  // Carousel DOM Refs for smooth Left-to-Right scrolling
  const curatedRef = useRef<HTMLDivElement>(null);
  const dealsRef = useRef<HTMLDivElement>(null);
  const bestSellersRef = useRef<HTMLDivElement>(null);
  const reviewsRef = useRef<HTMLDivElement>(null);
  const productSectionRef = useRef<HTMLDivElement>(null);

  // Click outside listener for category dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement)?.closest(".category-dropdown-container")) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const scrollLeft = (ref: React.RefObject<HTMLDivElement | null>, offset = 340) => {
    if (ref.current) {
      ref.current.scrollBy({ left: -offset, behavior: "smooth" });
    }
  };

  const scrollRight = (ref: React.RefObject<HTMLDivElement | null>, offset = 340) => {
    if (ref.current) {
      ref.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  const handleFollow = () => {
    if (isFollowing) {
      setIsFollowing(false);
      setFollowersCount((prev) => Math.max(1, prev - 1));
    } else {
      setIsFollowing(true);
      setFollowersCount((prev) => prev + 1);
    }
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      setShareUrl(window.location.href);
      setShareHostname(window.location.host);
    }
    setShareModalOpen(true);
  };

  // Auto-advance hero slides on Home tab
  useEffect(() => {
    if (selectedCategory !== "all" || activeNavTab !== "home") return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % 3);
    }, 6000);
    return () => clearInterval(interval);
  }, [selectedCategory, activeNavTab]);

  // Distinct category list
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    if (Array.isArray(categories)) {
      categories.forEach((c) => {
        if (c) set.add(c);
      });
    }
    // Standard baseline categories
    const defaults = [
      "Bangles & Bracelets",
      "Haute Earrings & Drops",
      "Gold Necklace",
      "Rings & Solitaires",
      "Gold Coins & Bullion",
      "Bespoke Bridal",
    ];
    defaults.forEach((d) => set.add(d));

    return ["all", ...Array.from(set)];
  }, [products, categories]);

  // Exactly 4 top categories displayed directly in the single row after HOME
  const top4Categories = useMemo(() => {
    return categoryOptions.filter((c) => c !== "all").slice(0, 4);
  }, [categoryOptions]);

  // Remaining categories beyond the first 4 (displayed under MORE ▾ dropdown)
  const moreCategories = useMemo(() => {
    return categoryOptions.filter((c) => c !== "all").slice(4);
  }, [categoryOptions]);

  // All distinct categories for the Amazon side drawer
  const allCategories = useMemo(() => {
    return categoryOptions.filter((c) => c !== "all");
  }, [categoryOptions]);

  // Dynamic Billboard Slides
  const billboardSlides = useMemo(() => {
    return [
      {
        eyebrow: "OFFICIAL BRAND STORE",
        title: seller.company_name,
        subtitle: "Master Goldsmiths & Certified Solitaires Since 1892",
        tagline: "Handcrafted in 18K & 24K Pure Solid Gold • Swiss Assay Verified",
        bgImage: resolveAsset(seller.banner, "necklace.jpg"),
        cta: "Explore Collections",
      },
      {
        eyebrow: "AUTUMN / WINTER 2026 DROPS",
        title: "Haute Diamond & Solitaire Editions",
        subtitle: "Natural GIA & IGI Certified Diamonds",
        tagline: "Spectrographically Verified with Immutable Digital Passports",
        bgImage: resolveAsset(products[1]?.images?.[0], "jewelary1.jpg"),
        cta: "Shop Solitaires",
      },
      {
        eyebrow: "ATELIER BENCH EXCELLENCE",
        title: "Bespoke Royal Heritage Chains",
        subtitle: "Cast, Assembled & Finished in Pforzheim, Germany",
        tagline: "Armored Delivery Handover with Serialized Tamper-Evident Seals",
        bgImage: resolveAsset(products[2]?.images?.[0], "photo4.jpg"),
        cta: "Discover Gold Chains",
      },
    ];
  }, [seller.company_name, seller.banner, products]);

  const currentBanner = billboardSlides[currentSlide] || billboardSlides[0];

  // 1. Curated Collections Carousel Items
  const curatedCollections = useMemo(() => {
    return [
      {
        title: "Gold Necklaces & Pendants",
        category: "Gold Necklace",
        eyebrow: "Classical 24K & 18K",
        image: "necklace.jpg",
      },
      {
        title: "Rings & Natural Diamonds",
        category: "Rings & Solitaires",
        eyebrow: "Certified Solitaires",
        image: "ring23.jpg",
      },
      {
        title: "Bangles & Cuff Bracelets",
        category: "Bangles & Bracelets",
        eyebrow: "Solid 24K Bullion",
        image: "photo4.jpg",
      },
      {
        title: "Haute Earrings & Drops",
        category: "Haute Earrings & Drops",
        eyebrow: "Pavé & Emerald Sets",
        image: "earing.jpg",
      },
      {
        title: "Pure Gold Coins & Mint Bullion",
        category: "Gold Coins & Bullion",
        eyebrow: "LBMA 999.9 Fine Purity",
        image: "images/gold-coins.jpg",
      },
      {
        title: "Bespoke Bridal Masterpieces",
        category: "Bespoke Bridal",
        eyebrow: "Grandmaster Cast",
        image: "jewelary1.jpg",
      },
    ];
  }, []);

  // 2. Special Deals Carousel Items
  const specialDeals = useMemo(() => {
    const source = products.length >= 6 ? products : [...products, ...products];
    return source.slice(0, 8).map((p, idx) => {
      const discountPercent = 20 + ((idx * 5) % 20); // 20%, 25%, 30%, 35%
      const originalPrice = Math.round(p.price / (1 - discountPercent / 100));
      const savings = originalPrice - p.price;
      const badges = [
        "LIMITED TIME DEAL",
        "25% ATELIER DEAL",
        "SPOT VAULT OFFER",
        "MASTER CRAFT PROMO",
        "SPECIAL GOLD DEAL",
      ];

      return {
        product: p,
        discountPercent,
        originalPrice,
        savings,
        badge: badges[idx % badges.length],
      };
    });
  }, [products]);

  // 3. Best Sellers Carousel Items
  const bestSellers = useMemo(() => {
    if (products.length >= 8) return products.slice(0, 8);
    return products.length > 0 ? [...products, ...products].slice(0, 8) : [];
  }, [products]);

  // 4. Testimonial Reviews Carousel Items
  const customerReviews = useMemo(() => {
    return [
      {
        author: "Alexander V.",
        location: "Zurich, Switzerland",
        time: "2 days ago",
        rating: 5,
        text: `The weight and craftsmanship of the 18k diamond pendant from ${seller.company_name} surpassed all expectations. Delivered in armored transport with complete assay certs.`,
      },
      {
        author: "Elena M.",
        location: "Milan, Italy",
        time: "1 week ago",
        rating: 5,
        text: "Exceptional craftsmanship and precision setting. The diamond cut sparkles with unmatched fire. Outstanding atelier experience and flawless customer care!",
      },
      {
        author: "Markus S.",
        location: "Munich, Germany",
        time: "2 weeks ago",
        rating: 5,
        text: "Authentic Pforzheim heritage goldsmithing. Holographic tamper seal was intact, and Digital Passport scanned cleanly on the NEOS7 verifier.",
      },
      {
        author: "Sophie L.",
        location: "Geneva, Switzerland",
        time: "3 weeks ago",
        rating: 5,
        text: "Ordered a 24k bespoke wedding band. The density, polish, and comfort-fit contour reflect genuine grandmaster level skills. Truly an heirloom piece.",
      },
      {
        author: "Maximilian K.",
        location: "Vienna, Austria",
        time: "1 month ago",
        rating: 5,
        text: "Spectrographic assay verified exact gold purity at 999.9. The insured armored courier handover was discreet, professional, and punctual.",
      },
      {
        author: "Charlotte B.",
        location: "London, Mayfair",
        time: "1 month ago",
        rating: 5,
        text: "The solitaire ring setting is mesmerizing. Every prong is burnished by hand under microscope. I would recommend this atelier without hesitation.",
      },
    ];
  }, [seller.company_name]);

  // Filter & sort full catalog
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchCat =
          selectedCategory === "all" ||
          p.category?.toLowerCase() === selectedCategory.toLowerCase();

        let matchSub = true;
        if (selectedSubCategory) {
          const subLower = selectedSubCategory.toLowerCase();
          const cleanKeyword = subLower
            .replace(/all\s+/g, "")
            .replace(/bangles/g, "bangle")
            .replace(/bracelets/g, "bracelet")
            .replace(/necklaces/g, "necklace")
            .replace(/earrings/g, "earring")
            .replace(/rings/g, "ring");

          const searchTarget = `${p.name} ${p.category} ${p.description || ""} ${
            p.specifications?.purity || ""
          }`.toLowerCase();
          matchSub = cleanKeyword.split(" ").some((kw) => searchTarget.includes(kw));
        }

        const matchQuery =
          !searchQuery.trim() ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.sku?.toLowerCase().includes(searchQuery.toLowerCase());

        return matchCat && matchSub && matchQuery;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        return 0;
      });
  }, [products, selectedCategory, selectedSubCategory, searchQuery, sortBy]);

  const isSearching = Boolean(searchQuery.trim());

  const handleAddPiece = (p: Product, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    addToCart(
      {
        id: p.id,
        name: p.name,
        slug: getProductSlug(p),
        sku: p.sku,
        price: p.price,
        image: resolveAsset(p.images?.[0]),
        quantity: 1,
        goldWeight: p.specifications?.weight,
        purity: p.specifications?.purity,
        seller: seller.company_name,
        category: p.category,
      },
      1
    );
    setAddedId(p.id);
    setTimeout(() => setAddedId(null), 2000);
  };

  const scrollToProducts = () => {
    if (productSectionRef.current) {
      productSectionRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 pb-24 overflow-x-clip">
      {/* =========================================================================
          1. BREADCRUMB STRIP (CLEAN & SUBTLE)
      ========================================================================= */}
      <div className="max-w-[1380px] w-[95%] mx-auto pt-3 pb-2">
        <nav className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
          <Link href="/" className="hover:text-amber-400 transition">
            Home
          </Link>
          <ChevronRight size={13} className="text-slate-600" />
          <Link href="/shop/" className="hover:text-amber-400 transition">
            Stores
          </Link>
          <ChevronRight size={13} className="text-slate-600" />
          <span className="text-amber-300 font-semibold truncate max-w-[200px] sm:max-w-none">
            {seller.company_name}
          </span>
          {isSearching ? (
            <>
              <ChevronRight size={13} className="text-slate-600" />
              <span className="text-white font-bold">Search Results</span>
            </>
          ) : (
            selectedCategory !== "all" && (
              <>
                <ChevronRight size={13} className="text-slate-600" />
                <span className="text-white font-bold">{selectedCategory}</span>
                {selectedSubCategory && (
                  <>
                    <ChevronRight size={13} className="text-slate-600" />
                    <span className="text-amber-300 font-bold">{selectedSubCategory}</span>
                  </>
                )}
              </>
            )
          )}
        </nav>
      </div>

      {/* =========================================================================
          2. AMAZON-STYLE FULL-WIDTH PANORAMIC BILLBOARD (HERO MARQUEE)
      ========================================================================= */}
      {!isSearching && (
        <div className="max-w-[1380px] w-[95%] mx-auto mb-4">
          <div className="relative w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#0A0E17] shadow-2xl min-h-[220px] sm:min-h-[280px] md:min-h-[340px] flex items-center justify-center transition-all duration-700">
            {/* Background Imagery */}
            <img
              src={currentBanner.bgImage}
              alt={currentBanner.title}
              className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.42] scale-100 hover:scale-105 transition-all duration-1000"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = resolveAsset("necklace.jpg");
              }}
            />

            {/* Luxury Vignette & Radial Dark Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#070A11] via-transparent to-[#070A11]/60" />
            <div className="absolute inset-0 bg-radial from-amber-500/10 via-black/40 to-[#070A11]/90" />

            {/* Marquee Center Editorial Text Lockup */}
            <div className="relative z-10 px-4 sm:px-8 py-8 text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em]">
                <Sparkles size={12} className="text-amber-400" />
                <span>{currentBanner.eyebrow}</span>
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-5xl font-serif font-black tracking-tight text-white uppercase drop-shadow-md">
                {selectedCategory === "all" ? currentBanner.title : selectedCategory}
              </h1>

              <p className="text-xs sm:text-sm md:text-base font-light text-slate-300 max-w-xl mx-auto line-clamp-2 drop-shadow">
                {currentBanner.subtitle}
              </p>

              <div className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-widest hidden sm:block">
                {currentBanner.tagline}
              </div>

              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={scrollToProducts}
                  className="px-5 py-2 sm:px-6 sm:py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-xs sm:text-sm font-extrabold transition-all cursor-pointer shadow-lg active:scale-95 flex items-center gap-2"
                >
                  <span>{currentBanner.cta}</span>
                  <ArrowRight size={14} />
                </button>
              </div>

              {/* Slider Dot Indicators (when on Home) */}
              {selectedCategory === "all" && activeNavTab === "home" && (
                <div className="flex items-center justify-center gap-2 pt-3">
                  {billboardSlides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentSlide(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        currentSlide === idx
                          ? "w-7 bg-amber-400"
                          : "w-2 bg-slate-600 hover:bg-slate-400"
                      }`}
                      aria-label={`Slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          3. AMAZON BRAND STORE: SINGLE ROW HEADER (FIXES TO TOP ON SCROLL)
             [Logo] [Seller Name] [Follow] [Share] | HOME [Cat 1 ▾] [Cat 2 ▾] [Cat 3 ▾] [Cat 4 ▾] [MORE ▾] | [🔍 Search all Seller]
      ========================================================================= */}
      <div ref={menuAnchorRef} className={isMenuFixed ? "h-[54px]" : "h-auto"}>
        <div
          className={`w-full transition-all duration-150 ${
            isMenuFixed
              ? "fixed top-0 left-0 right-0 z-50 bg-[#0A0E17]/95 backdrop-blur-md border-b border-slate-800 shadow-2xl"
              : "relative z-40 bg-[#0A0E17] border-b border-slate-800 shadow-xl"
          }`}
        >
        <div className="max-w-[1380px] w-[95%] mx-auto py-2.5 flex items-center justify-between gap-3 sm:gap-4 overflow-visible">
          {/* LEFT: BRAND LOGO + SELLER NAME + FOLLOW + SHARE */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Store Avatar Logo */}
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-[#070A11] border border-amber-500/40 flex items-center justify-center text-amber-400 font-serif font-black text-xs shrink-0 overflow-hidden shadow-inner">
              {seller.logo ? (
                <img
                  src={resolveAsset(seller.logo, "neos7gold_logo.png")}
                  alt={seller.company_name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                  }}
                />
              ) : (
                <span>{seller.company_name.substring(0, 3).toUpperCase()}</span>
              )}
            </div>

            {/* Seller Name (Compact Header Badge) */}
            <div className="hidden sm:flex flex-col justify-center">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 leading-tight">
                {seller.company_name}
              </span>
            </div>

            {/* Follow Pill Button */}
            <button
              type="button"
              onClick={handleFollow}
              className={`py-1 px-2.5 sm:px-3 rounded-md text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 shrink-0 ${
                isFollowing
                  ? "bg-amber-400/10 text-amber-300 border border-amber-400/40"
                  : "bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 hover:border-slate-500"
              }`}
            >
              {isFollowing ? (
                <>
                  <Check size={11} className="text-amber-400" />
                  <span>Following</span>
                </>
              ) : (
                <span>Follow</span>
              )}
            </button>

            {/* Share Button */}
            <button
              type="button"
              onClick={handleShare}
              className="p-1.5 rounded-md text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition cursor-pointer shrink-0 flex items-center justify-center"
              title="Share Brand Store"
              aria-label="Share Store"
            >
              <Share2 size={14} />
            </button>
          </div>

          {/* CENTER: HOME + 4 CATEGORIES (WITH SUBMENUS) + MORE ▾ DROPDOWN */}
          <nav className="flex items-center gap-3 sm:gap-4 md:gap-5 text-xs font-bold uppercase tracking-wider overflow-visible min-w-0 flex-1 justify-center">
            {/* 1. HOME */}
            <button
              type="button"
              onClick={() => {
                setActiveNavTab("home");
                setSelectedCategory("all");
                setSelectedSubCategory(null);
                setOpenDropdown(null);
              }}
              className={`pb-1 transition cursor-pointer whitespace-nowrap shrink-0 ${
                activeNavTab === "home" && selectedCategory === "all"
                  ? "text-amber-300 border-b-2 border-amber-400 font-extrabold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              HOME
            </button>

            {/* 2. TOP 4 CATEGORIES (WITH DROPDOWNS IF SUB-ITEMS EXIST) */}
            {top4Categories.map((cat) => {
              const subItems = CATEGORY_SUBMENUS[cat] || [];
              const isCatActive = selectedCategory === cat && activeNavTab === "category";
              const isDropdownOpen = openDropdown === cat;

              return (
                <div
                  key={cat}
                  className="relative category-dropdown-container"
                  onMouseEnter={() => {
                    if (subItems.length > 0) setOpenDropdown(cat);
                  }}
                  onMouseLeave={() => {
                    if (subItems.length > 0) setOpenDropdown(null);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNavTab("category");
                      setSelectedCategory(cat);
                      setSelectedSubCategory(null);
                      if (subItems.length > 0) {
                        setOpenDropdown(isDropdownOpen ? null : cat);
                      }
                    }}
                    className={`pb-1 transition cursor-pointer whitespace-nowrap flex items-center gap-1 shrink-0 ${
                      isCatActive
                        ? "text-amber-300 border-b-2 border-amber-400 font-extrabold"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <span>{cat}</span>
                    {subItems.length > 0 && (
                      <ChevronDown
                        size={11}
                        className={`transition-transform duration-200 ${
                          isDropdownOpen ? "rotate-180 text-amber-400" : "text-slate-400"
                        }`}
                      />
                    )}
                  </button>

                  {/* Category Submenu Dropdown List */}
                  {subItems.length > 0 && isDropdownOpen && (
                    <div className="absolute left-0 top-full pt-1.5 z-50 min-w-[220px]">
                      <div className="bg-[#0B0F19]/98 backdrop-blur-xl border border-slate-700/90 rounded-xl shadow-2xl p-1.5 space-y-0.5">
                        {subItems.map((sub, sIdx) => {
                          const isSubActive =
                            selectedSubCategory === sub ||
                            (!selectedSubCategory &&
                              (sub === `All ${cat}` || sub.startsWith("All ")));

                          return (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveNavTab("category");
                                setSelectedCategory(cat);
                                setSelectedSubCategory(
                                  sub === `All ${cat}` || sub.startsWith("All ") ? null : sub
                                );
                                setOpenDropdown(null);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer flex items-center justify-between ${
                                isSubActive
                                  ? "bg-amber-400/15 text-amber-300 font-bold"
                                  : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                              }`}
                            >
                              <span>{sub}</span>
                              {isSubActive && <Check size={12} className="text-amber-400" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* 3. MORE ▾ (Opens Amazon Brand Store Right-Side Drawer) */}
            <button
              type="button"
              onClick={() => {
                setDrawerActiveCategory(null);
                setSideDrawerOpen(true);
              }}
              className={`pb-1 transition cursor-pointer whitespace-nowrap flex items-center gap-1 shrink-0 ${
                sideDrawerOpen || (moreCategories.includes(selectedCategory) && activeNavTab === "category")
                  ? "text-amber-300 border-b-2 border-amber-400 font-extrabold"
                  : "text-slate-300 hover:text-white"
              }`}
              title="View all collections & categories"
            >
              <span>MORE</span>
              <ChevronDown
                size={11}
                className={`transition-transform duration-200 ${
                  sideDrawerOpen ? "rotate-180 text-amber-400" : "text-slate-400"
                }`}
              />
            </button>

            {/* =============================================================
                ABOUT ATELIER & POLICIES & ASSAY COMMENTED OUT PER USER REQUEST
            ============================================================= */}
            {/*
            <button
              type="button"
              onClick={() => setActiveNavTab("heritage")}
              className={`pb-1 transition cursor-pointer whitespace-nowrap ${
                activeNavTab === "heritage"
                  ? "text-amber-300 border-b-2 border-amber-400 font-extrabold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ABOUT ATELIER
            </button>

            <button
              type="button"
              onClick={() => setActiveNavTab("policies")}
              className={`pb-1 transition cursor-pointer whitespace-nowrap ${
                activeNavTab === "policies"
                  ? "text-amber-300 border-b-2 border-amber-400 font-extrabold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              POLICIES &amp; ASSAY
            </button>
            */}
          </nav>

          {/* RIGHT: IN-STORE SEARCH FILTER */}
          <div className="relative w-36 sm:w-52 md:w-60 lg:w-64 shrink-0">
            <Search size={14} className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeNavTab !== "home") setActiveNavTab("home");
              }}
              placeholder={`Search all ${seller.company_name}`}
              className="w-full pl-8 sm:pl-9 pr-3 py-1.5 rounded-lg bg-slate-950/90 border border-slate-700/80 focus:border-amber-400 text-xs text-white placeholder-slate-400 outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>
    </div>

      {/* =========================================================================
          4. MAIN STORE BODY CONTAINER
      ========================================================================= */}
      {isSearching && filteredProducts.length === 0 ? (
        /* AMAZON BRAND STORE EMPTY SEARCH RESULTS (EXACT REFERENCE DESIGN) */
        <main className="max-w-[1380px] w-[95%] mx-auto my-10 sm:my-16">
          <div className="rounded-xl border border-slate-700/60 bg-[#0B0F19]/80 py-16 sm:py-24 px-6 text-center shadow-2xl">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-sans font-medium text-slate-100 tracking-tight">
              Sorry, we couldn&apos;t find what you&apos;re looking for.
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-3 mb-6">
              Check your spelling or adjust the filters and try again.
            </p>
            <Link
              href={`/shop/?q=${encodeURIComponent(searchQuery)}`}
              className="inline-block text-xs sm:text-sm font-bold text-amber-400 hover:text-amber-300 underline underline-offset-4 cursor-pointer transition hover:text-amber-200"
            >
              Search all of NEOS7 Gold instead
            </Link>
          </div>
        </main>
      ) : (
        <main className="max-w-[1380px] w-[95%] mx-auto mt-6 space-y-12">
          {/* VIEW 1: HOME (AMAZON BRAND STORE COMPONENT BLUEPRINT) */}
          {!isSearching && activeNavTab === "home" && (
          <>
            {/* -----------------------------------------------------------------
                CAROUSEL 1: CURATED COLLECTIONS SLIDER (LEFT TO RIGHT MOVING)
            ----------------------------------------------------------------- */}
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-amber-400">
                    Curated Collections
                  </span>
                  <h3 className="text-lg sm:text-xl font-serif font-bold text-white tracking-tight">
                    Shop by Atelier Category
                  </h3>
                </div>

                {/* Left / Right Carousel Controls */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 hidden sm:inline mr-2">
                    Scroll left / right
                  </span>
                  <button
                    type="button"
                    onClick={() => scrollLeft(curatedRef, 360)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Previous Curated Collection"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRight(curatedRef, 360)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Next Curated Collection"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Curated Collections Horizontal Scroll Track */}
              <div
                ref={curatedRef}
                className="flex items-stretch gap-4 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2 -mx-4 px-4 sm:mx-0 sm:px-0"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {curatedCollections.map((col, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      if (col.category === "all") {
                        setActiveNavTab("home");
                        setSelectedCategory("all");
                        scrollToProducts();
                      } else {
                        setActiveNavTab("category");
                        setSelectedCategory(col.category);
                      }
                    }}
                    className="w-[260px] sm:w-[320px] md:w-[360px] shrink-0 snap-start group relative h-48 sm:h-56 rounded-2xl overflow-hidden border border-slate-800 bg-[#0A0E17] cursor-pointer shadow-lg hover:border-amber-500/50 transition-all duration-300 select-none"
                  >
                    <img
                      src={resolveAsset(col.image)}
                      alt={col.title}
                      className="w-full h-full object-cover brightness-[0.55] group-hover:scale-105 transition-transform duration-700"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = resolveAsset("necklace.jpg");
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent p-5 flex flex-col justify-end">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                        {col.eyebrow}
                      </span>
                      <h4 className="text-base sm:text-lg font-bold text-white">
                        {col.title}
                      </h4>
                      <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1 group-hover:text-amber-300 transition">
                        <span>Explore pieces</span>
                        <ArrowRight size={13} />
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* -----------------------------------------------------------------
                CAROUSEL 2: LIMITED TIME DEALS SLIDER (LEFT TO RIGHT MOVING)
            ----------------------------------------------------------------- */}
            <section className="space-y-4">
              <div className="flex items-end justify-between border-b border-slate-800 pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-red-600 text-white uppercase tracking-wider">
                      Limited Time Deals
                    </span>
                    <span className="text-xs text-red-400 font-bold hidden sm:inline">
                      Up to 35% Instant Atelier Savings
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-serif font-bold text-white tracking-tight mt-1">
                    Featured Vault Deals &amp; Discounts
                  </h3>
                </div>

                {/* Left / Right Carousel Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollLeft(dealsRef, 300)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Previous Deals"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRight(dealsRef, 300)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Next Deals"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Limited Time Deals Horizontal Scroll Track */}
              <div
                ref={dealsRef}
                className="flex items-stretch gap-4 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2 -mx-4 px-4 sm:mx-0 sm:px-0"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {specialDeals.map(({ product, discountPercent, originalPrice, savings, badge }, idx) => {
                  const pieceSlug = getProductSlug(product);
                  return (
                    <div
                      key={`deal-${product.id}-${idx}`}
                      className="w-[220px] sm:w-[260px] md:w-[290px] shrink-0 snap-start group rounded-2xl overflow-hidden border border-slate-800 bg-[#0A0E17] hover:border-amber-500/50 transition-all duration-300 flex flex-col justify-between shadow-md select-none"
                    >
                      {/* Image Box */}
                      <div className="relative aspect-square w-full overflow-hidden bg-[#07090F]">
                        <img
                          src={resolveAsset(product.images?.[0])}
                          alt={product.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = resolveAsset("jewelary1.jpg");
                          }}
                        />
                        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
                          <span className="inline-block px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-extrabold bg-red-600 text-white shadow">
                            {discountPercent}% OFF
                          </span>
                        </div>
                        <Link
                          href={`/shop/${pieceSlug}/`}
                          className="absolute inset-0 z-0"
                          aria-label={`View ${product.name}`}
                        />
                      </div>

                      {/* Card Content */}
                      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                            <span>{product.specifications?.purity || "18K Gold"}</span>
                            <span className="text-emerald-400">Save {formatPrice(savings)}</span>
                          </div>
                          <Link href={`/shop/${pieceSlug}/`}>
                            <h4 className="text-xs sm:text-sm font-semibold text-white hover:text-amber-300 transition line-clamp-2">
                              {product.name}
                            </h4>
                          </Link>
                          <div className="flex items-center gap-1 text-[11px] text-amber-400">
                            <span>★ 4.9</span>
                            <span className="text-slate-500">(148)</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
                          <div>
                            <div className="text-sm sm:text-base font-extrabold text-white">
                              {formatPrice(product.price)}
                            </div>
                            <div className="text-[10px] text-slate-500 line-through">
                              {formatPrice(originalPrice)}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleAddPiece(product, e)}
                            className="py-1.5 px-2.5 sm:px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold transition flex items-center gap-1 cursor-pointer active:scale-95 shadow"
                          >
                            {addedId === product.id ? (
                              <>
                                <Check size={12} />
                                <span className="hidden sm:inline">Added</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag size={12} />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* -----------------------------------------------------------------
                AMAZON SPLIT FEATURE HERO BANNERS (2 TILES)
            ----------------------------------------------------------------- */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Tile 1 */}
              <div
                onClick={() => {
                  setActiveNavTab("category");
                  setSelectedCategory("Gold Necklace");
                  setSelectedSubCategory(null);
                  if (productSectionRef.current) {
                    productSectionRef.current.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="relative h-48 sm:h-56 md:h-64 rounded-md overflow-hidden bg-slate-900 border border-slate-800 hover:border-amber-400/60 transition group cursor-pointer shadow-lg"
              >
                <img
                  src={resolveAsset("necklace.jpg")}
                  alt="Our Most Loved Masterpieces"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 brightness-[0.55]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute inset-0 p-6 flex flex-col justify-end items-start space-y-2">
                  <span className="text-lg sm:text-xl md:text-2xl font-serif font-black text-white uppercase tracking-tight drop-shadow">
                    OUR MOST LOVED PIECES
                  </span>
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 uppercase tracking-wider bg-black/60 px-3 py-1 rounded-sm border border-amber-400/40 group-hover:bg-amber-400 group-hover:text-black transition">
                    <span>EXPLORE ALL</span>
                    <ChevronRight size={12} />
                  </div>
                </div>
              </div>

              {/* Tile 2 */}
              <div
                onClick={() => {
                  setActiveNavTab("category");
                  setSelectedCategory("Rings & Solitaires");
                  setSelectedSubCategory(null);
                  if (productSectionRef.current) {
                    productSectionRef.current.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="relative h-48 sm:h-56 md:h-64 rounded-md overflow-hidden bg-slate-900 border border-slate-800 hover:border-amber-400/60 transition group cursor-pointer shadow-lg"
              >
                <img
                  src={resolveAsset("ring23.jpg")}
                  alt="Grandmaster Atelier Editions"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 brightness-[0.55]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute inset-0 p-6 flex flex-col justify-end items-start space-y-2">
                  <span className="text-lg sm:text-xl md:text-2xl font-serif font-black text-white uppercase tracking-tight drop-shadow">
                    GRANDMASTER SOLITAIRES
                  </span>
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 uppercase tracking-wider bg-black/60 px-3 py-1 rounded-sm border border-amber-400/40 group-hover:bg-amber-400 group-hover:text-black transition">
                    <span>EXPLORE ALL</span>
                    <ChevronRight size={12} />
                  </div>
                </div>
              </div>
            </section>

            {/* -----------------------------------------------------------------
                AMAZON CATEGORY SHOWCASE 1: SHOP RINGS & SOLITAIRES
            ----------------------------------------------------------------- */}
            <section className="space-y-4">
              {/* Category Strip Header */}
              <div className="w-full bg-[#05070C] border-y border-slate-800 py-3 sm:py-4 px-4 text-center">
                <div className="inline-block px-6 sm:px-12 py-1.5 sm:py-2 border-2 border-amber-500 bg-black/80 rounded-sm shadow-md">
                  <span className="text-sm sm:text-base md:text-lg font-black italic tracking-widest text-white uppercase font-sans">
                    SHOP FOR RINGS &amp; SOLITAIRES
                  </span>
                </div>
              </div>

              {/* 4-column Subcategory Visual Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {[
                  {
                    name: "SOLITAIRE ENGAGEMENT RINGS",
                    cat: "Rings & Solitaires",
                    sub: "Solitaire Engagement Rings",
                    img: "ring23.jpg",
                  },
                  {
                    name: "DIAMOND ETERNITY BANDS",
                    cat: "Rings & Solitaires",
                    sub: "Diamond Eternity Bands",
                    img: "photo4.jpg",
                  },
                  {
                    name: "COCKTAIL & GEMSTONE RINGS",
                    cat: "Rings & Solitaires",
                    sub: "Cocktail & Gemstone Rings",
                    img: "jewelary1.jpg",
                  },
                  {
                    name: "ROYAL SIGNET RINGS",
                    cat: "Rings & Solitaires",
                    sub: "All Rings & Solitaires",
                    img: "earing.jpg",
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setActiveNavTab("category");
                      setSelectedCategory(item.cat);
                      setSelectedSubCategory(item.sub);
                      if (productSectionRef.current) {
                        productSectionRef.current.scrollIntoView({ behavior: "smooth" });
                      }
                    }}
                    className="relative aspect-[3/4] sm:aspect-[4/5] rounded-md overflow-hidden bg-slate-900 border border-slate-800 hover:border-amber-400 transition group cursor-pointer shadow-md"
                  >
                    <img
                      src={resolveAsset(item.img)}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    {/* Floating Rounded White Pill Label (Amazon Style) */}
                    <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-[210px] py-1.5 px-3 rounded-full bg-white hover:bg-slate-100 text-black text-[10px] sm:text-xs font-black tracking-wider uppercase text-center shadow-xl transition-all duration-200 group-hover:scale-105 select-none border border-black/10 truncate">
                      {item.name}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* -----------------------------------------------------------------
                AMAZON CATEGORY SHOWCASE 2: SHOP GOLD NECKLACES
            ----------------------------------------------------------------- */}
            <section className="space-y-4">
              {/* Category Strip Header */}
              <div className="w-full bg-[#05070C] border-y border-slate-800 py-3 sm:py-4 px-4 text-center">
                <div className="inline-block px-6 sm:px-12 py-1.5 sm:py-2 border-2 border-amber-500 bg-black/80 rounded-sm shadow-md">
                  <span className="text-sm sm:text-base md:text-lg font-black italic tracking-widest text-white uppercase font-sans">
                    SHOP FOR GOLD NECKLACES
                  </span>
                </div>
              </div>

              {/* 4-column Subcategory Visual Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {[
                  {
                    name: "ROYAL CHAINS & COLLIERS",
                    cat: "Gold Necklace",
                    sub: "Royal Chains & Colliers",
                    img: "necklace.jpg",
                  },
                  {
                    name: "SOLITAIRE & DIAMOND PENDANTS",
                    cat: "Gold Necklace",
                    sub: "Solitaire & Diamond Pendants",
                    img: "jewelary1.jpg",
                  },
                  {
                    name: "CLASSICAL CHOKERS",
                    cat: "Gold Necklace",
                    sub: "Classical Chokers",
                    img: "photo4.jpg",
                  },
                  {
                    name: "SOLID 24K ROYAL GOLD",
                    cat: "Gold Necklace",
                    sub: "All Gold Necklaces",
                    img: "images/gold-coins.jpg",
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setActiveNavTab("category");
                      setSelectedCategory(item.cat);
                      setSelectedSubCategory(item.sub);
                      if (productSectionRef.current) {
                        productSectionRef.current.scrollIntoView({ behavior: "smooth" });
                      }
                    }}
                    className="relative aspect-[3/4] sm:aspect-[4/5] rounded-md overflow-hidden bg-slate-900 border border-slate-800 hover:border-amber-400 transition group cursor-pointer shadow-md"
                  >
                    <img
                      src={resolveAsset(item.img)}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    {/* Floating Rounded White Pill Label (Amazon Style) */}
                    <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-[210px] py-1.5 px-3 rounded-full bg-white hover:bg-slate-100 text-black text-[10px] sm:text-xs font-black tracking-wider uppercase text-center shadow-xl transition-all duration-200 group-hover:scale-105 select-none border border-black/10 truncate">
                      {item.name}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* -----------------------------------------------------------------
                AMAZON CATEGORY SHOWCASE 3: SHOP BANGLES & BRACELETS
            ----------------------------------------------------------------- */}
            <section className="space-y-4">
              {/* Category Strip Header */}
              <div className="w-full bg-[#05070C] border-y border-slate-800 py-3 sm:py-4 px-4 text-center">
                <div className="inline-block px-6 sm:px-12 py-1.5 sm:py-2 border-2 border-amber-500 bg-black/80 rounded-sm shadow-md">
                  <span className="text-sm sm:text-base md:text-lg font-black italic tracking-widest text-white uppercase font-sans">
                    SHOP FOR BANGLES &amp; BRACELETS
                  </span>
                </div>
              </div>

              {/* 4-column Subcategory Visual Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {[
                  {
                    name: "SOLID 24K GOLD BANGLES",
                    cat: "Bangles & Bracelets",
                    sub: "Solid 24K Gold Bangles",
                    img: "photo4.jpg",
                  },
                  {
                    name: "DIAMOND TENNIS BRACELETS",
                    cat: "Bangles & Bracelets",
                    sub: "Diamond Tennis Bracelets",
                    img: "necklace.jpg",
                  },
                  {
                    name: "CUFF & LINK BRACELETS",
                    cat: "Bangles & Bracelets",
                    sub: "Cuff & Link Bracelets",
                    img: "jewelary1.jpg",
                  },
                  {
                    name: "HERITAGE KADA SETS",
                    cat: "Bangles & Bracelets",
                    sub: "All Bangles & Bracelets",
                    img: "earing.jpg",
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setActiveNavTab("category");
                      setSelectedCategory(item.cat);
                      setSelectedSubCategory(item.sub);
                      if (productSectionRef.current) {
                        productSectionRef.current.scrollIntoView({ behavior: "smooth" });
                      }
                    }}
                    className="relative aspect-[3/4] sm:aspect-[4/5] rounded-md overflow-hidden bg-slate-900 border border-slate-800 hover:border-amber-400 transition group cursor-pointer shadow-md"
                  >
                    <img
                      src={resolveAsset(item.img)}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    {/* Floating Rounded White Pill Label (Amazon Style) */}
                    <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-[210px] py-1.5 px-3 rounded-full bg-white hover:bg-slate-100 text-black text-[10px] sm:text-xs font-black tracking-wider uppercase text-center shadow-xl transition-all duration-200 group-hover:scale-105 select-none border border-black/10 truncate">
                      {item.name}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* -----------------------------------------------------------------
                CAROUSEL 3: HIGHEST CUSTOMER DEMAND (BEST SELLERS SLIDER)
            ----------------------------------------------------------------- */}
            <section className="space-y-4">
              <div className="flex items-end justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-amber-400">
                    Highest Customer Demand
                  </span>
                  <h3 className="text-lg sm:text-xl font-serif font-bold text-white tracking-tight">
                    {seller.company_name} Best Sellers
                  </h3>
                </div>

                {/* Left / Right Carousel Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollLeft(bestSellersRef, 300)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Previous Best Sellers"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRight(bestSellersRef, 300)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Next Best Sellers"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Best Sellers Horizontal Scroll Track */}
              <div
                ref={bestSellersRef}
                className="flex items-stretch gap-4 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2 -mx-4 px-4 sm:mx-0 sm:px-0"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {bestSellers.map((piece, idx) => {
                  const pieceSlug = getProductSlug(piece);
                  const badges = [
                    "#1 BEST SELLER",
                    "#2 TOP PICK",
                    "#3 COLLECTOR CHOICE",
                    "#4 TRENDING NOW",
                    "#5 ATELIER ICON",
                    "#6 NEW ARRIVAL",
                    "#7 BESPOKE HIT",
                    "#8 MASTER WORK",
                  ];

                  return (
                    <div
                      key={`bestseller-${piece.id}-${idx}`}
                      className="w-[220px] sm:w-[260px] md:w-[290px] shrink-0 snap-start group rounded-2xl overflow-hidden border border-slate-800 bg-[#0A0E17] hover:border-amber-500/50 transition-all duration-300 flex flex-col justify-between shadow-md select-none"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-[#07090F]">
                        <img
                          src={resolveAsset(piece.images?.[0])}
                          alt={piece.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = resolveAsset("necklace.jpg");
                          }}
                        />
                        <div className="absolute top-2 left-2 z-10">
                          <span className="inline-block px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-extrabold bg-amber-400 text-black shadow">
                            {badges[idx % badges.length]}
                          </span>
                        </div>
                        <Link
                          href={`/shop/${pieceSlug}/`}
                          className="absolute inset-0 z-0"
                          aria-label={`View ${piece.name}`}
                        />
                      </div>

                      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3">
                        <div className="space-y-1">
                          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                            {piece.specifications?.purity || "18K Solid Gold"}
                          </div>
                          <Link href={`/shop/${pieceSlug}/`}>
                            <h4 className="text-xs sm:text-sm font-semibold text-white hover:text-amber-300 transition line-clamp-2">
                              {piece.name}
                            </h4>
                          </Link>
                          <div className="flex items-center gap-1 text-[11px] text-amber-400">
                            <span>★ 4.9</span>
                            <span className="text-slate-500">(883)</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
                          <div>
                            <div className="text-sm sm:text-base font-extrabold text-white">
                              {formatPrice(piece.price)}
                            </div>
                            <div className="text-[10px] text-slate-500 line-through">
                              {formatPrice(Math.round(piece.price * 1.25))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleAddPiece(piece, e)}
                            className="py-1.5 px-2.5 sm:px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold transition flex items-center gap-1 cursor-pointer active:scale-95 shadow"
                          >
                            {addedId === piece.id ? (
                              <>
                                <Check size={12} />
                                <span className="hidden sm:inline">Added</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag size={12} />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* -----------------------------------------------------------------
                BRAND ASSURANCE & TRUST STRIP (HIGH-IMPACT LUXURY HIGHLIGHTED DESIGN)
            ----------------------------------------------------------------- */}
            <section className="space-y-3 pt-2 pb-2">
              <div className="flex items-center justify-center gap-2 text-center">
                <Sparkles size={13} className="text-amber-400" />
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em] text-amber-400">
                  GUARANTEED ATELIER STANDARDS &bull; IMMUTABLE TRUST
                </span>
                <Sparkles size={13} className="text-amber-400" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* Badge 1: 100% Purity Assay */}
                <div className="relative p-5 rounded-2xl bg-gradient-to-br from-[#121828] via-[#0E1422] to-[#080B13] border border-amber-500/35 hover:border-amber-400 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.7),0_0_20px_rgba(212,175,55,0.08)] hover:shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_30px_rgba(212,175,55,0.22)] hover:-translate-y-1 group overflow-hidden flex items-center gap-4">
                  <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent group-hover:via-amber-300 transition-all" />
                  <div className="absolute -top-10 -right-10 w-24 h-24 bg-amber-400/10 rounded-full blur-2xl group-hover:bg-amber-400/20 transition-all pointer-events-none" />

                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400/25 to-amber-600/10 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_18px_rgba(251,191,36,0.25)] group-hover:scale-110 transition-transform duration-300">
                    <Gem size={22} className="text-amber-300 drop-shadow" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white tracking-wide group-hover:text-amber-200 transition">
                      100% Purity Assay
                    </div>
                    <div className="text-xs text-amber-300/85 font-medium mt-0.5">
                      Swiss &amp; LBMA Certified
                    </div>
                  </div>
                </div>

                {/* Badge 2: Armored Handover */}
                <div className="relative p-5 rounded-2xl bg-gradient-to-br from-[#121828] via-[#0E1422] to-[#080B13] border border-amber-500/35 hover:border-amber-400 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.7),0_0_20px_rgba(212,175,55,0.08)] hover:shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_30px_rgba(212,175,55,0.22)] hover:-translate-y-1 group overflow-hidden flex items-center gap-4">
                  <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent group-hover:via-amber-300 transition-all" />
                  <div className="absolute -top-10 -right-10 w-24 h-24 bg-amber-400/10 rounded-full blur-2xl group-hover:bg-amber-400/20 transition-all pointer-events-none" />

                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400/25 to-amber-600/10 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_18px_rgba(251,191,36,0.25)] group-hover:scale-110 transition-transform duration-300">
                    <Truck size={22} className="text-amber-300 drop-shadow" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white tracking-wide group-hover:text-amber-200 transition">
                      Armored Handover
                    </div>
                    <div className="text-xs text-amber-300/85 font-medium mt-0.5">
                      100% Insured Delivery
                    </div>
                  </div>
                </div>

                {/* Badge 3: 14-Day Returns */}
                <div className="relative p-5 rounded-2xl bg-gradient-to-br from-[#121828] via-[#0E1422] to-[#080B13] border border-amber-500/35 hover:border-amber-400 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.7),0_0_20px_rgba(212,175,55,0.08)] hover:shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_30px_rgba(212,175,55,0.22)] hover:-translate-y-1 group overflow-hidden flex items-center gap-4">
                  <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent group-hover:via-amber-300 transition-all" />
                  <div className="absolute -top-10 -right-10 w-24 h-24 bg-amber-400/10 rounded-full blur-2xl group-hover:bg-amber-400/20 transition-all pointer-events-none" />

                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400/25 to-amber-600/10 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_18px_rgba(251,191,36,0.25)] group-hover:scale-110 transition-transform duration-300">
                    <RotateCcw size={22} className="text-amber-300 drop-shadow" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white tracking-wide group-hover:text-amber-200 transition">
                      14-Day Returns
                    </div>
                    <div className="text-xs text-amber-300/85 font-medium mt-0.5">
                      Escrow Protected Fund
                    </div>
                  </div>
                </div>

                {/* Badge 4: Pforzheim Guild */}
                <div className="relative p-5 rounded-2xl bg-gradient-to-br from-[#121828] via-[#0E1422] to-[#080B13] border border-amber-500/35 hover:border-amber-400 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.7),0_0_20px_rgba(212,175,55,0.08)] hover:shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_30px_rgba(212,175,55,0.22)] hover:-translate-y-1 group overflow-hidden flex items-center gap-4">
                  <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent group-hover:via-amber-300 transition-all" />
                  <div className="absolute -top-10 -right-10 w-24 h-24 bg-amber-400/10 rounded-full blur-2xl group-hover:bg-amber-400/20 transition-all pointer-events-none" />

                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400/25 to-amber-600/10 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_18px_rgba(251,191,36,0.25)] group-hover:scale-110 transition-transform duration-300">
                    <Award size={22} className="text-amber-300 drop-shadow" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white tracking-wide group-hover:text-amber-200 transition">
                      Pforzheim Guild
                    </div>
                    <div className="text-xs text-amber-300/85 font-medium mt-0.5">
                      Grandmaster Heritage 1892
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* VIEW 2: CATEGORY FILTERED HEADER (WHEN A SPECIFIC CATEGORY TAB IS CLICKED) */}
        {!isSearching && activeNavTab === "category" && (
          <div className="p-5 rounded-2xl bg-[#0A0E17] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight">
                  {selectedCategory}
                  {selectedSubCategory && (
                    <span className="text-amber-400 font-sans text-base font-normal ml-2">
                      • {selectedSubCategory}
                    </span>
                  )}
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-400/10 text-amber-300 border border-amber-400/30">
                  {filteredProducts.length} Pieces
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Showing authentic handcrafted {selectedCategory.toLowerCase()} from {seller.company_name}.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveNavTab("home");
                setSelectedCategory("all");
                setSelectedSubCategory(null);
              }}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <span>← Return to Brand Store Home</span>
            </button>
          </div>
        )}

        {/* -----------------------------------------------------------------
            COMPLETE CATALOG GRID WITH SORT & FILTER BAR
        ----------------------------------------------------------------- */}
        <div ref={productSectionRef} className="space-y-4 pt-2">
          {/* Filter & Sort Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#0A0E17] border border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                {isSearching
                  ? `Search Results for "${searchQuery}"`
                  : selectedCategory === "all"
                  ? "All Pieces in Store"
                  : selectedCategory}
                {selectedSubCategory && !isSearching && ` (${selectedSubCategory})`}
              </span>
              <span className="text-xs text-slate-500">
                (Showing {Math.min(visibleCount, filteredProducts.length)} of {filteredProducts.length} pieces)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort products"
                className="py-1.5 px-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:border-amber-400 outline-none cursor-pointer"
              >
                <option value="featured">Featured Pieces</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 px-4 rounded-2xl bg-[#0A0E17]/60 border border-slate-800">
              <ShoppingBag size={32} className="mx-auto text-slate-600 mb-3" />
              <h3 className="text-base font-bold text-white">No Pieces Found</h3>
              <p className="text-xs text-slate-400 mt-1">
                No jewellery found matching your filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSelectedSubCategory(null);
                  setSearchQuery("");
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold transition cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                {filteredProducts.slice(0, visibleCount).map((piece) => {
                  const pieceSlug = getProductSlug(piece);

                  return (
                    <div
                      key={piece.id}
                      className="group rounded-2xl overflow-hidden border border-slate-800 bg-[#0A0E17] hover:border-amber-500/50 transition-all duration-300 flex flex-col justify-between shadow-md"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-[#07090F]">
                        <img
                          src={resolveAsset(piece.images?.[0])}
                          alt={piece.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = resolveAsset("jewelary1.jpg");
                          }}
                        />

                        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
                          {piece.isTryOn && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold bg-amber-500 text-black shadow">
                              <Camera size={10} />
                              <span>Try On</span>
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/shop/${pieceSlug}/`}
                          className="absolute inset-0 z-0"
                          aria-label={`View ${piece.name}`}
                        />
                      </div>

                      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3">
                        <div className="space-y-1">
                          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                            {seller.company_name}
                          </div>

                          <Link href={`/shop/${pieceSlug}/`}>
                            <h4 className="text-xs sm:text-sm font-semibold text-white hover:text-amber-300 transition line-clamp-2">
                              {piece.name}
                            </h4>
                          </Link>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <span className="text-amber-400">★ 4.9</span>
                            <span>(883)</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800/80 space-y-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-sm sm:text-base font-extrabold text-white">
                              {formatPrice(piece.price)}
                            </span>
                            <span className="text-[10px] sm:text-xs text-slate-500 line-through">
                              {formatPrice(Math.round(piece.price * 1.25))}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleAddPiece(piece, e)}
                            className="w-full py-1.5 sm:py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow active:scale-98"
                          >
                            {addedId === piece.id ? (
                              <>
                                <Check size={13} />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag size={13} />
                                <span>Add to Bag</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Centered Pagination Controls: Load More (Next 12) & Show Less */}
              {filteredProducts.length > 12 && (
                <div className="pt-8 pb-4 flex flex-col items-center justify-center space-y-3">
                  {/* Visual Progress Counter */}
                  <div className="text-xs text-slate-400 font-semibold tracking-wide">
                    Showing{" "}
                    <span className="text-white font-bold">
                      {Math.min(visibleCount, filteredProducts.length)}
                    </span>{" "}
                    of{" "}
                    <span className="text-amber-400 font-bold">
                      {filteredProducts.length}
                    </span>{" "}
                    Pieces
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {/* Load More Button (Clean bold typographic button without chevron icon per user feedback) */}
                    {visibleCount < filteredProducts.length && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsLoadingMore(true);
                          setTimeout(() => {
                            setVisibleCount((prev) => prev + 12);
                            setIsLoadingMore(false);
                          }, 200);
                        }}
                        disabled={isLoadingMore}
                        className="px-8 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-[0_4px_20px_rgba(251,191,36,0.25)] hover:shadow-[0_6px_28px_rgba(251,191,36,0.4)] active:scale-95 flex items-center justify-center gap-2"
                      >
                        {isLoadingMore ? (
                          <>
                            <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                            <span>Loading Next 12...</span>
                          </>
                        ) : (
                          <span>
                            Load More Pieces ({Math.min(12, filteredProducts.length - visibleCount)} More)
                          </span>
                        )}
                      </button>
                    )}

                    {/* Show Less Button (active when more than 12 are loaded) */}
                    {visibleCount > 12 && (
                      <button
                        type="button"
                        onClick={() => {
                          setVisibleCount(12);
                          if (productSectionRef.current) {
                            productSectionRef.current.scrollIntoView({ behavior: "smooth" });
                          }
                        }}
                        className="px-6 py-3 rounded-full bg-[#0D131F] hover:bg-[#131B2C] text-slate-200 hover:text-white border border-slate-700 hover:border-slate-500 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer shadow active:scale-95 flex items-center justify-center gap-2"
                      >
                        <span>Show Less</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* -----------------------------------------------------------------
            CAROUSEL 4: VERIFIED CUSTOMER REVIEWS TESTIMONIAL SLIDER
        ----------------------------------------------------------------- */}
        {!isSearching && activeNavTab === "home" && (
          <section className="space-y-6 pt-6 border-t border-slate-800">
            {/* Header Box with Average Rating & Carousel Controls */}
            <div className="p-5 sm:p-6 rounded-3xl bg-[#0A0E17] border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="text-3xl sm:text-4xl font-extrabold text-white">
                  {seller.rating ? Number(seller.rating).toFixed(2) : "4.96"}
                </div>
                <div>
                  <div className="flex items-center gap-1 text-amber-400 text-sm">{"★".repeat(5)}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Based on {seller.review_count || 312} verified collector reviews
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl font-bold">
                  <CheckCircle2 size={14} />
                  <span>100% Verified Reviews</span>
                </div>

                {/* Left / Right Carousel Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollLeft(reviewsRef, 380)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Previous Testimonials"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRight(reviewsRef, 380)}
                    className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 hover:border-amber-400 transition cursor-pointer active:scale-90 shadow-md"
                    aria-label="Next Testimonials"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Testimonials Horizontal Scroll Track */}
            <div
              ref={reviewsRef}
              className="flex items-stretch gap-4 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2 -mx-4 px-4 sm:mx-0 sm:px-0"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {customerReviews.map((rev, idx) => (
                <div
                  key={`rev-${idx}`}
                  className="w-[280px] sm:w-[350px] md:w-[400px] shrink-0 snap-start p-5 rounded-2xl bg-[#0A0E17] border border-slate-800/80 flex flex-col justify-between space-y-3 shadow-md select-none hover:border-slate-700 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5 text-amber-400 text-xs">
                        {"★".repeat(rev.rating)}
                      </div>
                      <span className="text-[10px] text-slate-500">{rev.time}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed italic line-clamp-4">
                      &ldquo;{rev.text}&rdquo;
                    </p>
                  </div>
                  <div className="text-xs font-bold text-white pt-2 border-t border-slate-800/60 flex items-center justify-between">
                    <span>{rev.author}</span>
                    <span className="text-[11px] font-normal text-slate-400">{rev.location}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    )}

      {/* =========================================================================
          5. AMAZON BRAND STORE RIGHT-SIDE SLIDE-OVER DRAWER (MORE MENU)
      ========================================================================= */}
      {/* Backdrop Overlay */}
      {sideDrawerOpen && (
        <div
          onClick={() => {
            setSideDrawerOpen(false);
            setDrawerActiveCategory(null);
          }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Drawer Panel */}
      <aside
        className={`fixed top-0 right-0 h-full w-80 sm:w-96 bg-[#0B0F19] border-l border-slate-800 shadow-2xl z-[10000] flex flex-col text-slate-100 transition-transform duration-300 ease-in-out ${
          sideDrawerOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
        aria-label="Store Navigation Drawer"
      >
        {/* TOP BAR: BACK TO STORE (EXACT AMAZON HEADER) */}
        <button
          type="button"
          onClick={() => {
            setSideDrawerOpen(false);
            setDrawerActiveCategory(null);
          }}
          className="w-full px-5 py-4 border-b border-slate-800 bg-[#0E1524] hover:bg-[#141E34] text-cyan-300 hover:text-cyan-200 text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 transition cursor-pointer text-left"
        >
          <ChevronLeft size={16} className="text-cyan-400" />
          <span>BACK TO STORE</span>
        </button>

        {/* DRAWER CONTENT */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 no-scrollbar">
          {drawerActiveCategory === null ? (
            /* LEVEL 1: HOME & ALL STORE CATEGORIES */
            <div className="py-2">
              {/* Home */}
              <button
                type="button"
                onClick={() => {
                  setActiveNavTab("home");
                  setSelectedCategory("all");
                  setSelectedSubCategory(null);
                  setSideDrawerOpen(false);
                }}
                className={`w-full px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-left transition flex items-center justify-between cursor-pointer ${
                  activeNavTab === "home" && selectedCategory === "all"
                    ? "text-amber-300 bg-amber-400/10 font-extrabold"
                    : "text-slate-200 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                <span>Home</span>
              </button>

              {/* All Categories in Store */}
              {allCategories.map((cat) => {
                const subItems = CATEGORY_SUBMENUS[cat] || [];
                const hasSubs = subItems.length > 0;
                const isCatActive = selectedCategory === cat;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      if (hasSubs) {
                        setDrawerActiveCategory(cat);
                      } else {
                        setActiveNavTab("category");
                        setSelectedCategory(cat);
                        setSelectedSubCategory(null);
                        setSideDrawerOpen(false);
                      }
                    }}
                    className={`w-full px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-left transition flex items-center justify-between cursor-pointer border-t border-slate-800/40 ${
                      isCatActive
                        ? "text-amber-300 bg-amber-400/10 font-bold"
                        : "text-slate-200 hover:text-white hover:bg-slate-800/50"
                    }`}
                  >
                    <span>{cat}</span>
                    {hasSubs && (
                      <ChevronRight size={16} className="text-slate-400 shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            /* LEVEL 2: DRILL-DOWN SUBMENU FOR SELECTED CATEGORY */
            <div>
              {/* Submenu Header with Back to Main Menu */}
              <button
                type="button"
                onClick={() => setDrawerActiveCategory(null)}
                className="w-full px-6 py-3 border-b border-slate-800 bg-[#080B12] hover:bg-slate-900 text-slate-400 hover:text-white text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
              >
                <ChevronLeft size={14} className="text-amber-400" />
                <span>MAIN MENU</span>
              </button>

              <div className="px-6 py-3.5 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
                <h4 className="text-xs font-serif font-bold text-amber-300 uppercase tracking-wider">
                  {drawerActiveCategory}
                </h4>
                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-sans font-semibold">
                  {(CATEGORY_SUBMENUS[drawerActiveCategory] || []).length} Collections
                </span>
              </div>

              <div className="py-2">
                {/* All in Category Option */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveNavTab("category");
                    setSelectedCategory(drawerActiveCategory);
                    setSelectedSubCategory(null);
                    setSideDrawerOpen(false);
                  }}
                  className={`w-full px-6 py-3 text-xs font-semibold text-left transition flex items-center justify-between cursor-pointer ${
                    selectedCategory === drawerActiveCategory && !selectedSubCategory
                      ? "text-amber-300 bg-amber-400/10 font-bold"
                      : "text-slate-200 hover:text-white hover:bg-slate-800/50"
                  }`}
                >
                  <span>All {drawerActiveCategory}</span>
                </button>

                {/* Sub-Items */}
                {(CATEGORY_SUBMENUS[drawerActiveCategory] || []).map((subItem) => {
                  const isSubActive = selectedSubCategory === subItem;
                  return (
                    <button
                      key={subItem}
                      type="button"
                      onClick={() => {
                        setActiveNavTab("category");
                        setSelectedCategory(drawerActiveCategory);
                        setSelectedSubCategory(
                          subItem === `All ${drawerActiveCategory}` || subItem.startsWith("All ")
                            ? null
                            : subItem
                        );
                        setSideDrawerOpen(false);
                      }}
                      className={`w-full px-6 py-3 text-xs font-medium text-left transition flex items-center justify-between cursor-pointer border-t border-slate-800/40 ${
                        isSubActive
                          ? "text-amber-300 bg-amber-400/10 font-bold"
                          : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                      }`}
                    >
                      <span>{subItem}</span>
                      {isSubActive && <Check size={14} className="text-amber-400 shrink-0 ml-2" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* =========================================================================
          SHARE POPUP MODAL (AMAZON BRAND STORE / OS STYLE)
      ========================================================================= */}
      {shareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share Store"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          {/* Backdrop click dismiss */}
          <div
            className="absolute inset-0"
            onClick={() => setShareModalOpen(false)}
          />

          <div className="relative w-full max-w-[390px] bg-[#0E1424] border border-slate-700/80 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_30px_rgba(212,175,55,0.15)] overflow-hidden z-10 transition-all">
            {/* Modal Header */}
            <div className="relative px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
              <span className="w-6" /> {/* spacer for balance */}
              <h3 className="text-sm font-bold text-white tracking-wide text-center">
                Share
              </h3>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
                aria-label="Close share popup"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Top URL Box with Link Icon and Copy Button */}
              <div className="p-3 rounded-xl bg-[#070A11] border border-slate-800 flex items-center justify-between gap-3 shadow-inner">
                <div className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0">
                  <Link2 size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">
                    {shareHostname || "neos7gold.com"}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate font-mono mt-0.5">
                    {shareUrl || (typeof window !== "undefined" ? window.location.href : "")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const urlToCopy = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(urlToCopy);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                    copiedLink
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/50"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-500"
                  }`}
                  title="Copy Link to Clipboard"
                >
                  {copiedLink ? (
                    <>
                      <Check size={13} className="text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* Divider */}
              <div className="border-t border-slate-800/80" />

              {/* Share Target Apps Grid */}
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Share directly
                </span>
                <div className="grid grid-cols-4 gap-2.5 sm:gap-3 text-center">
                  {/* WhatsApp */}
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      `Discover ${seller.company_name} on NEOS7 Fine Jewellery: ${
                        shareUrl || (typeof window !== "undefined" ? window.location.href : "")
                      }`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#25D366] flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform">
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                      </svg>
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      WhatsApp
                    </span>
                  </a>

                  {/* Facebook */}
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                      shareUrl || (typeof window !== "undefined" ? window.location.href : "")
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#1877F2] flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform">
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      Facebook
                    </span>
                  </a>

                  {/* Twitter / X */}
                  <a
                    href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                      shareUrl || (typeof window !== "undefined" ? window.location.href : "")
                    )}&text=${encodeURIComponent(`Check out ${seller.company_name} on NEOS7 Gold:`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-black border border-slate-700 flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform">
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      Twitter (X)
                    </span>
                  </a>

                  {/* LinkedIn */}
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                      shareUrl || (typeof window !== "undefined" ? window.location.href : "")
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#0A66C2] flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform">
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      LinkedIn
                    </span>
                  </a>

                  {/* Gmail / Email */}
                  <a
                    href={`mailto:?subject=${encodeURIComponent(
                      `${seller.company_name} - NEOS7 Gold Atelier`
                    )}&body=${encodeURIComponent(
                      `Explore authentic fine gold and certified solitaires from ${seller.company_name}:\n${
                        shareUrl || (typeof window !== "undefined" ? window.location.href : "")
                      }`
                    )}`}
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#EA4335] flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform">
                      <Mail size={18} />
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      Gmail
                    </span>
                  </a>

                  {/* Telegram */}
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(
                      shareUrl || (typeof window !== "undefined" ? window.location.href : "")
                    )}&text=${encodeURIComponent(`Discover ${seller.company_name} on NEOS7 Gold`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#0088cc] flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform">
                      <Send size={17} className="translate-x-0.5" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      Telegram
                    </span>
                  </a>

                  {/* Device / Native Share */}
                  <button
                    type="button"
                    onClick={() => {
                      const urlToShare = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
                      if (typeof navigator !== "undefined" && navigator.share) {
                        navigator
                          .share({
                            title: `${seller.company_name} | NEOS7 Gold`,
                            text: `Explore fine gold & diamonds from ${seller.company_name}`,
                            url: urlToShare,
                          })
                          .catch(() => {});
                      } else if (navigator.clipboard) {
                        navigator.clipboard.writeText(urlToShare);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black shadow-md group-hover:scale-110 transition-transform">
                      <Smartphone size={18} />
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      Device
                    </span>
                  </button>

                  {/* Copy Link Button Tile */}
                  <button
                    type="button"
                    onClick={() => {
                      const urlToCopy = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(urlToCopy);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-800/60 transition group cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 shadow-md group-hover:scale-110 transition-transform">
                      {copiedLink ? <Check size={18} className="text-emerald-400" /> : <Copy size={18} />}
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 group-hover:text-white truncate w-full">
                      {copiedLink ? "Copied!" : "Copy Link"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
