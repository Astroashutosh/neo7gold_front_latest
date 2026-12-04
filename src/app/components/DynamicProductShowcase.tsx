"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Flame, Sparkles, Crown, Gem } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { siteAsset } from "../site";
import "./DynamicProductShowcase.css";

type ShowcaseProduct = {
  id: number | string;
  title: string;
  slug?: string;
  price: number | string;
  compare_at_price?: number | string | null;
  image?: string | null;
  images?: string[] | null;
  category?: { name: string; slug: string } | null;
  jewelry_attribute?: { purity?: string; metal_type?: string } | null;
};

const TABS = [
  { id: "trending", label: "Trending Pieces", icon: "flame", endpoint: "products", sort: "featured" },
  { id: "new", label: "Latest Arrivals", icon: "sparkles", endpoint: "products", sort: "newest" },
  { id: "gold", label: "22K Sovereign Gold", icon: "crown", endpoint: "products", metal_type: "gold" },
  { id: "diamond", label: "Solitaire Diamonds", icon: "gem", endpoint: "search", query: "diamond" },
];

function TabIcon({ name }: { name: string }) {
  switch (name) {
    case "flame":
      return <Flame size={13} />;
    case "sparkles":
      return <Sparkles size={13} />;
    case "crown":
      return <Crown size={13} />;
    default:
      return <Gem size={13} />;
  }
}

export default function DynamicProductShowcase() {
  const { formatPrice } = useSettings();
  const [activeTab, setActiveTab] = useState(TABS[0].id);
  const [products, setProducts] = useState<ShowcaseProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    const params = new URLSearchParams();
    params.set("limit", "8");
    if (currentTab.sort) params.set("sort", currentTab.sort);
    if (currentTab.metal_type) params.set("metal_type", currentTab.metal_type);
    if (currentTab.query) params.set("q", currentTab.query);

    const url =
      currentTab.endpoint === "search"
        ? `${apiBase}/api/search?${params.toString()}`
        : `${apiBase}/api/frontend/products?${params.toString()}`;

    fetch(url, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active) return;
        const list = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload)
          ? payload
          : [];

        setProducts(list.slice(0, 8));
        setIsLoading(false);
      })
      .catch((err) => {
        console.warn("Could not load showcase products:", err);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab]);

  const getPurity = (p: ShowcaseProduct) => {
    const raw = p.jewelry_attribute?.purity;
    if (raw) {
      const lower = raw.toLowerCase();
      if (lower.includes("750") || lower.includes("18k")) return "18K · 750";
      if (lower.includes("585") || lower.includes("14k")) return "14K · 585";
      if (lower.includes("999") || lower.includes("24k")) return "24K · 999";
      if (lower.includes("916") || lower.includes("22k")) return "22K · 916";
      if (lower.includes("950")) return "PT 950";
      if (lower.includes("925")) return "925 Sterling";
      return raw;
    }
    const t = p.title.toLowerCase();
    if (t.includes("22k")) return "22K · 916";
    if (t.includes("18k")) return "18K · 750";
    if (t.includes("24k")) return "24K · 999";
    return "Fine Jewelry";
  };

  const getImage = (p: ShowcaseProduct) => {
    if (p.image) {
      if (p.image.startsWith("http") || p.image.startsWith("/")) return p.image;
      return siteAsset(p.image);
    }
    if (p.images && p.images.length > 0) {
      const first = p.images[0];
      if (first.startsWith("http") || first.startsWith("/")) return first;
      return siteAsset(first);
    }
    return "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80";
  };

  return (
    <section className="showcase-section" aria-label="Curated Catalog Showcase">
      <div className="showcase-header">
        <div className="showcase-title-wrap">
          <span className="showcase-eyebrow">
            <span className="sparkle">✦</span>
            Master Creations
          </span>
          <h2 className="showcase-heading">Curated Collections</h2>
        </div>

        <div className="showcase-tabs-nav" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`showcase-tab-btn ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <TabIcon name={tab.icon} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={`showcase-grid ${isLoading ? "opacity-60 transition-opacity" : ""}`}>
        {products.map((item) => (
          <Link
            key={item.id}
            href={`/shop/${encodeURIComponent(item.slug || String(item.id))}/`}
            className="showcase-card"
          >
            <div className="showcase-img-wrap">
              <img
                src={getImage(item)}
                alt={item.title}
                className="showcase-img"
                onError={(e) => {
                  e.currentTarget.src =
                    "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80";
                }}
              />
              <span className="showcase-purity-badge">{getPurity(item)}</span>
            </div>

            <div className="showcase-info">
              <span className="showcase-category">{item.category?.name || "Haute Joaillerie"}</span>
              <h3 className="showcase-title">{item.title}</h3>
              <div className="showcase-pricing">
                <span className="showcase-price">{formatPrice(item.price)}</span>
                {item.compare_at_price && Number(item.compare_at_price) > Number(item.price) && (
                  <span className="showcase-compare">
                    {formatPrice(item.compare_at_price)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="showcase-footer-action">
        <Link href="/shop" className="showcase-view-all-btn">
          <span>Explore Entire Catalog</span>
          <span>→</span>
        </Link>
      </div>
    </section>
  );
}
