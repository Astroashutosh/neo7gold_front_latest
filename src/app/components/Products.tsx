"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  Heart,
  ShoppingBag,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  LayoutGrid,
  Grid3X3,
  Truck,
  Flame,
  Camera,
} from "lucide-react";
import {
  products as fallbackProducts,
  type Product,
} from "../shop/data/products";
import { mapApiProduct, PRODUCTS_API_URL, getProductSlug } from "../shop/data/api";
import { isTryOnSupported } from "../shop/data/tryon";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useSettings } from "@/context/SettingsContext";

type ProductsProps = {
  activeCategory?: string;
};

// CaratLane-Style Categories
const CATEGORIES = [
  { label: "All Pieces", value: "All Pieces" },
  { label: "Rings & Solitaires", value: "Rings" },
  { label: "Necklaces & Pendants", value: "Necklaces" },
  { label: "Bracelets & Bangles", value: "Bracelets" },
  { label: "Earrings & Studs", value: "Earrings" },
  { label: "Bullion & Coins", value: "Bullion" },
  { label: "High Jewellery", value: "Fine Jewelry" },
];

// Metal Color Swatches (CaratLane signature)
const METAL_COLORS = [
  { label: "All Metals", value: "all", hex: "conic-gradient(from 180deg, #e5c158, #ffffff, #e8a87c, #e5c158)" },
  { label: "Yellow Gold", value: "yellow", hex: "#e5c158" },
  { label: "Rose Gold", value: "rose", hex: "#e8a87c" },
  { label: "White Gold", value: "white", hex: "#f0f0f2" },
  { label: "Platinum", value: "platinum", hex: "#d1d5db" },
];

const PURITY_OPTIONS = [
  { label: "All Purity", value: "all" },
  { label: "24K (99.9% Pure Gold)", value: "24k" },
  { label: "22K (91.6% Sovereign)", value: "22k" },
  { label: "18K (75.0% Fine Gold)", value: "18k" },
  { label: "14K Gold", value: "14k" },
];

const PRICE_BRACKETS = [
  { label: "All Prices", min: null, max: null },
  { label: "Under €1,000", min: 0, max: 1000 },
  { label: "€1,000 - €3,000", min: 1000, max: 3000 },
  { label: "€3,000 - €6,000", min: 3000, max: 6000 },
  { label: "€6,000 & Above", min: 6000, max: null },
];

const SORT_OPTIONS = [
  { label: "Popular & Featured", value: "featured" },
  { label: "Latest Arrivals", value: "newest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Customer Rating", value: "rating" },
];

function categoryKey(value?: string): string {
  const text = String(value || "").toLowerCase();
  if (text.includes("ring") || text.includes("solitaire")) return "rings";
  if (
    text.includes("necklace") ||
    text.includes("chain") ||
    text.includes("pendant") ||
    text.includes("choker")
  ) {
    return "necklaces";
  }
  if (
    text.includes("bracelet") ||
    text.includes("bangle") ||
    text.includes("tennis")
  ) {
    return "bracelets";
  }
  if (
    text.includes("earring") ||
    text.includes("jhumka") ||
    text.includes("stud")
  ) {
    return "earrings";
  }
  if (
    text.includes("bullion") ||
    text.includes("gold bar") ||
    text.includes("valcambi") ||
    text.includes("coin")
  ) {
    return "bullion";
  }
  if (text.includes("fine jewelry") || text.includes("fine jewellery")) {
    return "fine-jewelry";
  }
  return text;
}

function matchesCategory(productCategory: string, currentCategory: string) {
  if (currentCategory === "All Pieces") return true;
  return (
    productCategory.toLowerCase() === currentCategory.toLowerCase() ||
    categoryKey(productCategory) === categoryKey(currentCategory)
  );
}

const ITEMS_PER_PAGE = 12;

export default function Products({
  activeCategory: propCategory = "All Pieces",
}: ProductsProps) {
  const router = useRouter();
  const { formatPrice } = useSettings();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  // Catalog State
  const [catalog, setCatalog] = useState<Product[]>(fallbackProducts);
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState(propCategory);
  const [selectedMetalColor, setSelectedMetalColor] = useState("all");
  const [selectedPurity, setSelectedPurity] = useState("all");
  const [selectedPriceBracket, setSelectedPriceBracket] = useState<number>(0);
  const [customMinPrice, setCustomMinPrice] = useState("");
  const [customMaxPrice, setCustomMaxPrice] = useState("");
  const [readyToShipOnly, setReadyToShipOnly] = useState(false);
  const [tryOnOnly, setTryOnOnly] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  // Sync URL search params on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    const tryonParam = q.get("tryon") || q.get("try_on");
    if (tryonParam === "1" || tryonParam === "true") {
      setTryOnOnly(true);
    }
    const searchParam = q.get("search");
    if (searchParam) {
      setSearchQuery(searchParam);
    }
    const catParam = q.get("category");
    if (catParam) {
      setSelectedCategory(catParam);
    }
  }, []);

  // View Layout: 3-column vs 4-column on desktop
  const [gridColumns, setGridColumns] = useState<3 | 4>(3);

  // Mobile Filters Drawer
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Toast State
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    link?: string;
    linkText?: string;
  } | null>(null);

  // Sync prop category
  useEffect(() => {
    if (propCategory) {
      setSelectedCategory(propCategory);
      setCurrentPage(1);
    }
  }, [propCategory]);

  // Fetch API Catalog
  useEffect(() => {
    let active = true;
    setLoading(true);

    fetch(PRODUCTS_API_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        const list = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload)
            ? payload
            : [];
        if (active && list.length) {
          setCatalog(list.map(mapApiProduct));
        }
      })
      .catch(() => { })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Collect unique ateliers
  const uniqueSellers = useMemo(() => {
    const set = new Set<string>();
    catalog.forEach((p) => {
      if (p.seller && p.seller.trim()) set.add(p.seller.trim());
    });
    return Array.from(set);
  }, [catalog]);

  // Filter & Sort Pipeline
  const filteredProducts = useMemo(() => {
    let result = catalog.filter((product) => {
      // Never show auction lots in the retail shop catalog (dedicated /auctions page)
      if (
        product.saleType === "auction" ||
        product.productType === "auction" ||
        product.category?.toLowerCase() === "auctions" ||
        product.category?.toLowerCase() === "auction"
      ) {
        return false;
      }

      // Category
      if (!matchesCategory(product.category, selectedCategory)) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const haystack = `${product.name} ${product.sku} ${product.category} ${product.description || ""
          } ${product.seller || ""} ${product.specifications?.gemstone || ""} ${product.specifications?.purity || ""
          }`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      // Metal Color
      if (selectedMetalColor !== "all") {
        const text = `${product.name} ${product.description || ""} ${product.specifications?.color || ""
          }`.toLowerCase();
        if (!text.includes(selectedMetalColor.toLowerCase())) {
          return false;
        }
      }

      // Purity
      if (selectedPurity !== "all") {
        const purityText = `${product.name} ${product.description || ""} ${product.specifications?.purity || ""
          }`.toLowerCase();
        if (!purityText.includes(selectedPurity.toLowerCase())) {
          return false;
        }
      }

      // Ready to ship (In Stock)
      if (readyToShipOnly) {
        const inStock =
          product.availability?.toLowerCase().includes("in stock") ||
          product.availability?.toLowerCase().includes("ready");
        if (!inStock) return false;
      }

      // Virtual Try-On Only Filter
      if (tryOnOnly) {
        const hasTryOn =
          Boolean((product as any).isTryOn) ||
          Boolean((product as any).is_try_on) ||
          Boolean((product as any).tryOnType) ||
          Boolean((product as any).try_on_type) ||
          isTryOnSupported(product);
        if (!hasTryOn) return false;
      }

      // Seller
      if (selectedSeller !== "all" && product.seller !== selectedSeller) {
        return false;
      }

      // Price Range Bracket
      if (selectedPriceBracket > 0) {
        const bracket = PRICE_BRACKETS[selectedPriceBracket];
        if (bracket.min !== null && product.price < bracket.min) return false;
        if (bracket.max !== null && product.price > bracket.max) return false;
      }

      // Custom Price Range
      const min = Number(customMinPrice);
      const max = Number(customMaxPrice);
      if (!isNaN(min) && min > 0 && product.price < min) return false;
      if (!isNaN(max) && max > 0 && product.price > max) return false;

      return true;
    });

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case "price_asc":
          return a.price - b.price;
        case "price_desc":
          return b.price - a.price;
        case "newest":
          return String(b.id).localeCompare(String(a.id));
        case "rating":
          return (b.rating || 0) - (a.rating || 0);
        case "featured":
        default:
          return 0;
      }
    });

    return result;
  }, [
    catalog,
    selectedCategory,
    searchQuery,
    selectedMetalColor,
    selectedPurity,
    readyToShipOnly,
    selectedSeller,
    selectedPriceBracket,
    customMinPrice,
    customMaxPrice,
    sortBy,
  ]);

  // Pagination calculation
  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    document.getElementById("products-section")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    const url = new URL(window.location.href);
    if (category === "All Pieces") {
      url.searchParams.delete("category");
    } else {
      url.searchParams.set("category", category);
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };

  const handleResetFilters = () => {
    setSelectedCategory("All Pieces");
    setSelectedMetalColor("all");
    setSelectedPurity("all");
    setSelectedPriceBracket(0);
    setCustomMinPrice("");
    setCustomMaxPrice("");
    setReadyToShipOnly(false);
    setTryOnOnly(false);
    setSelectedSeller("all");
    setSearchQuery("");
    setSortBy("featured");
    setCurrentPage(1);
    setMobileFilterOpen(false);
  };

  const showToast = (text: string, link?: string, linkText?: string) => {
    setToastMessage({ text, link, linkText });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleQuickAddToCart = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    e.preventDefault();

    addToCart(
      {
        id: product.id,
        name: product.name,
        slug: getProductSlug(product),
        sku: product.sku,
        price: product.price,
        vatRate: Number((product as any).vat_rate ?? (product as any).vatRate ?? 0),
        image: product.images[0] || "",
        quantity: 1,
        goldWeight: product.specifications?.weight,
        purity: product.specifications?.purity,
        seller: product.seller,
        category: product.category,
      },
      1
    );

    showToast(
      `Added "${product.name}" to your Bag`,
      "/shop/cart/",
      "View Bag"
    );
  };

  const handleToggleWishlist = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    e.preventDefault();

    const slug = getProductSlug(product);
    const inWishlist = isInWishlist(slug || product.id);

    toggleWishlist({
      id: product.id,
      name: product.name,
      slug,
      sku: product.sku,
      price: product.price,
      image: product.images[0] || "",
      goldWeight: product.specifications?.weight,
      purity: product.specifications?.purity,
      seller: product.seller,
      category: product.category,
      availability: product.availability,
    });

    if (inWishlist) {
      showToast(`Removed from your Wishlist`);
    } else {
      showToast(
        `Saved to your Wishlist`,
        "/dashboard/customer/wishlist/",
        "View Collection"
      );
    }
  };

  const activeFiltersCount = [
    selectedCategory !== "All Pieces",
    selectedMetalColor !== "all",
    selectedPurity !== "all",
    selectedPriceBracket > 0,
    Boolean(customMinPrice || customMaxPrice),
    readyToShipOnly,
    tryOnOnly,
    selectedSeller !== "all",
    Boolean(searchQuery.trim()),
  ].filter(Boolean).length;

  return (
    <div className="caratlane-plp-wrapper">
      {/* =========================================================
          TOAST FEEDBACK
      ========================================================= */}
      {toastMessage && (
        <div className="luxury-toast-notification">
          <div className="toast-sparkle">✦</div>
          <div className="toast-body">
            <span>{toastMessage.text}</span>
            {toastMessage.link && (
              <Link href={toastMessage.link} className="toast-link">
                {toastMessage.linkText || "View"} →
              </Link>
            )}
          </div>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToastMessage(null)}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* =========================================================
          TOP BREADCRUMBS & CATALOG TITLE HEADER (CARATLANE STYLE)
      ========================================================= */}
      <div className="caratlane-header-section">
        <nav className="caratlane-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span className="breadcrumb-sep">/</span>
          <Link href="/shop/">Fine Jewellery</Link>
          <span className="breadcrumb-sep">/</span>
          <span className="current-crumb">{selectedCategory}</span>
        </nav>

        <div className="caratlane-title-row">
          <div>
            <h1 className="caratlane-title">
              {selectedCategory === "All Pieces"
                ? "Solitaire & Fine Jewellery"
                : `${selectedCategory} Collection`}
            </h1>
            <p className="caratlane-subtitle">
              Showing <strong>{totalItems} Designs</strong> crafted in certified
              high-purity gold and certified diamonds.
            </p>
          </div>

          {/* QUICK SEARCH IN HEADER */}
          <div className="caratlane-search-bar">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by piece, solitaire, karat, SKU..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="search-clear"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* HORIZONTAL CATEGORY CHIPS CAROUSEL */}
        <div className="caratlane-category-pills">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              className={`cat-pill ${selectedCategory === cat.value ? "active" : ""
                }`}
              onClick={() => handleCategorySelect(cat.value)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* =========================================================
          MAIN 2-COLUMN LAYOUT: STICKY SIDEBAR + PRODUCT GRID
      ========================================================= */}
      <div className="caratlane-main-layout">
        {/* =========================================================
            LEFT COLUMN: STICKY FACETED FILTERS SIDEBAR
        ========================================================= */}
        <aside className="caratlane-sidebar">
          <div className="sidebar-header">
            <div className="sidebar-title">
              <SlidersHorizontal size={16} />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="sidebar-badge">{activeFiltersCount}</span>
              )}
            </div>
            {activeFiltersCount > 0 && (
              <button
                type="button"
                className="clear-all-link"
                onClick={handleResetFilters}
              >
                Clear All
              </button>
            )}
          </div>

          <div className="sidebar-content">
            {/* FAST DELIVERY / READY TO SHIP TOGGLE */}
            <div className="sidebar-filter-block ready-ship-block">
              <label className="toggle-switch-label">
                <div className="toggle-info">
                  <span className="toggle-title">
                    <Truck size={14} className="truck-icon" />
                    Ready to Ship
                  </span>
                  <span className="toggle-desc">Dispatch in 24 hours</span>
                </div>
                <input
                  type="checkbox"
                  checked={readyToShipOnly}
                  onChange={(e) => {
                    setReadyToShipOnly(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="toggle-checkbox"
                />
                <span className="toggle-slider" />
              </label>
            </div>

            {/* VIRTUAL TRY-ON AR FILTER TOGGLE */}
            <div className="sidebar-filter-block ready-ship-block" style={{ borderLeft: tryOnOnly ? "3px solid #d4af37" : undefined }}>
              <label className="toggle-switch-label">
                <div className="toggle-info">
                  <span className="toggle-title" style={{ color: tryOnOnly ? "#f3de8a" : undefined }}>
                    <Camera size={14} className="text-amber-400" />
                    Virtual Try-On
                  </span>
                  <span className="toggle-desc">AR live camera fitting</span>
                </div>
                <input
                  type="checkbox"
                  checked={tryOnOnly}
                  onChange={(e) => {
                    setTryOnOnly(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="toggle-checkbox"
                />
                <span className="toggle-slider" />
              </label>
            </div>

            {/* METAL COLOR (SWATCHES - CARATLANE SIGNATURE) */}
            <div className="sidebar-filter-block">
              <h3 className="filter-heading">Metal Colour</h3>
              <div className="metal-swatches-grid">
                {METAL_COLORS.map((metal) => (
                  <button
                    key={metal.value}
                    type="button"
                    className={`metal-swatch-item ${selectedMetalColor === metal.value ? "active" : ""
                      }`}
                    onClick={() => {
                      setSelectedMetalColor(metal.value);
                      setCurrentPage(1);
                    }}
                    title={metal.label}
                  >
                    <span
                      className="swatch-circle"
                      style={{ background: metal.hex }}
                    />
                    <span className="swatch-label">{metal.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* PRICE BRACKET */}
            <div className="sidebar-filter-block">
              <h3 className="filter-heading">Price Range</h3>
              <div className="price-brackets-list">
                {PRICE_BRACKETS.map((bracket, idx) => (
                  <label key={bracket.label} className="price-bracket-radio">
                    <input
                      type="radio"
                      name="price_bracket"
                      checked={selectedPriceBracket === idx}
                      onChange={() => {
                        setSelectedPriceBracket(idx);
                        setCustomMinPrice("");
                        setCustomMaxPrice("");
                        setCurrentPage(1);
                      }}
                    />
                    <span className="radio-custom" />
                    <span className="bracket-label">{bracket.label}</span>
                  </label>
                ))}
              </div>

              {/* CUSTOM MIN / MAX INPUTS */}
              <div className="custom-price-inputs">
                <input
                  type="number"
                  placeholder="Min ($)"
                  value={customMinPrice}
                  onChange={(e) => {
                    setCustomMinPrice(e.target.value);
                    setSelectedPriceBracket(0);
                    setCurrentPage(1);
                  }}
                />
                <span className="price-dash">—</span>
                <input
                  type="number"
                  placeholder="Max ($)"
                  value={customMaxPrice}
                  onChange={(e) => {
                    setCustomMaxPrice(e.target.value);
                    setSelectedPriceBracket(0);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            {/* GOLD PURITY */}
            <div className="sidebar-filter-block">
              <h3 className="filter-heading">Gold Purity</h3>
              <div className="purity-pills-wrap">
                {PURITY_OPTIONS.map((purity) => (
                  <button
                    key={purity.value}
                    type="button"
                    className={`purity-pill ${selectedPurity === purity.value ? "active" : ""
                      }`}
                    onClick={() => {
                      setSelectedPurity(purity.value);
                      setCurrentPage(1);
                    }}
                  >
                    {purity.label}
                  </button>
                ))}
              </div>
            </div>

            {/* CERTIFIED ATELIER / SELLER */}
            {uniqueSellers.length > 1 && (
              <div className="sidebar-filter-block">
                <h3 className="filter-heading">Certified Maison</h3>
                <div className="seller-list">
                  <label className="price-bracket-radio">
                    <input
                      type="radio"
                      name="seller_select"
                      checked={selectedSeller === "all"}
                      onChange={() => {
                        setSelectedSeller("all");
                        setCurrentPage(1);
                      }}
                    />
                    <span className="radio-custom" />
                    <span className="bracket-label">All Certified Maisons</span>
                  </label>
                  {uniqueSellers.map((s) => (
                    <label key={s} className="price-bracket-radio">
                      <input
                        type="radio"
                        name="seller_select"
                        checked={selectedSeller === s}
                        onChange={() => {
                          setSelectedSeller(s);
                          setCurrentPage(1);
                        }}
                      />
                      <span className="radio-custom" />
                      <span className="bracket-label">{s}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* =========================================================
            RIGHT COLUMN: PRODUCT CATALOG FEED
        ========================================================= */}
        <div className="caratlane-feed">
          {/* SUB-BAR: ACTIVE FILTERS + SORT + GRID DENSITY TOGGLE */}
          <div className="caratlane-feed-toolbar">
            {/* ACTIVE FILTER CHIPS */}
            <div className="active-chips-area">
              {activeFiltersCount > 0 ? (
                <>
                  <span className="chips-label">Filters:</span>
                  {selectedCategory !== "All Pieces" && (
                    <span className="chip-tag">
                      {selectedCategory}
                      <button onClick={() => handleCategorySelect("All Pieces")}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {selectedMetalColor !== "all" && (
                    <span className="chip-tag">
                      Metal: {selectedMetalColor}
                      <button onClick={() => setSelectedMetalColor("all")}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {selectedPurity !== "all" && (
                    <span className="chip-tag">
                      {selectedPurity.toUpperCase()}
                      <button onClick={() => setSelectedPurity("all")}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {selectedPriceBracket > 0 && (
                    <span className="chip-tag">
                      {PRICE_BRACKETS[selectedPriceBracket].label}
                      <button onClick={() => setSelectedPriceBracket(0)}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {(customMinPrice || customMaxPrice) && (
                    <span className="chip-tag">
                      ${customMinPrice || 0} – ${customMaxPrice || "Max"}
                      <button
                        onClick={() => {
                          setCustomMinPrice("");
                          setCustomMaxPrice("");
                        }}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {readyToShipOnly && (
                    <span className="chip-tag">
                      ⚡ Ready to Ship
                      <button onClick={() => setReadyToShipOnly(false)}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {tryOnOnly && (
                    <span
                      className="chip-tag"
                      style={{
                        borderColor: "rgba(212, 175, 55, 0.4)",
                        color: "#f3de8a",
                        background: "rgba(212, 175, 55, 0.12)",
                      }}
                    >
                      📷 Virtual Try-On
                      <button onClick={() => setTryOnOnly(false)}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {selectedSeller !== "all" && (
                    <span className="chip-tag">
                      {selectedSeller}
                      <button onClick={() => setSelectedSeller("all")}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  {searchQuery && (
                    <span className="chip-tag">
                      &ldquo;{searchQuery}&rdquo;
                      <button onClick={() => setSearchQuery("")}>
                        <X size={11} />
                      </button>
                    </span>
                  )}
                  <button
                    className="clear-all-chips"
                    onClick={handleResetFilters}
                  >
                    Clear All
                  </button>
                </>
              ) : (
                <span className="showing-indicator">
                  Showing <strong>{totalItems}</strong> certified creations
                </span>
              )}
            </div>

            {/* SORT & DESKTOP GRID TOGGLE */}
            <div className="feed-actions-right">
              {/* DESKTOP GRID TOGGLE (3 vs 4 cols) */}
              <div className="grid-density-toggle desktop-only">
                <button
                  type="button"
                  className={gridColumns === 3 ? "active" : ""}
                  onClick={() => setGridColumns(3)}
                  title="3 Columns"
                  aria-label="3 Columns View"
                >
                  <Grid3X3 size={16} />
                </button>
                <button
                  type="button"
                  className={gridColumns === 4 ? "active" : ""}
                  onClick={() => setGridColumns(4)}
                  title="4 Columns"
                  aria-label="4 Columns View"
                >
                  <LayoutGrid size={16} />
                </button>
              </div>

              {/* SORT DROPDOWN */}
              <div className="caratlane-sort-dropdown">
                <span className="sort-label">Sort By:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="sort-chevron" />
              </div>
            </div>
          </div>

          {/* =========================================================
              THE CARATLANE PRODUCT GRID
          ========================================================= */}
          <div
            className={`caratlane-products-grid cols-${gridColumns}`}
          >
            {paginatedProducts.length > 0 ? (
              paginatedProducts.map((product) => {
                const productSlug = getProductSlug(product);
                const inWishlist = isInWishlist(productSlug || product.id);
                const hasSecondaryImage = product.images.length > 1;
                const secondaryImage = product.images[1] || product.images[0];
                const purity =
                  product.specifications?.purity ||
                  product.specifications?.color ||
                  "18K Gold";
                const weight = product.specifications?.weight;
                const specLine = weight
                  ? `${purity} • ${weight}`
                  : `${purity} • Certified`;

                // Calculate faux compare-at price or savings for CaratLane look
                const comparePrice =
                  product.price > 1000
                    ? Math.round(product.price * 1.15)
                    : null;

                return (
                  <article
                    key={product.id}
                    className="caratlane-card"
                    onClick={() =>
                      router.push(`/shop/${encodeURIComponent(productSlug)}/`)
                    }
                  >
                    {/* IMAGE CONTAINER WITH HOVER FLIP */}
                    <div className="card-image-box">
                      {/* PRIMARY IMAGE */}
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="primary-img"
                        loading="lazy"
                      />

                      {/* SECONDARY HOVER IMAGE (CARATLANE MODEL / 2ND ANGLE FLIP) */}
                      {hasSecondaryImage && (
                        <img
                          src={secondaryImage}
                          alt={`${product.name} secondary angle`}
                          className="secondary-img"
                          loading="lazy"
                        />
                      )}

                      {/* TOP-LEFT TRUST BADGE */}
                      <div className="card-badge-left">
                        {isTryOnSupported(product) && (
                          <span
                            className="badge-tag tryon-tag"
                            style={{
                              background: "rgba(212, 175, 55, 0.2)",
                              color: "#f3de8a",
                              borderColor: "rgba(212, 175, 55, 0.45)",
                              fontWeight: 700,
                            }}
                          >
                            📷 Try-On
                          </span>
                        )}
                        {product.availability
                          ?.toLowerCase()
                          .includes("in stock") ? (
                          <span className="badge-tag ready-tag">
                            ⚡ Ready to Ship
                          </span>
                        ) : (
                          <span className="badge-tag certified-tag">
                            ✓ 100% Certified
                          </span>
                        )}
                      </div>

                      {/* TOP-RIGHT WISHLIST HEART */}
                      <button
                        type="button"
                        className={`card-wishlist-btn ${inWishlist ? "active" : ""
                          }`}
                        title={
                          inWishlist ? "Remove Wishlist" : "Save to Wishlist"
                        }
                        onClick={(e) => handleToggleWishlist(e, product)}
                      >
                        <Heart
                          size={16}
                          className={inWishlist ? "fill-gold" : ""}
                          strokeWidth={inWishlist ? 0 : 1.8}
                        />
                      </button>

                      {/* QUICK TRY ON ACTION */}
                      {/* {isTryOnSupported(product) && (
                        <button
                          type="button"
                          className="card-quick-tryon-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            router.push(`/shop/${encodeURIComponent(productSlug)}/?tryon=true`);
                          }}
                          title="Launch Virtual AR Try-On Studio"
                          style={{
                            position: "absolute",
                            bottom: "44px",
                            left: "10px",
                            right: "10px",
                            padding: "6px 10px",
                            borderRadius: "8px",
                            background: "rgba(9, 13, 22, 0.92)",
                            backdropFilter: "blur(6px)",
                            border: "1px solid rgba(212, 175, 55, 0.4)",
                            color: "#f3de8a",
                            fontWeight: 700,
                            fontSize: "11px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "5px",
                            cursor: "pointer",
                            zIndex: 3,
                            transition: "all 0.2s ease",
                          }}
                        >
                          <Camera size={13} className="text-amber-400" />
                          <span>Try On Live</span>
                        </button>
                      )} */}

                      {/* HOVER QUICK ADD TO CART */}
                      <button
                        type="button"
                        className="card-quick-add-btn"
                        onClick={(e) => handleQuickAddToCart(e, product)}
                        title="Add to Bag"
                      >
                        <ShoppingBag size={14} />
                        <span>Add to Bag</span>
                      </button>
                    </div>

                    {/* PRODUCT CONTENT AREA */}
                    <div className="card-content-box">
                      {/* METAL COLOR SWATCHES ROW (CARATLANE SIGNATURE) */}
                      <div className="card-swatches-row">
                        <span
                          className="mini-swatch yellow"
                          title="Yellow Gold"
                        />
                        <span className="mini-swatch rose" title="Rose Gold" />
                        <span
                          className="mini-swatch white"
                          title="White Gold"
                        />
                      </div>

                      {/* PRICE ROW */}
                      <div className="card-price-row">
                        <span className="final-price">
                          {formatPrice(product.price)}
                        </span>
                        {comparePrice && (
                          <>
                            <span className="compare-price">
                              {formatPrice(comparePrice)}
                            </span>
                            <span className="discount-tag">15% OFF</span>
                          </>
                        )}
                      </div>

                      {/* TITLE (CLICKABLE) */}
                      <h3 className="card-title">
                        <Link
                          href={`/shop/${encodeURIComponent(productSlug)}/`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {product.name}
                        </Link>
                      </h3>

                      {/* SPECIFICATION SUBTITLE */}
                      <p className="card-subtitle">{specLine}</p>

                      {/* ATELIER & ASSURED DELIVERY */}
                      <div className="card-footer-info">
                        <span className="assured-delivery">
                          ✓ Free Insured Delivery
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="caratlane-empty-state">
                <div className="empty-sparkle">◇</div>
                <h3>No Solitaires or Pieces Match Your Criteria</h3>
                <p>
                  Try clearing some filters or searching with different metal,
                  karat, or price settings.
                </p>
                <button
                  type="button"
                  className="empty-reset-btn"
                  onClick={handleResetFilters}
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </div>

          {/* =========================================================
              NUMBERED PAGINATION
          ========================================================= */}
          {totalPages > 1 && (
            <div className="caratlane-pagination-nav">
              <button
                type="button"
                className="page-nav-btn"
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>

              <div className="page-numbers-cluster">
                {Array.from({ length: totalPages }).map((_, i) => {
                  const p = i + 1;
                  return (
                    <button
                      key={p}
                      type="button"
                      className={`page-num ${currentPage === p ? "active" : ""
                        }`}
                      onClick={() => handlePageChange(p)}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="page-nav-btn"
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================
          MOBILE STICKY ACTION BAR & SLIDE-UP DRAWER
      ========================================================= */}
      <div className="mobile-sticky-action-bar">
        <button
          type="button"
          className="mobile-bar-btn"
          onClick={() => setMobileFilterOpen(true)}
        >
          <SlidersHorizontal size={15} />
          <span>Filters</span>
          {activeFiltersCount > 0 && (
            <span className="mobile-badge">{activeFiltersCount}</span>
          )}
        </button>

        <div className="mobile-bar-divider" />

        <div className="mobile-sort-select-wrap">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="mobile-sort-select"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* MOBILE SLIDE-UP DRAWER */}
      {mobileFilterOpen && (
        <div className="mobile-filter-drawer-backdrop" onClick={() => setMobileFilterOpen(false)}>
          <div className="mobile-filter-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3>Refine Pieces ({totalItems})</h3>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setMobileFilterOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-scroll-body">
              {/* READY TO SHIP */}
              <div className="drawer-section">
                <label className="toggle-switch-label">
                  <div className="toggle-info">
                    <span className="toggle-title">⚡ Ready to Ship</span>
                    <span className="toggle-desc">Dispatch in 24 hours</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={readyToShipOnly}
                    onChange={(e) => {
                      setReadyToShipOnly(e.target.checked);
                      setCurrentPage(1);
                    }}
                    className="toggle-checkbox"
                  />
                  <span className="toggle-slider" />
                </label>
              </div>

              {/* METAL COLOUR */}
              <div className="drawer-section">
                <h4>Metal Colour</h4>
                <div className="metal-swatches-grid">
                  {METAL_COLORS.map((metal) => (
                    <button
                      key={metal.value}
                      type="button"
                      className={`metal-swatch-item ${selectedMetalColor === metal.value ? "active" : ""
                        }`}
                      onClick={() => {
                        setSelectedMetalColor(metal.value);
                        setCurrentPage(1);
                      }}
                    >
                      <span
                        className="swatch-circle"
                        style={{ background: metal.hex }}
                      />
                      <span className="swatch-label">{metal.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* PRICE BRACKET */}
              <div className="drawer-section">
                <h4>Price Range</h4>
                <div className="price-brackets-list">
                  {PRICE_BRACKETS.map((bracket, idx) => (
                    <label key={bracket.label} className="price-bracket-radio">
                      <input
                        type="radio"
                        name="mob_price_bracket"
                        checked={selectedPriceBracket === idx}
                        onChange={() => {
                          setSelectedPriceBracket(idx);
                          setCurrentPage(1);
                        }}
                      />
                      <span className="radio-custom" />
                      <span className="bracket-label">{bracket.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* GOLD PURITY */}
              <div className="drawer-section">
                <h4>Gold Purity</h4>
                <div className="purity-pills-wrap">
                  {PURITY_OPTIONS.map((purity) => (
                    <button
                      key={purity.value}
                      type="button"
                      className={`purity-pill ${selectedPurity === purity.value ? "active" : ""
                        }`}
                      onClick={() => {
                        setSelectedPurity(purity.value);
                        setCurrentPage(1);
                      }}
                    >
                      {purity.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="drawer-footer">
              <button
                type="button"
                className="drawer-clear-btn"
                onClick={handleResetFilters}
              >
                Clear All
              </button>
              <button
                type="button"
                className="drawer-apply-btn"
                onClick={() => setMobileFilterOpen(false)}
              >
                Apply Filters ({totalItems})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
