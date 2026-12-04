"use client";

import { useEffect, useState } from "react";
import Products from "../components/Products";
import "./shop.css";

export default function ShopPage() {
  const [activeCategory, setActiveCategory] = useState("All Pieces");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const categoryFromUrl = new URLSearchParams(window.location.search).get("category");
    if (categoryFromUrl) setActiveCategory(categoryFromUrl);

    const handleHeaderCategory = (event: Event) => {
      const category = (event as CustomEvent<string>).detail;
      if (category) setActiveCategory(category);
    };

    window.addEventListener("neos:shop-category", handleHeaderCategory);
    return () => window.removeEventListener("neos:shop-category", handleHeaderCategory);
  }, []);

  return (
    <main className="shop-page caratlane-shop-root">
      {/* =========================================================
          CATALOG STOREFRONT (CARATLANE 2-COLUMN PATTERN)
      ========================================================= */}
      <section id="products-section" className="caratlane-shop-container">
        <Products activeCategory={activeCategory} />
      </section>
    </main>
  );
}
