"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { siteAsset } from "../site";
import "./Header.css";

// Initial Top Category Fallback (Hydrated Dynamically via Database API: /api/products/categories?top_menu=1)
const DEFAULT_CATEGORIES = [
  { id: 1, name: "All Jewellery", slug: "all-jewellery", hasMega: true, order: 1 },
  { id: 2, name: "Earrings", slug: "earrings", hasMega: true, order: 2 },
  { id: 3, name: "Necklace", slug: "necklace", hasMega: true, order: 3 },
  { id: 4, name: "Rings", slug: "rings", hasMega: true, order: 4 },
  { id: 5, name: "Pendants", slug: "pendants", hasMega: true, order: 5 },
  { id: 6, name: "Bracelets", slug: "bracelets", hasMega: true, order: 6 },
  { id: 7, name: "Gold", slug: "gold", hasMega: true, order: 7 },
  { id: 8, name: "Diamond", slug: "diamond", hasMega: true, order: 8 },
  { id: 9, name: "Gemstone", slug: "gemstone", hasMega: true, order: 9 },
  { id: 10, name: "Bullion", slug: "bullion", hasMega: true, order: 10 },
];

// Curated Editorial & Visual Metadata for Haute Joaillerie Categories
const CATEGORY_EDITORIAL_MAP = {
  "All Pieces": {
    subtitle: "Complete Haute Joaillerie & High Karat Royal Catalog",
    image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=700&auto=format&fit=crop&q=80",
    quote: "Discover Timeless Crafted Gold Jewellery",
    bannerTitle: "Jewellery for Every Moment — See It All Here!",
    bannerSubtitle: "Explore 14,000+ certified designs handcrafted by master goldsmiths.",
    subcategories: [
      { name: "Earrings", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Drops & Studs" },
      { name: "Pendants", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=150&auto=format&fit=crop&q=80", tag: "Solitaire Drops" },
      { name: "Finger Rings", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "GIA Diamonds" },
      { name: "Mangalsutra", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Auspicious Gold" },
      { name: "Chains", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "24k & 18k Cast" },
      { name: "Nose Pin", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Diamond & Gold" },
      { name: "Necklaces", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Royal Colliers" },
      { name: "Necklace Set", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=150&auto=format&fit=crop&q=80", tag: "Ceremonial Sets" },
      { name: "Bangles", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "24k Pure Cast" },
      { name: "Bracelets", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "Tennis & Links" },
      { name: "Pendants & Earring Set", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Matching Parure" },
    ],
    cta: "Explore Now",
  },
  "Earrings": {
    subtitle: "Handcrafted Gold Drops, Jhumkas & Solitaire Studs",
    image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=700&auto=format&fit=crop&q=80",
    quote: "Singular brilliance, infinite charm",
    bannerTitle: "Earrings for You — Crafted with Precision, Designed for Elegance.",
    bannerSubtitle: "Explore 3,500+ Stunning Styles with 3D Virtual Try-On.",
    subcategories: [
      { name: "Drop & Danglers", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Hand-Crafted" },
      { name: "Hoop & Huggies", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "18k Gold Cast" },
      { name: "Jhumkas", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=150&auto=format&fit=crop&q=80", tag: "Traditional Royal" },
      { name: "Studs & Tops", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Solitaire GIA" },
      { name: "Ear Cuffs & Climbers", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Modern Atelier" },
    ],
    cta: "Explore Earrings",
  },
  "Necklace": {
    subtitle: "24k Pure & 18k Royal Goldsmith Chains, Colliers and Sets",
    image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=700&auto=format&fit=crop&q=80",
    quote: "Majestic craftsmanship, timeless royal neckwear",
    bannerTitle: "Gold Necklaces — Pure 24k & 18k Royal Cast Masterpieces.",
    bannerSubtitle: "Explore Hand-Fabricated Atelier Collars & Heavy Gold Chains.",
    subcategories: [
      { name: "Solid 24k Royal Chains", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "999 Pure" },
      { name: "18k Figaro & Cuban Links", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Italian Cast" },
      { name: "Bridal Chokers & Sets", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=150&auto=format&fit=crop&q=80", tag: "Ceremonial" },
      { name: "Mangalsutra Necklaces", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Auspicious" },
      { name: "Bespoke Atelier Collars", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Hand-Fabricated" },
    ],
    cta: "Explore Necklaces",
  },
  "Rings & Solitaires": {
    subtitle: "Exceptional Solitaire Diamonds & Royal Signet Rings",
    image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=700&auto=format&fit=crop&q=80",
    quote: "Infinite brilliance, eternal diamond moments",
    bannerTitle: "Solitaires & Rings — GIA Certified Natural Gemstones.",
    bannerSubtitle: "Discover Bespoke Solitaire Rings with 3D Virtual Try-On.",
    subcategories: [
      { name: "Round Brilliant Solitaires", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Triple Excellent" },
      { name: "Emerald & Princess Cut", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "GIA Certified" },
      { name: "Eternity & Wedding Bands", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "18k Yellow/Rose" },
      { name: "Gentleman's Sovereign Signets", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Heavy Cast" },
      { name: "Cocktail & Statement Rings", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Bespoke" },
    ],
    cta: "Explore Rings",
  },
  "Pendants": {
    subtitle: "Precision Diamond Pendants & Symbolic Atelier Lockets",
    image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=700&auto=format&fit=crop&q=80",
    quote: "Subtle elegance, crafted with immaculate grace",
    bannerTitle: "Pendants for You — Delicate Charms & Diamond Solitaire Drops.",
    bannerSubtitle: "Handcrafted in 18k Gold & Platinum with GIA Certified Solitaires.",
    subcategories: [
      { name: "Solitaire Diamond Drops", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "VVS1 Grade" },
      { name: "Religious & Sacred Symbols", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "24k Pure Cast" },
      { name: "Alphabet & Initial Charms", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Personalized" },
      { name: "Heart & Floral Lockets", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=150&auto=format&fit=crop&q=80", tag: "Timeless" },
      { name: "Gemstone Halo Pendants", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "Sapphire & Ruby" },
    ],
    cta: "Explore Pendants",
  },
  "Bracelets": {
    subtitle: "Solid 24k Gold Bangles & Certified Diamond Tennis Bracelets",
    image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=700&auto=format&fit=crop&q=80",
    quote: "Lustrous precious metal at every gesture",
    bannerTitle: "Bracelets & Bangles — Pure 24k Solid Gold & Pavé Diamonds.",
    bannerSubtitle: "Explore Diamond Tennis Bracelets & Hand-Cast Royal Bangles.",
    subcategories: [
      { name: "Solid 24k Gold Bangles", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "999 Pure" },
      { name: "Diamond Tennis Bracelets", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Pavé Set" },
      { name: "Cuff & Kada Bangles", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Traditional" },
      { name: "Charm & Link Bracelets", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Everyday Wear" },
      { name: "Gemstone Accented Bangles", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=150&auto=format&fit=crop&q=80", tag: "Emerald & Ruby" },
    ],
    cta: "Explore Bracelets",
  },
  "Gold": {
    subtitle: "24k Pure & 18k Hallmarked Royal Gold Masterpieces",
    image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=700&auto=format&fit=crop&q=80",
    quote: "Pure 24k & 18k Sovereign Gold Atelier",
    bannerTitle: "Gold Creations — Certified Hallmarked Purity.",
    bannerSubtitle: "Explore Solid 24k Chains, Royal Bangles, Coins & 18k Cast Masterpieces.",
    subcategories: [
      { name: "24k Pure Gold", image: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=150&auto=format&fit=crop&q=80", tag: "999 Fine Gold" },
      { name: "18k Royal Yellow", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "Italian Cast" },
      { name: "Rose Gold Atelier", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Modern Warmth" },
      { name: "White Gold Fine", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Rhodium Finish" },
      { name: "Gold Coins & Sovereigns", image: "https://images.unsplash.com/photo-1621600411688-4be93cd68504?w=150&auto=format&fit=crop&q=80", tag: "Minted Grade" },
    ],
    cta: "Explore Gold",
  },
  "Diamond": {
    subtitle: "GIA Certified Natural Diamonds & Haute Joaillerie Solitaires",
    image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=700&auto=format&fit=crop&q=80",
    quote: "Singular brilliance, certified eternal fire",
    bannerTitle: "Natural Diamonds — Hand-Selected GIA Triple Excellent Stones.",
    bannerSubtitle: "Discover Solitaire Rings, Tennis Bracelets & Pavé Masterpieces.",
    subcategories: [
      { name: "Solitaire Diamonds", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Triple Excellent" },
      { name: "Diamond Rings", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "GIA Certified" },
      { name: "Tennis Bracelets", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "Pavé Set" },
      { name: "Diamond Necklaces", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Atelier Colliers" },
      { name: "Diamond Studs", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "VVS1 Grade" },
    ],
    cta: "Explore Diamonds",
  },
  "Gemstone": {
    subtitle: "Natural Precious Emeralds, Rubies, Sapphires & Rare Stones",
    image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=700&auto=format&fit=crop&q=80",
    quote: "Vibrant brilliance of mother nature's rarest gems",
    bannerTitle: "Gemstone Fine Jewellery — Certified Natural Colored Stones.",
    bannerSubtitle: "Explore Handcrafted Emerald, Sapphire, Ruby & Tanzanite Masterpieces.",
    subcategories: [
      { name: "Emerald Joaillerie", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Colombian Grade" },
      { name: "Ruby Atelier", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=150&auto=format&fit=crop&q=80", tag: "Pigeon Blood" },
      { name: "Sapphire Royal", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80", tag: "Ceylon Blue" },
      { name: "Tanzanite & Rare Gems", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=150&auto=format&fit=crop&q=80", tag: "Collector Lots" },
      { name: "Navratna & Astrological", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=150&auto=format&fit=crop&q=80", tag: "Certified Natural" },
    ],
    cta: "Explore Gemstones",
  },
  "Bullion": {
    subtitle: "LBMA Good Delivery Investment Bullion & Minted Ingots",
    image: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=700&auto=format&fit=crop&q=80",
    quote: "Pure sovereign gold, timeless security",
    bannerTitle: "Investment Bullion — LBMA Good Delivery Certified Purity.",
    bannerSubtitle: "Allocated Zurich Depository Vault Storage Available.",
    subcategories: [
      { name: "100g Minted Gold Bars", image: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=150&auto=format&fit=crop&q=80", tag: "Valcambi 999.9" },
      { name: "1 oz Sovereign & Maple Coins", image: "https://images.unsplash.com/photo-1621600411688-4be93cd68504?w=150&auto=format&fit=crop&q=80", tag: "Investment Grade" },
      { name: "Cast Kilobars (1000g)", image: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=150&auto=format&fit=crop&q=80", tag: "Institutional" },
      { name: "Zurich Vault Depository", image: "https://images.unsplash.com/photo-1565372195458-9de0b320ef04?w=150&auto=format&fit=crop&q=80", tag: "Allocated" },
    ],
    cta: "Explore Bullion",
  },
};

// 4 Left-Side Filter Categories (Images 1, 2, 3, 4 from Reference)
const MEGA_TABS = [
  { id: "Category", label: "Category" },
  { id: "Price", label: "Price" },
  { id: "Occasion", label: "Occasion" },
  { id: "Gender", label: "Gender" },
];

// Price Card Filter Options (Image 2)
const PRICE_CARDS = [
  { label: "< €1,000", min: 0, max: 1000, tag: "Accessible Luxury", image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=300&auto=format&fit=crop&q=80" },
  { label: "€1,000 - €3,000", min: 1000, max: 3000, tag: "Fine Joaillerie", image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=300&auto=format&fit=crop&q=80" },
  { label: "€3,000 - €6,000", min: 3000, max: 6000, tag: "Statement Masterpieces", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=300&auto=format&fit=crop&q=80" },
  { label: "€6,000 & Above", min: 6000, max: null, tag: "Royal High Jewelry", image: "https://images.unsplash.com/photo-1611591475879-11c5d985a67f?w=300&auto=format&fit=crop&q=80" },
];

// Occasion Filter Options (Image 3)
const OCCASION_CARDS = [
  { label: "Office Wear", tag: "Subtle Elegance", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80" },
  { label: "Modern Wear", tag: "Chic Evening", image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80" },
  { label: "Casual Wear", tag: "Everyday Luxury", image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&auto=format&fit=crop&q=80" },
  { label: "Traditional & Bridal", tag: "Ceremonial Royal", image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80" },
];

// Gender Filter Options (Image 4)
const GENDER_CARDS = [
  { label: "Women", tag: "Haute Joaillerie & Solitaires", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80" },
  { label: "Men", tag: "Royal Chains & Signet Rings", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80" },
  { label: "Kids & Teens", tag: "Delicate Keepsakes", image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80" },
];

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const isExperiencePage = pathname?.includes("/experience");
  const isDashboardPage = pathname?.includes("/dashboard");
  const isTryOnPage = pathname?.includes("/try-on");
  const isStorePage = pathname?.includes("/store/");
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, isAuthenticated, logout } = useCustomerAuth();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountRef = useRef(null);

  // Mega-Menu State
  const [activeMegaCategory, setActiveMegaCategory] = useState(null);
  const [activeMegaTab, setActiveMegaTab] = useState("Category");
  const megaMenuTimeoutRef = useRef(null);

  // Mobile Drawer & Portal State
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccordionCategory, setMobileAccordionCategory] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Right-Side "More" Drawer Modal State (Storefront Style with Drill-Down Navigation)
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);
  const [drawerActiveCategory, setDrawerActiveCategory] = useState(null);

  // Tanishq-Style Rotating Search Placeholders
  const ROTATING_SEARCH_PROMPTS = [
    "Search for gold necklace...",
    "Search for diamond solitaire rings...",
    "Search for 22k bridal bangles...",
    "Search for daily wear earrings...",
    "Try: Find me a gold ring under €1,000...",
    "Search for mangalsutra & pendants...",
  ];
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_SEARCH_PROMPTS.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [ROTATING_SEARCH_PROMPTS.length]);

  // Live Search State (Tanishq Pattern & AI Intent Parsing)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [searchCategories, setSearchCategories] = useState([]);
  const [searchAiIntent, setSearchAiIntent] = useState(null);
  const [totalSearchMatches, setTotalSearchMatches] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [zeroStateData, setZeroStateData] = useState({ trending_searches: [], popular_categories: [] });
  const [isListening, setIsListening] = useState(false);
  const [visualModalOpen, setVisualModalOpen] = useState(false);
  const [visualImageFile, setVisualImageFile] = useState(null);
  const [visualImagePreview, setVisualImagePreview] = useState(null);
  const [isVisualSearching, setIsVisualSearching] = useState(false);
  const searchContainerRef = useRef(null);

  const handleVisualFileSelect = (file) => {
    if (!file) return;
    setVisualImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setVisualImagePreview(e.target?.result);
    };
    reader.readAsDataURL(file);
  };

  const handleVisualSearchSubmit = async () => {
    if (!visualImageFile && !visualImagePreview) return;
    setIsVisualSearching(true);
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    let matchedTag = "gold ring";

    try {
      if (visualImageFile) {
        const formData = new FormData();
        formData.append("image", visualImageFile);
        const res = await fetch(`${apiBase}/api/search/visual`, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: formData,
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.matched_tag) {
            matchedTag = String(json.matched_tag);
          }
          if (typeof window !== "undefined" && Array.isArray(json?.data)) {
            sessionStorage.setItem(
              "neos_visual_search_payload",
              JSON.stringify({
                matched_tag: matchedTag,
                products: json.data,
                created_at: Date.now(),
              })
            );
          }
        }
      }
    } catch (err) {
      console.warn("Visual search API error:", err);
    } finally {
      saveRecentSearch(`Photo: ${matchedTag}`);
      setVisualModalOpen(false);
      setSearchFocused(false);
      setIsVisualSearching(false);
      router.push(`/search?q=${encodeURIComponent(matchedTag)}&visual=1`);
    }
  };

  const clearVisualImage = () => {
    setVisualImageFile(null);
    setVisualImagePreview(null);
  };

  // Load Recent Searches from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem("neos_recent_searches");
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch (_) {}
  }, []);

  const saveRecentSearch = (term) => {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    const updated = [clean, ...recentSearches.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(updated);
    try {
      localStorage.setItem("neos_recent_searches", JSON.stringify(updated));
    } catch (_) {}
  };

  const removeRecentSearch = (term, e) => {
    if (e) e.stopPropagation();
    const updated = recentSearches.filter((item) => item !== term);
    setRecentSearches(updated);
    try {
      localStorage.setItem("neos_recent_searches", JSON.stringify(updated));
    } catch (_) {}
  };

  const clearAllRecentSearches = (e) => {
    if (e) e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem("neos_recent_searches");
    } catch (_) {}
  };

  // Close live search on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setSearchFocused(false);
        setMobileSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch Zero-State recommendations when search is focused with no query
  useEffect(() => {
    if (!searchFocused || searchQuery.trim().length > 0) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    fetch(`${apiBase}/api/search/live`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (payload?.data) {
          setZeroStateData({
            trending_searches: payload.data.trending_searches || [],
            popular_categories: payload.data.popular_categories || [],
          });
        }
      })
      .catch(() => {});
  }, [searchFocused, searchQuery]);

  // Live Predictive Search query with 200ms debounce
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setSearchSuggestions([]);
      setSearchCategories([]);
      setSearchAiIntent(null);
      setTotalSearchMatches(0);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(() => {
      setIsSearching(true);
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      fetch(`${apiBase}/api/search/live?q=${encodeURIComponent(searchQuery.trim())}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((payload) => {
          if (payload?.data) {
            setSearchResults(payload.data.products || []);
            setSearchSuggestions(payload.data.suggestions || []);
            setSearchCategories(payload.data.categories || []);
            setSearchAiIntent(payload.data.ai_intent || null);
            setTotalSearchMatches(payload.data.total_matches || 0);
          } else {
            setSearchResults([]);
            setSearchSuggestions([]);
            setSearchCategories([]);
            setSearchAiIntent(null);
            setTotalSearchMatches(0);
          }
          setIsSearching(false);
        })
        .catch(() => {
          setIsSearching(false);
        });
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e, explicitQuery) => {
    if (e) e.preventDefault();
    const targetQuery = explicitQuery !== undefined ? explicitQuery : searchQuery;
    if (!targetQuery || !targetQuery.trim()) return;
    const clean = targetQuery.trim();
    saveRecentSearch(clean);
    setSearchFocused(false);
    setMobileSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(clean)}`);
  };

  // Voice Search via Web Speech Recognition API
  const handleVoiceSearch = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice Search is supported in modern browsers like Google Chrome, Edge, and Safari.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setSearchFocused(true);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setSearchQuery(transcript);
          setIsListening(false);
          handleSearchSubmit(null, transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.warn("Speech recognition error:", err);
      setIsListening(false);
    }
  };

  // Close more drawer on route change
  useEffect(() => {
    setMoreDrawerOpen(false);
    setDrawerActiveCategory(null);
  }, [pathname]);

  // Lock body scroll when moreDrawerOpen is true
  useEffect(() => {
    if (typeof document !== "undefined") {
      if (moreDrawerOpen) {
        document.body.style.overflow = "hidden";
      } else if (!mobileMenuOpen) {
        document.body.style.overflow = "";
      }
    }
    return () => {
      if (typeof document !== "undefined") {
        document.body.style.overflow = "";
      }
    };
  }, [moreDrawerOpen, mobileMenuOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close mega menu and mobile drawer on route change
  useEffect(() => {
    setActiveMegaCategory(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Dynamic Categories from Backend Database API
  const [apiCategories, setApiCategories] = useState(DEFAULT_CATEGORIES);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [activeCategory, setActiveCategory] = useState("All Jewellery");
  const [dynamicSubcategories, setDynamicSubcategories] = useState({});

  // Fetch Categories from Database API
  useEffect(() => {
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    fetch(`${apiBase}/api/products/categories?top_menu=1`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload?.data) return;
        const list = Array.isArray(payload.data) ? payload.data : [];
        if (list.length > 0) {
          const subMap = {};
          const catList = [];

          for (const item of list) {
            const rawName = typeof item?.name === "string" ? item.name.trim() : "";
            if (rawName) {
              const children = Array.isArray(item.children) ? item.children.map((child) => ({
                id: child.id,
                name: child.name,
                slug: child.slug,
                tag: child.description || "",
                image: child.image || child.icon || null,
              })) : [];

              subMap[rawName] = children;

              catList.push({
                id: item.id,
                name: rawName,
                slug: item.slug || rawName.toLowerCase().replace(/\s+/g, "-"),
                products_count: item.products_count,
                parent_id: item.parent_id,
                order: item.order ?? 0,
                image: item.image || item.icon || null,
                description: item.description || "",
                hasMega: children.length > 0 || true,
                children: children,
              });
            }
          }

          setApiCategories(catList);
          setCategories(catList);
          setDynamicSubcategories(subMap);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch categories from DB API:", err);
      });

    return () => {
      active = false;
    };
  }, []);

  // Fetch Live Auctions Active Counter from DB API
  const [activeAuctionsCount, setActiveAuctionsCount] = useState(0);
  useEffect(() => {
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

    fetch(`${apiBase}/api/auctions?status=active`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active) return;
        const total = Array.isArray(payload?.data)
          ? payload.data.length
          : payload?.meta?.total || 0;
        setActiveAuctionsCount(total);
      })
      .catch(() => { });

    return () => {
      active = false;
    };
  }, []);

  // Synchronize Active Category with Route
  useEffect(() => {
    if (typeof window === "undefined") return;
    const selected = new URLSearchParams(window.location.search).get("category");
    if (selected) {
      setActiveCategory(selected);
    } else if (!pathname?.replace(/\/+$/, "").endsWith("/shop")) {
      setActiveCategory("");
    } else {
      setActiveCategory("All Jewellery");
    }
  }, [pathname]);

  const selectCategory = useCallback((categoryName, categorySlug) => {
    setActiveCategory(categoryName);
    setActiveMegaCategory(null);
    setMobileMenuOpen(false);
    const isShopPage = pathname?.replace(/\/+$/, "").endsWith("/shop");

    const isAll = categoryName === "All Pieces" || categoryName === "All Jewellery" || categorySlug === "all-jewellery" || !categoryName;
    const targetSlug = isAll ? "" : (categorySlug || categoryName);

    if (isShopPage) {
      window.dispatchEvent(
        new CustomEvent("neos:shop-category", { detail: targetSlug || "All Pieces" })
      );
      const url = new URL(window.location.href);
      if (!targetSlug) url.searchParams.delete("category");
      else url.searchParams.set("category", targetSlug);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      document.getElementById("products-section")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }

    const query = !targetSlug ? "" : `?category=${encodeURIComponent(targetSlug)}`;
    router.push(`/shop/${query}`);
  }, [pathname, router]);

  // Mega-Menu Hover Intent Handlers with 160ms Debounce
  const handleCategoryMouseEnter = (catName) => {
    if (megaMenuTimeoutRef.current) {
      clearTimeout(megaMenuTimeoutRef.current);
    }
    setActiveMegaCategory(catName);
    setActiveMegaTab("Category");
  };

  const handleFilterClick = (type, item) => {
    setActiveMegaCategory(null);
    if (type === "Price") {
      if (item.min === 0 && item.max) {
        router.push(`/shop/?maxPrice=${item.max}`);
      } else if (item.min && !item.max) {
        router.push(`/shop/?minPrice=${item.min}`);
      } else if (item.min && item.max) {
        router.push(`/shop/?minPrice=${item.min}&maxPrice=${item.max}`);
      }
    } else if (type === "Metal & Stones") {
      router.push(`/shop/?metal=${encodeURIComponent(item.label)}`);
    } else {
      router.push(`/shop/?category=${encodeURIComponent(activeMegaCategory)}&q=${encodeURIComponent(item.label)}`);
    }
  };

  const handleCategoryMouseLeave = () => {
    megaMenuTimeoutRef.current = setTimeout(() => {
      setActiveMegaCategory(null);
    }, 180);
  };

  const handleMegaMenuMouseEnter = () => {
    if (megaMenuTimeoutRef.current) {
      clearTimeout(megaMenuTimeoutRef.current);
    }
  };

  const handleMegaMenuMouseLeave = () => {
    megaMenuTimeoutRef.current = setTimeout(() => {
      setActiveMegaCategory(null);
    }, 180);
  };

  if (isExperiencePage || isDashboardPage || isTryOnPage) return null;

  const matchedCat = activeMegaCategory
    ? apiCategories.find((c) => c.name === activeMegaCategory || c.slug === activeMegaCategory)
    : null;
  const staticEd = activeMegaCategory ? CATEGORY_EDITORIAL_MAP[activeMegaCategory] : null;

  const currentEditorial = activeMegaCategory
    ? {
      subtitle: staticEd?.subtitle || matchedCat?.description || `Mastercrafted ${activeMegaCategory} Collections & Masterpieces`,
      image: matchedCat?.image || staticEd?.image || "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=700&auto=format&fit=crop&q=80",
      quote: staticEd?.quote || `Discover Timeless Crafted ${activeMegaCategory}`,
      bannerTitle: staticEd?.bannerTitle || `${activeMegaCategory} for You — Crafted with Precision, Designed for Elegance.`,
      bannerSubtitle: staticEd?.bannerSubtitle || "Explore Curated Certified Masterpieces Handcrafted by Master Goldsmiths.",
      subcategories: (dynamicSubcategories[activeMegaCategory] && dynamicSubcategories[activeMegaCategory].length > 0)
        ? dynamicSubcategories[activeMegaCategory]
        : (staticEd?.subcategories || []),
      features: staticEd?.features || [
        "GIA / LBMA Authenticated",
        "Tamper-Evident Security Seals",
        "Digital Product Passport Ledger",
        "Fully Insured Delivery",
      ],
      cta: staticEd?.cta || `Explore ${activeMegaCategory}`,
    }
    : null;

  return (
    <>
      <header
        className={`neos-header ${isStorePage ? "neos-header-store-mode" : ""}`}
        onMouseLeave={handleCategoryMouseLeave}
      >
        {/* ================================================================
            ROW 1: LOGO | LIVE SEARCH BAR | ACTIONS SUITE (PATTERN FROM IMAGE 5)
        ================================================================ */}
        <div className="neos-header-top-row">
          <div className="neos-header-top-inner">
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              className="neos-mobile-toggle-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Navigation Menu"
            >
              <span className={`hamburger-bar ${mobileMenuOpen ? "open" : ""}`} />
              <span className={`hamburger-bar ${mobileMenuOpen ? "open" : ""}`} />
              <span className={`hamburger-bar ${mobileMenuOpen ? "open" : ""}`} />
            </button>

            {/* Brand Luxury Hallmark Logo */}
            <Link href="/" className="neos-header-logo" aria-label="NEOS7 Gold Home">
              <img src={siteAsset("logo1.png")} alt="NEOS7 Gold Haute Joaillerie" />
            </Link>

            {/* TANISHQ-STYLE LIVE SEARCH BAR (Visual Search, Voice Search & AI Intent) */}
            <div className={`neos-header-search-wrap ${mobileSearchOpen ? "mobile-search-active" : ""}`} ref={searchContainerRef}>
              {mobileSearchOpen && (
                <button
                  type="button"
                  className="mobile-search-back-btn"
                  onClick={() => {
                    setMobileSearchOpen(false);
                    setSearchFocused(false);
                  }}
                  aria-label="Back to Header"
                  title="Close Search"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                </button>
              )}
              <form onSubmit={handleSearchSubmit} className={`neos-search-form ${isListening ? "listening-active" : ""}`}>
                <button type="submit" className="search-icon-lens-btn" aria-label="Submit Search" title="Search">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </button>
                <input
                  type="text"
                  className="neos-search-input"
                  placeholder={isListening ? "Listening... Speak your request" : ROTATING_SEARCH_PROMPTS[placeholderIndex]}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  aria-label="Search Fine Jewellery & Bullion"
                />

                {searchQuery && (
                  <button
                    type="button"
                    className="neos-search-clear-btn"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchResults([]);
                      setSearchSuggestions([]);
                      setSearchCategories([]);
                      setSearchAiIntent(null);
                    }}
                    aria-label="Clear Search"
                  >
                    ✕
                  </button>
                )}

                {/* Tanishq Camera Visual Search Trigger */}
                <button
                  type="button"
                  className="neos-search-icon-btn camera-btn"
                  onClick={() => {
                    setSearchFocused(false);
                    setVisualModalOpen(true);
                  }}
                  title="Visual Search: Upload jewelry photo"
                  aria-label="Visual Search by Image"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                    <circle cx="12" cy="13" r="4"/>
                  </svg>
                </button>

                {/* Tanishq Microphone Voice Search Trigger */}
                <button
                  type="button"
                  className={`neos-search-icon-btn mic-btn ${isListening ? "is-active-mic" : ""}`}
                  onClick={handleVoiceSearch}
                  title={isListening ? "Listening... Click to stop" : "Voice Search: Speak your query"}
                  aria-label="Voice Search"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                    <line x1="12" y1="19" x2="12" y2="23"/>
                    <line x1="8" y1="23" x2="16" y2="23"/>
                  </svg>
                  {isListening && <span className="mic-wave-pulse" />}
                </button>
              </form>

              {/* TANISHQ LIVE SEARCH DROPDOWN */}
              {searchFocused && (
                <div className="neos-live-search-dropdown tanishq-search-dropdown">
                  {/* CASE 1: ZERO-STATE (Focused with empty query) */}
                  {!searchQuery.trim() && (
                    <div className="neos-search-zero-state">
                      {/* Recent Searches (From localStorage) */}
                      {recentSearches.length > 0 && (
                        <div className="zero-state-section recent-searches-section">
                          <div className="zero-state-header">
                            <span className="section-title">
                              <span className="title-icon">🕒</span> Recent Searches
                            </span>
                            <button
                              type="button"
                              className="clear-all-recent-btn"
                              onClick={clearAllRecentSearches}
                            >
                              Clear All
                            </button>
                          </div>
                          <div className="recent-searches-list">
                            {recentSearches.map((term, idx) => (
                              <div
                                key={idx}
                                className="recent-search-pill"
                                onClick={() => {
                                  setSearchQuery(term);
                                  handleSearchSubmit(null, term);
                                }}
                              >
                                <span className="recent-term-text">{term}</span>
                                <button
                                  type="button"
                                  className="remove-recent-btn"
                                  onClick={(e) => removeRecentSearch(term, e)}
                                  title="Remove"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Trending Searches */}
                      <div className="zero-state-section trending-searches-section">
                        <div className="zero-state-header">
                          <span className="section-title">
                            <span className="title-icon">🔥</span> Trending Searches
                          </span>
                        </div>
                        <div className="trending-chips-wrap">
                          {(zeroStateData.trending_searches.length > 0
                            ? zeroStateData.trending_searches
                            : [
                                { label: "Diamond Solitaire Rings", query: "diamond solitaire ring" },
                                { label: "22K Gold Bangles", query: "22k gold bangles" },
                                { label: "Tennis Bracelets", query: "tennis bracelet" },
                                { label: "Bridal Chokers", query: "bridal choker" },
                                { label: "Men's Gold Chains", query: "mens gold chain" },
                              ]
                          ).map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              className="trending-chip"
                              onClick={() => {
                                setSearchQuery(item.query);
                                handleSearchSubmit(null, item.query);
                              }}
                            >
                              <span className="chip-fire">🔥</span>
                              <span>{item.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Popular Visual Category Tiles */}
                      {zeroStateData.popular_categories.length > 0 && (
                        <div className="zero-state-section popular-categories-section">
                          <div className="zero-state-header">
                            <span className="section-title">Popular Categories</span>
                          </div>
                          <div className="popular-categories-grid">
                            {zeroStateData.popular_categories.map((cat) => (
                              <div
                                key={cat.id}
                                className="popular-category-tile"
                                onClick={() => {
                                  setSearchFocused(false);
                                  router.push(`/shop/?category=${encodeURIComponent(cat.slug || cat.name)}`);
                                }}
                              >
                                <div className="category-tile-circle">
                                  <img
                                    src={cat.image || siteAsset("logo1.png")}
                                    alt={cat.name}
                                    onError={(e) => {
                                      e.currentTarget.src = "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=80&auto=format&fit=crop&q=80";
                                    }}
                                  />
                                </div>
                                <span className="category-tile-name">{cat.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* CASE 2: TYPING STATE (Query >= 2 chars) */}
                  {searchQuery.trim().length >= 2 && (
                    <>
                      {isSearching ? (
                        <div className="live-search-loading">
                          <span className="search-spinner" />
                          <span>Searching haute joaillerie catalog...</span>
                        </div>
                      ) : (
                        <div className="live-search-content-wrap">
                          {/* AI Intent Interpretation Banner (Requirement #13) */}
                          {searchAiIntent?.is_ai && (
                            <div className="live-search-ai-banner">
                              <div className="ai-banner-badge">
                                <span>✨ AI Assistant Filter</span>
                              </div>
                              <div className="ai-banner-text">
                                <strong>{searchAiIntent.summary}</strong>
                                <span className="ai-banner-sub">
                                  Natural query parsed from verified marketplace catalog
                                </span>
                              </div>
                            </div>
                          )}

                          {/* 2-Column Tanishq Predictive Layout */}
                          <div className="tanishq-two-col-layout">
                            {/* Left Column: Autocomplete Suggestions & Matching Categories */}
                            <div className="tanishq-search-left-col">
                              {searchSuggestions.length > 0 && (
                                <div className="suggestions-group">
                                  <span className="col-subheading">Suggestions</span>
                                  <ul className="suggestions-list">
                                    {searchSuggestions.map((sug, idx) => (
                                      <li
                                        key={idx}
                                        className="suggestion-item"
                                        onClick={() => {
                                          setSearchQuery(sug.query);
                                          handleSearchSubmit(null, sug.query);
                                        }}
                                      >
                                        <span className="sug-icon">🔍</span>
                                        <span className="sug-text">{sug.text}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {searchCategories.length > 0 && (
                                <div className="categories-match-group">
                                  <span className="col-subheading">Categories</span>
                                  <ul className="cat-match-list">
                                    {searchCategories.map((cat) => (
                                      <li
                                        key={cat.id}
                                        className="cat-match-item"
                                        onClick={() => {
                                          setSearchFocused(false);
                                          router.push(`/shop/?category=${encodeURIComponent(cat.slug || cat.name)}`);
                                        }}
                                      >
                                        <span className="cat-folder-icon">📁</span>
                                        <span className="cat-name">{cat.name}</span>
                                        <span className="cat-arrow">→</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>

                            {/* Right Column: Live Product Preview Cards */}
                            <div className="tanishq-search-right-col">
                              <span className="col-subheading">
                                Matching Pieces {totalSearchMatches > 0 ? `(${totalSearchMatches})` : ""}
                              </span>
                              {searchResults.length > 0 ? (
                                <div className="live-products-mini-grid">
                                  {searchResults.map((item) => (
                                    <Link
                                      key={item.id}
                                      href={`/shop/${encodeURIComponent(item.slug || item.id)}/`}
                                      className="live-product-mini-card"
                                      onClick={() => {
                                        saveRecentSearch(searchQuery);
                                        setSearchFocused(false);
                                      }}
                                    >
                                      <div className="mini-card-thumb-wrap">
                                        <img
                                          src={item.image || "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=100&auto=format&fit=crop&q=80"}
                                          alt={item.title}
                                          className="mini-card-thumb"
                                          onError={(e) => {
                                            e.currentTarget.src = "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=100&auto=format&fit=crop&q=80";
                                          }}
                                        />
                                        {item.purity && (
                                          <span className="mini-card-purity">{item.purity}</span>
                                        )}
                                      </div>
                                      <div className="mini-card-details">
                                        <span className="mini-card-title">{item.title}</span>
                                        {item.is_ai_match && (
                                          <span className="ai-pick-tag">✨ AI Pick</span>
                                        )}
                                        <div className="mini-card-pricing">
                                          <span className="mini-card-price">
                                            €{Number(item.price).toLocaleString()}
                                          </span>
                                          {item.compare_at_price && item.compare_at_price > item.price && (
                                            <span className="mini-card-strike">
                                              €{Number(item.compare_at_price).toLocaleString()}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </Link>
                                  ))}
                                </div>
                              ) : (
                                <div className="live-search-no-products">
                                  <p>No exact pieces found for &quot;{searchQuery}&quot;</p>
                                  <span className="no-products-hint">Try searching &quot;gold&quot;, &quot;diamond&quot; or natural queries like &quot;rings under €1,000&quot;</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Footer CTA */}
                          <div className="live-search-footer">
                            <button
                              type="button"
                              className="live-search-view-all"
                              onClick={(e) => handleSearchSubmit(e)}
                            >
                              <span>View all {totalSearchMatches} results for &quot;{searchQuery}&quot;</span>
                              <span className="arrow">→</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Action Suite: Live Auctions, Virtual Try-On, Bag & Account */}
            <div className="neos-header-actions">
              {/* Live Auctions Entry with Pulsating Ruby Beacon */}
              <Link
                href="/auctions/"
                className="neos-header-auction-btn desktop-only-btn"
                title="Browse Live Auctions & Place Bids"
              >
                <span className="auction-live-beacon" />
                <span>Auctions</span>
                {activeAuctionsCount > 0 && (
                  <span className="auction-count-pill">{activeAuctionsCount}</span>
                )}
              </Link>

              {/* Dedicated Virtual AR Try-On Studio */}
              <Link
                href="/try-on/"
                className="neos-header-3d-btn desktop-only-btn"
                title="Launch Virtual AR Try-On Studio"
              >
                <span className="sparkle">📷</span>
                <span className="label">Virtual Try-On</span>
              </Link>

              {/* Mobile Search Trigger Icon (Visible on mobile/tablet) */}
              <button
                type="button"
                className="neos-header-icon-link neos-mobile-search-trigger"
                onClick={() => {
                  setMobileSearchOpen((prev) => !prev);
                  setSearchFocused(true);
                }}
                aria-label="Search"
                title="Search Fine Jewellery & Bullion"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>

              {/* Wishlist */}
              <Link
                href="/dashboard/customer/wishlist/"
                className="neos-header-icon-link"
                aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ""}`}
                title="Curated Wishlist"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                {wishlistCount > 0 && <span className="neos-badge-count">{wishlistCount}</span>}
              </Link>

              {/* Checkout Bag */}
              <Link
                href="/shop/cart/"
                className="neos-header-icon-link"
                aria-label={`Shopping bag${cartCount ? `, ${cartCount} items` : ""}`}
                title="Shopping Bag"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 8h12l1 13H5L6 8Z" />
                  <path d="M9 8V6a3 3 0 0 1 6 0v2" />
                </svg>
                {cartCount > 0 && <span className="neos-badge-count">{cartCount}</span>}
              </Link>

              {/* Customer Account Entry */}
              <div className="neos-header-account-wrap" ref={accountRef}>
                {isAuthenticated ? (
                  <button
                    type="button"
                    className={`neos-header-account-btn ${accountMenuOpen ? "active" : ""}`}
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-label="Collector Account Menu"
                    title={`Signed in as ${user?.name}`}
                  >
                    <span className="account-crown-icon">👑</span>
                    <span className="account-name desktop-only-text">{user?.name?.split(" ")[0] || "Collector"}</span>
                    <svg viewBox="0 0 24 24" className="chevron-icon desktop-only-text" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                ) : (
                  <Link
                    href="/login/"
                    className="neos-header-icon-link"
                    title="Collector Sign In / Register"
                    aria-label="Collector Sign In"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </Link>
                )}

                {/* High-End VIP Collector Dropdown Menu */}
                {isAuthenticated && accountMenuOpen && (
                  <div className="neos-account-dropdown">
                    <div className="dropdown-user-info">
                      <div className="dropdown-user-name">
                        <span>{user?.name}</span>
                        <span className="dropdown-tier-badge">VIP Collector</span>
                      </div>
                      <p className="dropdown-user-email">{user?.email}</p>
                    </div>

                    <Link
                      href="/dashboard/customer/"
                      className="dropdown-item"
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <span className="dropdown-icon">👑</span>
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      href="/dashboard/customer/orders/"
                      className="dropdown-item"
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <span className="dropdown-icon">📦</span>
                      <span>My Orders</span>
                    </Link>

                    <Link
                      href="/dashboard/customer/wishlist/"
                      className="dropdown-item"
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <span className="dropdown-icon">❤️</span>
                      <span>My Wishlist</span>
                    </Link>

                    <Link
                      href="/dashboard/customer/settings/"
                      className="dropdown-item"
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <span className="dropdown-icon">⚙️</span>
                      <span>Account Settings</span>
                    </Link>

                    <div className="dropdown-divider" />

                    <button
                      type="button"
                      className="dropdown-logout-btn"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        logout();
                      }}
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            ROW 2: SUB-HEADER TOP MENU CATEGORY BAR (ALL 10 TABS - DESKTOP & MOBILE SCROLL)
            All Jewellery , Earrings , Necklace , Rings , Pendants , Bracelets , TryOn, Bullion , Auction, More
        ================================================================ */}
        <div className="neos-header-nav-row">
          <div className="neos-header-nav-inner">
            <nav className="neos-header-nav-tabs" aria-label="Haute Joaillerie & Bullion Categories">
              {/* 1. Dynamic Parent Categories from Database API */}
              {apiCategories.map((cat) => {
                const isTabActive =
                  activeCategory === cat.name ||
                  ((cat.name === "All Jewellery" || cat.name === "All Pieces") && (activeCategory === "All Pieces" || activeCategory === "All Jewellery" || !activeCategory)) ||
                  activeCategory === cat.slug;
                const isHovered = activeMegaCategory === cat.name;

                return (
                  <div
                    key={`nav-cat-${cat.id || cat.slug}`}
                    className="nav-tab-item-wrapper"
                    onMouseEnter={() => handleCategoryMouseEnter(cat.name)}
                  >
                    <button
                      type="button"
                      className={`nav-tab-item ${isTabActive ? "active" : ""} ${isHovered ? "hover-active" : ""}`}
                      onClick={() => selectCategory(cat.name, cat.slug)}
                      aria-label={cat.name}
                    >
                      <span>{cat.name}</span>
                      {cat.hasMega && (
                        <svg
                          viewBox="0 0 24 24"
                          className={`cat-chevron ${isHovered ? "open" : ""}`}
                          aria-hidden="true"
                        >
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      )}
                    </button>
                  </div>
                );
              })}

              {/* 2. Experience & Feature Utility Links */}
              <Link
                href="/try-on/"
                className={`nav-tab-item ${pathname?.includes("/try-on") ? "active" : ""}`}
              >
                <span>TryOn</span>
              </Link>

              <Link
                href="/auctions/"
                className={`nav-tab-item ${pathname?.includes("/auctions") ? "active" : ""}`}
              >
                <span>Auction</span>
              </Link>

              {/* 3. More Menu Slide-Over Drawer Toggle */}
              <button
                type="button"
                className="nav-tab-item nav-tab-more"
                onClick={() => setMoreDrawerOpen(true)}
                aria-label="More Collections & Services"
              >
                <span>More</span>
                <svg viewBox="0 0 24 24" className="cat-chevron" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
            </nav>
          </div>
        </div>

        {/* ================================================================
          SCREEN 1-4 PATTERN: FULL WIDTH WITH 0 BORDER RADIUS STYLE MEGA-MENU
        ================================================================ */}
        {activeMegaCategory && currentEditorial && (
          <div
            className="neos-mega-menu-wrapper"
            onMouseEnter={handleMegaMenuMouseEnter}
            onMouseLeave={handleMegaMenuMouseLeave}
          >
            <div className="neos-mega-menu-inner">
              {/* Left Column: 4 Vertical Filter Tabs (Category, Price, Occasion, Gender) */}
              <div className="mega-tabs-sidebar">
                {MEGA_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`mega-tab-btn ${activeMegaTab === tab.id ? "active" : ""}`}
                    onClick={() => setActiveMegaTab(tab.id)}
                    onMouseEnter={() => setActiveMegaTab(tab.id)}
                  >
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Middle Column: Dynamic Options Grid + Bottom Promo Banner */}
              <div className="mega-middle-content">
                {/* 1. Category View (Image 1 Pattern: Circular Thumbnails Grid) */}
                {activeMegaTab === "Category" && (
                  <div className="mega-subcat-grid">
                    {(dynamicSubcategories[activeMegaCategory] || currentEditorial.subcategories || []).map((sub, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="mega-subcat-circle-card"
                        onClick={() => selectCategory(sub.name, sub.slug)}
                      >
                        <img
                          src={sub.image || currentEditorial.image}
                          alt={sub.name}
                          className="mega-subcat-thumb"
                          onError={(e) => {
                            e.currentTarget.src = "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80";
                          }}
                        />
                        <div className="mega-subcat-info">
                          <span className="mega-subcat-label">{sub.name}</span>
                          {sub.tag && <span className="mega-subcat-tag">{sub.tag}</span>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* 2. Price View (Image 2 Pattern: 4 Visual Cards) */}
                {activeMegaTab === "Price" && (
                  <div className="mega-cards-grid mega-cards-grid-4">
                    {PRICE_CARDS.map((card, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="mega-photo-filter-card"
                        onClick={() => handleFilterClick("Price", card)}
                      >
                        <div className="card-img-wrap">
                          <img src={card.image} alt={card.label} />
                        </div>
                        <div className="card-info">
                          <span className="card-title">{card.label}</span>
                          <span className="card-tag">{card.tag}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* 3. Occasion View (Image 3 Pattern: 4 Lifestyle Photo Cards) */}
                {activeMegaTab === "Occasion" && (
                  <div className="mega-cards-grid mega-cards-grid-4">
                    {OCCASION_CARDS.map((card, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="mega-photo-filter-card"
                        onClick={() => handleFilterClick("Occasion", card)}
                      >
                        <div className="card-img-wrap">
                          <img src={card.image} alt={card.label} />
                        </div>
                        <div className="card-info">
                          <span className="card-title">{card.label}</span>
                          <span className="card-tag">{card.tag}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* 4. Gender View (Image 4 Pattern: 3 Lifestyle Photo Cards) */}
                {activeMegaTab === "Gender" && (
                  <div className="mega-cards-grid mega-cards-grid-3">
                    {GENDER_CARDS.map((card, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="mega-photo-filter-card"
                        onClick={() => handleFilterClick("Gender", card)}
                      >
                        <div className="card-img-wrap">
                          <img src={card.image} alt={card.label} />
                        </div>
                        <div className="card-info">
                          <span className="card-title">{card.label}</span>
                          <span className="card-tag">{card.tag}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Bottom Promo Discovery Banner (Screen 1-4 Pattern) */}
                <div className="mega-promo-banner">
                  <div className="mega-promo-left">
                    <img
                      src={currentEditorial.image}
                      alt={activeMegaCategory}
                      className="mega-promo-thumb"
                      onError={(e) => {
                        e.currentTarget.src = "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=150&auto=format&fit=crop&q=80";
                      }}
                    />
                    <div className="mega-promo-text">
                      <h4>{currentEditorial.bannerTitle}</h4>
                      <p>{currentEditorial.bannerSubtitle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mega-promo-btn"
                    onClick={() => selectCategory(activeMegaCategory)}
                  >
                    View All
                  </button>
                </div>
              </div>

              {/* Right Column: Editorial Showcase Card (Screen 1-4 Pattern) */}
              <div className="mega-showcase-box">
                <div
                  className="mega-showcase-card"
                  onClick={() => selectCategory(activeMegaCategory)}
                >
                  <img
                    src={currentEditorial.image}
                    alt={activeMegaCategory}
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=700&auto=format&fit=crop&q=80";
                    }}
                  />
                </div>
                <div className="mega-showcase-meta">
                  <span className="mega-showcase-title">{currentEditorial.quote || "Discover Timeless Crafted Gold Jewellery"}</span>
                  <button
                    type="button"
                    className="mega-showcase-link"
                    onClick={() => selectCategory(activeMegaCategory)}
                  >
                    <span>{currentEditorial.cta || "Explore Now"}</span>
                    <span className="arrow">↗</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ================================================================
          RIGHT-SIDE SLIDE-OVER "MORE" MODAL (PATTERN FROM STORE PAGE)
      ================================================================ */}
      {mounted && typeof document !== "undefined" && moreDrawerOpen &&
        createPortal(
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99999] flex justify-end"
            onClick={() => {
              setMoreDrawerOpen(false);
              setDrawerActiveCategory(null);
            }}
          >
            <aside
              className="w-80 sm:w-96 h-full bg-[#0B0F19] border-l border-slate-800 shadow-2xl flex flex-col text-slate-100 animate-slide-left"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="More Collections Menu"
            >
              {/* TOP BAR: BACK TO STORE / MARKETPLACE */}
              <button
                type="button"
                onClick={() => {
                  setMoreDrawerOpen(false);
                  setDrawerActiveCategory(null);
                }}
                className="w-full px-5 py-4 border-b border-slate-800 bg-[#0E1524] hover:bg-[#141E34] text-cyan-300 hover:text-cyan-200 text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 transition cursor-pointer text-left"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-cyan-400">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
                <span>BACK TO MARKETPLACE</span>
              </button>

              {/* DRAWER CONTENT */}
              <div className="flex-1 overflow-y-auto no-scrollbar">
                {drawerActiveCategory === null ? (
                  /* LEVEL 1: ALL DYNAMIC CATEGORIES FROM API */
                  <div className="py-2">
                    {apiCategories.map((cat) => {
                      const subItems = dynamicSubcategories[cat.name] || cat.children || [];
                      const hasSubs = subItems.length > 0;
                      const isCatActive =
                        activeCategory === cat.name ||
                        ((cat.name === "All Jewellery" || cat.name === "All Pieces") && (activeCategory === "All Pieces" || activeCategory === "All Jewellery"));

                      return (
                        <button
                          key={`more-cat-${cat.id || cat.slug}`}
                          type="button"
                          onClick={() => {
                            if (hasSubs) {
                              setDrawerActiveCategory(cat.name);
                            } else {
                              selectCategory(cat.name, cat.slug);
                              setMoreDrawerOpen(false);
                              setDrawerActiveCategory(null);
                            }
                          }}
                          className={`w-full px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-left transition flex items-center justify-between cursor-pointer border-t border-slate-800/40 ${isCatActive
                            ? "text-amber-300 bg-amber-400/10 font-bold"
                            : "text-slate-200 hover:text-white hover:bg-slate-800/50"
                            }`}
                        >
                          <span>{cat.name}</span>
                          {hasSubs && (
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400 shrink-0 ml-2">
                              <path d="M9 18l6-6-6-6" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  /* LEVEL 2: DRILL-DOWN SUBMENU FOR SELECTED CATEGORY (DYNAMIC FROM API) */
                  <div>
                    {/* Submenu Header with Back to Main Menu */}
                    <button
                      type="button"
                      onClick={() => setDrawerActiveCategory(null)}
                      className="w-full px-6 py-3 border-b border-slate-800 bg-[#080B12] hover:bg-slate-900 text-slate-400 hover:text-white text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-amber-400">
                        <path d="M15 18l-6-6 6-6" />
                      </svg>
                      <span>MAIN MENU</span>
                    </button>

                    <div className="px-6 py-3.5 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
                      <h4 className="text-xs font-serif font-bold text-amber-300 uppercase tracking-wider">
                        {drawerActiveCategory}
                      </h4>
                      <span className="text-[10px] text-slate-500 uppercase tracking-widest font-sans font-semibold">
                        {(dynamicSubcategories[drawerActiveCategory] || []).length} Collections
                      </span>
                    </div>

                    <div className="py-2">
                      {(dynamicSubcategories[drawerActiveCategory] || []).map((subItem, idx) => {
                        const isSubActive = activeCategory === subItem.name;
                        return (
                          <button
                            key={`more-sub-${subItem.id || idx}`}
                            type="button"
                            onClick={() => {
                              selectCategory(subItem.name, subItem.slug);
                              setMoreDrawerOpen(false);
                              setDrawerActiveCategory(null);
                            }}
                            className={`w-full px-6 py-3 text-xs font-medium text-left transition flex items-center justify-between cursor-pointer border-t border-slate-800/40 ${isSubActive
                              ? "text-amber-300 bg-amber-400/10 font-bold"
                              : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                              }`}
                          >
                            <span>{subItem.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>,
          document.body
        )
      }

      {/* ================================================================
        RESPONSIVE LUXURY MOBILE DRAWER (PORTAL TO DOCUMENT BODY)
        Mounted outside the sticky header stacking context so backdrop-filter
        does not clip the drawer to header height!
    ================================================================ */}
      {mounted && typeof document !== "undefined" && mobileMenuOpen
        ? createPortal(
          <div className="neos-mobile-drawer-overlay" onClick={() => setMobileMenuOpen(false)}>
            <div className="neos-mobile-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="mobile-drawer-header">
                <img src={siteAsset("logo1.png")} alt="NEOS7 Gold" className="mobile-drawer-logo" />
                <button
                  type="button"
                  className="mobile-drawer-close"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close Navigation"
                >
                  ✕
                </button>
              </div>

              <div className="mobile-drawer-nav">
                {apiCategories.map((cat) => {
                  const isAccordionOpen = mobileAccordionCategory === cat.name;
                  const subs = dynamicSubcategories[cat.name] || cat.children || [];
                  const hasSubs = subs.length > 0;
                  const isCatActive =
                    activeCategory === cat.name ||
                    ((cat.name === "All Jewellery" || cat.name === "All Pieces") && (activeCategory === "All Pieces" || activeCategory === "All Jewellery"));

                  return (
                    <div key={`mob-cat-${cat.id || cat.slug}`} className="mobile-nav-group">
                      <div className="mobile-nav-item-row">
                        <button
                          type="button"
                          className={`mobile-category-link ${isCatActive ? "active" : ""}`}
                          onClick={() => selectCategory(cat.name, cat.slug)}
                        >
                          {cat.name}
                        </button>

                        {hasSubs && (
                          <button
                            type="button"
                            className={`mobile-accordion-toggle ${isAccordionOpen ? "open" : ""}`}
                            onClick={() =>
                              setMobileAccordionCategory((prev) =>
                                prev === cat.name ? null : cat.name
                              )
                            }
                            aria-label={`Toggle ${cat.name} Subcategories`}
                          >
                            <svg viewBox="0 0 24 24" className="accordion-chevron">
                              <path d="M6 9l6 6 6-6" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {/* Dynamic Accordion Subcategories from API */}
                      {hasSubs && isAccordionOpen && (
                        <div className="mobile-accordion-content">
                          {subs.map((sub, idx) => (
                            <button
                              key={`mob-sub-${sub.id || idx}`}
                              type="button"
                              className="mobile-subcat-link"
                              onClick={() => selectCategory(sub.name, sub.slug)}
                            >
                              <span>{sub.name}</span>
                              {sub.tag && <span className="mobile-subcat-tag">{sub.tag}</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Additional Mobile Navigation Links */}
                <div className="mobile-nav-group pt-2 border-t border-slate-800/60">
                  <Link
                    href="/try-on/"
                    className={`mobile-category-link ${pathname?.includes("/try-on") ? "active" : ""}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    TryOn (Virtual AR)
                  </Link>
                  <Link
                    href="/auctions/"
                    className={`mobile-category-link ${pathname?.includes("/auctions") ? "active" : ""}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Live Auctions
                  </Link>
                </div>
              </div>

              {/* Mobile Actions Drawer Footer */}
              <div className="mobile-drawer-footer">
                <Link
                  href="/auctions/"
                  className="mobile-drawer-btn auction-btn"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span className="auction-live-beacon" />
                  <span>Live Auctions Suite</span>
                </Link>
                <Link
                  href="/dashboard/customer/wishlist/"
                  className="mobile-drawer-btn wishlist-btn"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>❤️ Curated Wishlist {wishlistCount > 0 ? `(${wishlistCount})` : ""}</span>
                </Link>
                {/* <Link
                  href="/experience/"
                  className="mobile-drawer-btn experience-btn"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>✦ 3D Virtual Salon</span>
                </Link> */}
                <Link
                  href="/try-on/"
                  className="mobile-drawer-btn experience-btn"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>📷 Virtual AR Try-On Studio</span>
                </Link>
                {/* <Link
                  href="/live/"
                  className="mobile-drawer-btn"
                  style={{ color: "#EF4444", borderColor: "rgba(239, 68, 68, 0.3)" }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>🔴 C-Live Broadcast Salons</span>
                </Link> */}
              </div>
            </div>
          </div>,
          document.body
        )
        : null}

      {/* ================================================================
          TANISHQ VISUAL SEARCH MODAL (PORTAL TO DOCUMENT.BODY)
      ================================================================ */}
      {mounted && typeof document !== "undefined" && visualModalOpen
        ? createPortal(
          <div
            className="visual-search-modal-backdrop"
            onClick={() => {
              setVisualModalOpen(false);
              clearVisualImage();
            }}
          >
            <div
              className="visual-search-modal-card"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Visual Jewelry Search"
            >
              {/* Modal Top Header */}
              <div className="modal-header">
                <div className="modal-title-wrap">
                  <div className="modal-camera-badge">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                      <circle cx="12" cy="13" r="4"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className="modal-heading">Visual Jewelry Search</h3>
                    <p className="modal-sub">Search our haute joaillerie catalog using any jewelry photo</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => {
                    setVisualModalOpen(false);
                    clearVisualImage();
                  }}
                  aria-label="Close Visual Search"
                >
                  ✕
                </button>
              </div>

              {/* State A: User Has Selected / Uploaded an Image */}
              {visualImagePreview ? (
                <div className="visual-selected-preview-card">
                  <div className="preview-image-wrap">
                    <img src={visualImagePreview} alt="Selected preview" className="preview-img" />
                    <span className="preview-badge">Ready to Search</span>
                  </div>
                  <div className="preview-meta">
                    <span className="preview-filename">{visualImageFile?.name || "Selected Jewelry Photo"}</span>
                    <span className="preview-filesize">
                      {visualImageFile?.size ? `${(visualImageFile.size / 1024).toFixed(1)} KB` : "Image selected"}
                    </span>
                  </div>

                  <div className="preview-actions-row">
                    <button
                      type="button"
                      className="visual-search-cta-btn"
                      onClick={handleVisualSearchSubmit}
                      disabled={isVisualSearching}
                    >
                      {isVisualSearching ? (
                        <>
                          <span className="search-spinner" />
                          <span>Matching Atelier Catalog...</span>
                        </>
                      ) : (
                        <>
                          <span>✨ Find Matching Pieces</span>
                          <span className="arrow">→</span>
                        </>
                      )}
                    </button>
                    <div className="preview-sub-actions">
                      <label className="change-photo-btn">
                        <span>Change Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden-file-input"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleVisualFileSelect(file);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="clear-photo-btn"
                        onClick={clearVisualImage}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* State B: Dropzone / Select Photo */
                <>
                  <label
                    className="visual-dropzone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleVisualFileSelect(file);
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden-file-input"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleVisualFileSelect(file);
                      }}
                    />
                    <div className="dropzone-content">
                      <div className="dropzone-icon-circle">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                      </div>
                      <span className="dropzone-text">Drop a jewelry photo here or click to browse</span>
                      <span className="dropzone-sub">Supports PNG, JPG, WebP up to 10MB</span>
                    </div>
                  </label>

                  {/* Sample Styles Quick Selection */}
                  <div className="sample-searches">
                    <span className="samples-label">Or search with popular sample designs:</span>
                    <div className="sample-tags">
                      {["💍 Solitaire Ring", "✨ Diamond Choker", "📿 Gold Chain", "👑 Royal Bangle"].map((sample, i) => (
                        <button
                          key={i}
                          type="button"
                          className="sample-tag-btn"
                          onClick={() => {
                            setVisualModalOpen(false);
                            clearVisualImage();
                            const cleaned = sample.replace(/^[^\s]+\s+/, "");
                            handleSearchSubmit(null, cleaned);
                          }}
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body
        )
        : null}
    </>
  );
}
