"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { siteAsset } from "../site";
import "./search.css";

type ProductItem = {
  id: number | string;
  title: string;
  slug?: string;
  price: number | string;
  compare_at_price?: number | string | null;
  image?: string | null;
  images?: string[] | null;
  category?: { id: number; name: string; slug: string } | null;
  jewelry_attribute?: { metal_type?: string; purity?: string } | null;
  digital_passport?: { passport_code?: string; verification_status?: string } | null;
  in_stock?: boolean;
  is_featured?: boolean;
};

type AiIntentData = {
  is_ai: boolean;
  summary?: string;
  explanation?: string;
  category?: string;
  category_name?: string;
  metal?: string;
  purity?: string;
  max_price?: number;
  min_price?: number;
  occasion?: string;
  gender?: string;
};

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryParam = searchParams.get("q") || "";
  const visualParam = searchParams.get("visual") === "1";
  const categoryParam = searchParams.get("category") || "";
  const metalParam = searchParams.get("metal") || "";
  const purityParam = searchParams.get("purity") || "";
  const minPriceParam = searchParams.get("min_price") || "";
  const maxPriceParam = searchParams.get("max_price") || "";
  const sortParam = searchParams.get("sort") || "featured";

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [aiIntent, setAiIntent] = useState<AiIntentData | null>(null);

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>(categoryParam);
  const [selectedMetal, setSelectedMetal] = useState<string>(metalParam);
  const [selectedPurity, setSelectedPurity] = useState<string>(purityParam);
  const [minPriceInput, setMinPriceInput] = useState<string>(minPriceParam);
  const [maxPriceInput, setMaxPriceInput] = useState<string>(maxPriceParam);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortOption, setSortOption] = useState<string>(sortParam);

  // Sync state when URL params change
  useEffect(() => {
    setSelectedCategory(categoryParam);
    setSelectedMetal(metalParam);
    setSelectedPurity(purityParam);
    setMinPriceInput(minPriceParam);
    setMaxPriceInput(maxPriceParam);
    setSortOption(sortParam);
  }, [categoryParam, metalParam, purityParam, minPriceParam, maxPriceParam, sortParam]);

  // Fetch Search Results from backend SearchController (or Vision AI payload when visual=1)
  useEffect(() => {
    setIsLoading(true);

    const hasManualFilters = Boolean(
      selectedCategory ||
        selectedMetal ||
        selectedPurity ||
        minPriceInput ||
        maxPriceInput ||
        inStockOnly
    );

    if (visualParam && !hasManualFilters && typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem("neos_visual_search_payload");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            parsed?.matched_tag === queryParam &&
            Array.isArray(parsed?.products) &&
            parsed.products.length > 0 &&
            Date.now() - Number(parsed.created_at || 0) < 120000
          ) {
            setProducts(parsed.products);
            setTotalCount(parsed.products.length);
            setAiIntent(null);
            setIsLoading(false);
            return;
          }
        }
      } catch (_) {}
    }

    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    const params = new URLSearchParams();
    if (queryParam) params.set("q", queryParam);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedMetal) params.set("metal", selectedMetal);
    if (selectedPurity) params.set("purity", selectedPurity);
    if (minPriceInput) params.set("min_price", minPriceInput);
    if (maxPriceInput) params.set("max_price", maxPriceInput);
    if (inStockOnly) params.set("in_stock_only", "1");
    if (sortOption) params.set("sort", sortOption);

    fetch(`${apiBase}/api/search?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (payload?.data && Array.isArray(payload.data)) {
          setProducts(payload.data);
          setTotalCount(payload.pagination?.total || payload.data.length);
          setAiIntent(payload.ai_intent || null);
        } else {
          setProducts([]);
          setTotalCount(0);
          setAiIntent(null);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.warn("Search fetch error:", err);
        setIsLoading(false);
      });
  }, [queryParam, visualParam, selectedCategory, selectedMetal, selectedPurity, minPriceInput, maxPriceInput, inStockOnly, sortOption]);

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/search?${params.toString()}`);
  };

  const resetAllFilters = () => {
    setSelectedCategory("");
    setSelectedMetal("");
    setSelectedPurity("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setInStockOnly(false);
    setSortOption("featured");
    router.push(`/search?q=${encodeURIComponent(queryParam)}`);
  };

  const getPurityLabel = (item: ProductItem) => {
    const purity = item.jewelry_attribute?.purity;
    if (purity) return purity;
    const title = item.title.toLowerCase();
    if (title.includes("22k")) return "22K Gold";
    if (title.includes("18k")) return "18K Gold";
    if (title.includes("24k")) return "24K Pure";
    if (title.includes("14k")) return "14K Gold";
    return "Haute Joaillerie";
  };

  const getProductImage = (item: ProductItem) => {
    if (item.image) {
      if (item.image.startsWith("http") || item.image.startsWith("/")) return item.image;
      return siteAsset(item.image);
    }
    if (item.images && item.images.length > 0) {
      const first = item.images[0];
      if (first.startsWith("http") || first.startsWith("/")) return first;
      return siteAsset(first);
    }
    return "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80";
  };

  return (
    <main className="search-results-page">
      <div className="search-page-container">
        {/* Breadcrumb */}
        <nav className="search-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span className="divider">/</span>
          <Link href="/shop/">Shop</Link>
          <span className="divider">/</span>
          <span className="current">Search Results</span>
        </nav>

        {/* Header Banner */}
        <header className="search-header-banner">
          <div className="search-title-row">
            <h1 className="search-main-title">
              {queryParam ? (
                <>
                  Results for <span className="query-highlight">&quot;{queryParam}&quot;</span>
                </>
              ) : (
                "Search Marketplace Catalog"
              )}
            </h1>
            <span className="search-count-badge">
              {isLoading ? "Searching..." : `${totalCount} pieces found`}
            </span>
          </div>

          {/* Visual Search Match Banner */}
          {searchParams.get("visual") === "1" && (
            <section className="search-visual-banner" aria-label="Visual Search Results">
              <div className="visual-banner-badge">
                <span>📷 Visual Match</span>
              </div>
              <p className="visual-banner-text">
                Showing atelier creations that visually match your uploaded jewelry photo.
              </p>
            </section>
          )}

          {/* AI Shopping Assistant Banner (Requirement #13) */}
          {aiIntent?.is_ai && (
            <section className="search-ai-intent-card" aria-label="AI Shopping Assistant Interpretation">
              <div className="ai-card-top">
                <span className="ai-card-badge">✨ AI Shopping Assistant Filter</span>
                <span className="ai-card-disclaimer">
                  Verified Marketplace Data • Clearly Distinguished Natural Search Recommendation
                </span>
              </div>
              <p className="ai-card-explanation">
                {aiIntent.explanation || `Interpreted shopping intent: ${aiIntent.summary}`}
              </p>
              <div className="ai-active-chips">
                {aiIntent.category_name && (
                  <span className="ai-filter-chip">
                    <span className="chip-label">Category:</span> {aiIntent.category_name}
                  </span>
                )}
                {aiIntent.metal && (
                  <span className="ai-filter-chip">
                    <span className="chip-label">Metal:</span> {aiIntent.metal.toUpperCase()}
                  </span>
                )}
                {aiIntent.purity && (
                  <span className="ai-filter-chip">
                    <span className="chip-label">Purity:</span> {aiIntent.purity.toUpperCase()}
                  </span>
                )}
                {aiIntent.max_price && (
                  <span className="ai-filter-chip">
                    <span className="chip-label">Max Budget:</span> €{aiIntent.max_price.toLocaleString()}
                  </span>
                )}
                {aiIntent.occasion && (
                  <span className="ai-filter-chip">
                    <span className="chip-label">Occasion:</span> {aiIntent.occasion}
                  </span>
                )}
              </div>
            </section>
          )}
        </header>

        {/* 2-Column Storefront Layout */}
        <div className="search-storefront-layout">
          {/* Left Sidebar Filters */}
          <aside className="search-sidebar" aria-label="Search Filter Controls">
            <div className="sidebar-header">
              <span className="sidebar-title">
                <span>⚙️</span> Filters
              </span>
              <button type="button" className="reset-filters-btn" onClick={resetAllFilters}>
                Reset All
              </button>
            </div>

            {/* Category Filter */}
            <div className="filter-group">
              <span className="filter-heading">Categories</span>
              <div className="category-filter-list">
                {[
                  { label: "All Categories", value: "" },
                  { label: "Rings & Solitaires", value: "rings" },
                  { label: "Necklaces & Pendants", value: "necklace" },
                  { label: "Earrings & Studs", value: "earrings" },
                  { label: "Bracelets & Bangles", value: "bracelets" },
                  { label: "Gold & Bullion", value: "gold" },
                  { label: "Diamond Jewellery", value: "diamond" },
                ].map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    className={`category-filter-btn ${selectedCategory === cat.value ? "active" : ""}`}
                    onClick={() => {
                      setSelectedCategory(cat.value);
                      updateFilters("category", cat.value);
                    }}
                  >
                    <span>{cat.label}</span>
                    {selectedCategory === cat.value && <span>✓</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Metal Color / Type Filter */}
            <div className="filter-group">
              <span className="filter-heading">Metal Type</span>
              <div className="metal-chips-grid">
                {[
                  { label: "All", value: "" },
                  { label: "Yellow Gold", value: "gold" },
                  { label: "White Gold", value: "white gold" },
                  { label: "Rose Gold", value: "rose gold" },
                  { label: "Platinum", value: "platinum" },
                  { label: "Silver", value: "silver" },
                ].map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    className={`metal-chip-btn ${selectedMetal === m.value ? "active" : ""}`}
                    onClick={() => {
                      setSelectedMetal(m.value);
                      updateFilters("metal", m.value);
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Purity / Karat Filter */}
            <div className="filter-group">
              <span className="filter-heading">Gold Karat / Purity</span>
              <div className="metal-chips-grid">
                {[
                  { label: "All", value: "" },
                  { label: "24K (99.9%)", value: "24k" },
                  { label: "22K (91.6%)", value: "22k" },
                  { label: "18K (75.0%)", value: "18k" },
                  { label: "14K Gold", value: "14k" },
                ].map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    className={`metal-chip-btn ${selectedPurity === p.value ? "active" : ""}`}
                    onClick={() => {
                      setSelectedPurity(p.value);
                      updateFilters("purity", p.value);
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div className="filter-group">
              <span className="filter-heading">Price Range (€)</span>
              <div className="price-range-inputs">
                <div className="price-input-wrap">
                  <span className="currency-symbol">€</span>
                  <input
                    type="number"
                    placeholder="Min"
                    className="price-input-field"
                    value={minPriceInput}
                    onChange={(e) => setMinPriceInput(e.target.value)}
                  />
                </div>
                <span style={{ color: "rgba(240,235,224,0.4)" }}>–</span>
                <div className="price-input-wrap">
                  <span className="currency-symbol">€</span>
                  <input
                    type="number"
                    placeholder="Max"
                    className="price-input-field"
                    value={maxPriceInput}
                    onChange={(e) => setMaxPriceInput(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="price-apply-btn"
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString());
                    if (minPriceInput) params.set("min_price", minPriceInput);
                    else params.delete("min_price");
                    if (maxPriceInput) params.set("max_price", maxPriceInput);
                    else params.delete("max_price");
                    router.push(`/search?${params.toString()}`);
                  }}
                >
                  Go
                </button>
              </div>
            </div>

            {/* In Stock Only Switch */}
            <div className="filter-group">
              <label className="stock-toggle-label">
                <span>In Stock & Ready to Ship</span>
                <input
                  type="checkbox"
                  className="stock-toggle-checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                />
              </label>
            </div>
          </aside>

          {/* Right Main Content */}
          <section className="search-main-content">
            {/* Toolbar */}
            <div className="search-toolbar">
              <span className="toolbar-info">
                Showing {products.length} of {totalCount} verified items
              </span>
              <div className="toolbar-controls">
                <div className="sort-select-wrap">
                  <label htmlFor="search-sort-dropdown">Sort by:</label>
                  <select
                    id="search-sort-dropdown"
                    className="sort-dropdown"
                    value={sortOption}
                    onChange={(e) => {
                      setSortOption(e.target.value);
                      updateFilters("sort", e.target.value);
                    }}
                  >
                    <option value="featured">Featured & Best Match</option>
                    <option value="newest">Latest Arrivals</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="rating">Customer Rating</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Products Grid or Empty State */}
            {isLoading ? (
              <div className="search-loading-state">
                <span className="loading-spinner-large" />
                <span>Searching our verified atelier catalog...</span>
              </div>
            ) : products.length > 0 ? (
              <div className="search-products-grid">
                {products.map((item) => (
                  <article key={item.id} className="search-product-card">
                    <Link
                      href={`/shop/${encodeURIComponent(item.slug || String(item.id))}/`}
                      className="card-image-wrap"
                    >
                      <img
                        src={getProductImage(item)}
                        alt={item.title}
                        className="card-product-img"
                        onError={(e) => {
                          e.currentTarget.src =
                            "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80";
                        }}
                      />
                      <div className="card-top-badges">
                        <span className="purity-badge">{getPurityLabel(item)}</span>
                        {aiIntent?.is_ai && (
                          <span className="ai-recommendation-pill">✨ AI Pick</span>
                        )}
                      </div>
                    </Link>

                    <div className="card-info">
                      <span className="card-category">
                        {item.category?.name || "Haute Joaillerie"}
                      </span>
                      <Link
                        href={`/shop/${encodeURIComponent(item.slug || String(item.id))}/`}
                        className="card-title"
                      >
                        {item.title}
                      </Link>

                      <div className="card-pricing-row">
                        <span className="card-price">
                          €{Number(item.price).toLocaleString()}
                        </span>
                        {item.compare_at_price && Number(item.compare_at_price) > Number(item.price) && (
                          <span className="card-compare-price">
                            €{Number(item.compare_at_price).toLocaleString()}
                          </span>
                        )}
                      </div>

                      <div className="card-dpp-badge">
                        <span>🛡️</span>
                        <span>Digital Passport Verified</span>
                      </div>

                      <div className="card-actions-row">
                        <Link
                          href={`/shop/${encodeURIComponent(item.slug || String(item.id))}/`}
                          className="view-piece-btn"
                        >
                          View Piece Details →
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="search-empty-state">
                <span className="empty-state-icon">🔍</span>
                <h2 className="empty-state-title">No pieces found matching your search</h2>
                <p className="empty-state-sub">
                  We couldn&apos;t find any exact products for &quot;{queryParam}&quot;. Try exploring these popular haute joaillerie categories or natural queries:
                </p>
                <div className="empty-suggestions-wrap">
                  {[
                    "Diamond Solitaire Ring",
                    "22K Gold Bangles",
                    "Tennis Bracelet",
                    "Bridal Choker",
                    "Find me a gold ring under €1,000",
                    "Men's Gold Chain",
                  ].map((sug, idx) => (
                    <Link
                      key={idx}
                      href={`/search?q=${encodeURIComponent(sug)}`}
                      className="empty-suggestion-chip"
                    >
                      {sug}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="search-loading-state" style={{ minHeight: "60vh" }}>
          <span className="loading-spinner-large" />
          <span>Loading Haute Joaillerie Search...</span>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
