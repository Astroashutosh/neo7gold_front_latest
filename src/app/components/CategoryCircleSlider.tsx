"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { siteAsset } from "../site";
import "./CategoryCircleSlider.css";

type CategoryItem = {
  id: number | string;
  name: string;
  slug: string;
  image?: string | null;
  icon?: string | null;
  description?: string | null;
};

// Fallback high-karat curated categories if DB is initialising
const FALLBACK_CATEGORIES: CategoryItem[] = [
  {
    id: 1,
    name: "Rings",
    slug: "rings",
    image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=200&auto=format&fit=crop&q=80",
    description: "Solitaires & Bands",
  },
  {
    id: 2,
    name: "Earrings",
    slug: "earrings",
    image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=200&auto=format&fit=crop&q=80",
    description: "Jhumkas & Studs",
  },
  {
    id: 3,
    name: "Necklaces",
    slug: "necklace",
    image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=200&auto=format&fit=crop&q=80",
    description: "Bridal & Chokers",
  },
  {
    id: 4,
    name: "Bangles",
    slug: "bracelets",
    image: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=200&auto=format&fit=crop&q=80",
    description: "22K Kadas & Cuffs",
  },
  {
    id: 5,
    name: "Pendants",
    slug: "pendants",
    image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=200&auto=format&fit=crop&q=80",
    description: "Medallions & Charms",
  },
  {
    id: 6,
    name: "Gold Coins",
    slug: "bullion",
    image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=200&auto=format&fit=crop&q=80",
    description: "24K Minted Bars",
  },
  {
    id: 7,
    name: "Diamond",
    slug: "diamond",
    image: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=200&auto=format&fit=crop&q=80",
    description: "Certified Solitaires",
  },
  {
    id: 8,
    name: "Gemstone",
    slug: "gemstone",
    image: "https://images.unsplash.com/photo-1506630448388-4e683c67ddb0?w=200&auto=format&fit=crop&q=80",
    description: "Emerald & Ruby",
  },
];

export default function CategoryCircleSlider() {
  const [categories, setCategories] = useState<CategoryItem[]>(FALLBACK_CATEGORIES);
  const trackRef = useRef<HTMLDivElement>(null);

  // Fetch dynamic categories from database API
  useEffect(() => {
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    fetch(`${apiBase}/api/products/categories?top_menu=1`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active) return;
        const list = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload)
          ? payload
          : [];

        if (list.length > 0) {
          const mapped: CategoryItem[] = list
            .filter((item: any) => item?.name && item.name !== "All Jewellery")
            .map((item: any) => ({
              id: item.id,
              name: item.name,
              slug: item.slug || item.name.toLowerCase().replace(/\s+/g, "-"),
              image: item.image || item.icon || null,
              description: item.description || "Haute Joaillerie",
            }));

          if (mapped.length > 0) {
            setCategories(mapped);
          }
        }
      })
      .catch((err) => {
        console.warn("Could not load categories for circle slider:", err);
      });

    return () => {
      active = false;
    };
  }, []);

  const scrollLeft = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: -280, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: 280, behavior: "smooth" });
    }
  };

  const getImageSrc = (cat: CategoryItem) => {
    if (cat.image) {
      if (cat.image.startsWith("http") || cat.image.startsWith("/")) return cat.image;
      return siteAsset(cat.image);
    }
    return "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=200&auto=format&fit=crop&q=80";
  };

  return (
    <section className="category-slider-section" aria-label="Shop by Category">
      <div className="category-slider-header">
        <div className="category-slider-title-wrap">
          <span className="category-slider-eyebrow">
            <span className="sparkle">✦</span>
            Curated Taxonomy
          </span>
          <h2 className="category-slider-heading">Shop by Category</h2>
        </div>

        <div className="category-slider-controls">
          <button
            type="button"
            className="slider-nav-btn"
            onClick={scrollLeft}
            aria-label="Scroll left"
            title="Scroll categories left"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            className="slider-nav-btn"
            onClick={scrollRight}
            aria-label="Scroll right"
            title="Scroll categories right"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div className="category-slider-track" ref={trackRef}>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/shop/?category=${encodeURIComponent(cat.slug || cat.name)}`}
            className="category-circle-card"
          >
            <div className="circle-img-wrap">
              <div className="circle-img-inner">
                <img
                  src={getImageSrc(cat)}
                  alt={cat.name}
                  className="circle-thumb"
                  onError={(e) => {
                    e.currentTarget.src =
                      "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=200&auto=format&fit=crop&q=80";
                  }}
                />
              </div>
            </div>
            <span className="category-card-name">{cat.name}</span>
            {cat.description && (
              <span className="category-card-tag">{cat.description.slice(0, 20)}</span>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
