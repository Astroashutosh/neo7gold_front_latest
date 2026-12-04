"use client";

import Link from "next/link";
import "./ShopByBudgetAndOccasion.css";

const BUDGET_TILES = [
  {
    label: "Under €500",
    title: "Gifts of Elegance",
    link: "/shop/?max_price=500",
    bg: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80",
  },
  {
    label: "€500 – €1,500",
    title: "Everyday Sophistication",
    link: "/shop/?min_price=500&max_price=1500",
    bg: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500&auto=format&fit=crop&q=80",
  },
  {
    label: "€1,500 – €3,500",
    title: "Milestone Celebrations",
    link: "/shop/?min_price=1500&max_price=3500",
    bg: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=500&auto=format&fit=crop&q=80",
  },
  {
    label: "Over €3,500",
    title: "Royal Haute Joaillerie",
    link: "/shop/?min_price=3500",
    bg: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=500&auto=format&fit=crop&q=80",
  },
];

const OCCASIONS = [
  {
    tag: "Royal Wedding",
    name: "Bridal & Ceremony",
    link: "/shop/?category=necklace",
    bg: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800&auto=format&fit=crop&q=80",
  },
  {
    tag: "Everyday Signature",
    name: "Daily Workwear & Stacking",
    link: "/shop/?category=earrings",
    bg: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=800&auto=format&fit=crop&q=80",
  },
  {
    tag: "Precious Gifting",
    name: "Anniversary & Heirloom",
    link: "/shop/?category=rings",
    bg: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&auto=format&fit=crop&q=80",
  },
];

export default function ShopByBudgetAndOccasion() {
  return (
    <section className="budget-occasion-section" aria-label="Shop by Budget and Occasion">
      {/* 1. Shop By Budget */}
      <div className="budget-section-header">
        <span className="budget-eyebrow">
          <span className="sparkle">✦</span>
          Tailored Valuation
        </span>
        <h2 className="budget-heading">Shop by Price</h2>
      </div>

      <div className="budget-tiles-grid">
        {BUDGET_TILES.map((tile, idx) => (
          <Link key={idx} href={tile.link} className="budget-tile-card">
            <img src={tile.bg} alt={tile.title} className="budget-tile-bg" />
            <div className="budget-tile-overlay" />
            <div className="budget-tile-content">
              <span className="budget-tile-label">{tile.label}</span>
              <h3 className="budget-tile-title">{tile.title}</h3>
              <span className="budget-tile-arrow">Explore Pieces →</span>
            </div>
          </Link>
        ))}
      </div>

      {/* 2. Shop By Occasion */}
      <div className="budget-section-header">
        <span className="budget-eyebrow">
          <span className="sparkle">✦</span>
          Timeless Moments
        </span>
        <h2 className="budget-heading">Curated for Every Occasion</h2>
      </div>

      <div className="occasions-grid">
        {OCCASIONS.map((occ, idx) => (
          <Link key={idx} href={occ.link} className="occasion-banner-card">
            <img src={occ.bg} alt={occ.name} className="occasion-bg" />
            <div className="occasion-overlay" />
            <div className="occasion-content">
              <span className="occasion-tag">{occ.tag}</span>
              <h3 className="occasion-name">{occ.name}</h3>
              <span className="occasion-cta">
                <span>View Collection</span>
                <span>→</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
