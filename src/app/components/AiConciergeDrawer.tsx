"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  X,
  Minus,
  Send,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ExternalLink,
  Check,
  Loader2,
  Scale,
  ChevronLeft,
  ChevronRight,
  Layers,
} from "lucide-react";
import {
  useAiAssistant,
  type VerifiedProduct,
} from "../context/AiAssistantContext";
import { useCart } from "../context/CartContext";
import { useSettings } from "@/context/SettingsContext";
import { siteAsset } from "../site";
import { API_BASE_URL, getProductSlug } from "../shop/data/api";

function resolveThumb(product: VerifiedProduct): string {
  const raw =
    product.image_url ||
    (Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]
      : "");
  if (!raw) return "/neos7gold_marketplace/images/placeholder-jewelry.jpg";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  const origin = API_BASE_URL.replace(/\/api\/?$/, "");
  return `${origin}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

function formatMessageTime(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatKaratBadge(purity?: string | null): string | null {
  if (!purity) return null;
  const p = purity.toLowerCase();
  if (p.includes("750") || p.includes("18k")) return "18K · 750";
  if (p.includes("585") || p.includes("14k")) return "14K · 585";
  if (p.includes("999") || p.includes("24k")) return "24K · 999";
  if (p.includes("375") || p.includes("9k")) return "9K · 375";
  if (p.includes("925")) return "925 · Sterling";
  if (p.includes("950")) return "950 · Platinum";
  return purity.trim();
}

function VerifiedProductCarousel({
  products,
  addedId,
  isLoading,
  formatPrice,
  onQuickAdd,
  onShowSimilar,
}: {
  products: VerifiedProduct[];
  addedId: number | null;
  isLoading: boolean;
  formatPrice: (val: number | string | null | undefined) => string;
  onQuickAdd: (p: VerifiedProduct) => void;
  onShowSimilar: (p: VerifiedProduct) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * (el.clientWidth + 12),
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
          <ShieldCheck size={12} className="text-emerald-400 shrink-0" />
          <span>Verified Catalog</span>
          <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-emerald-300">
            Verified
          </span>
        </div>
        <Link
          href="/shop/"
          className="text-[11px] font-semibold text-[#D4AF37] hover:text-[#F3DE8A] transition"
        >
          View all {products.length} →
        </Link>
      </div>

      <div className="relative group">
        {/* Left Scroll Arrow */}
        <button
          type="button"
          onClick={() => scrollTrack(-1)}
          aria-label="Scroll products left"
          className="absolute left-1 top-[72px] -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-[#0B0E14]/90 border border-amber-500/40 text-amber-300 shadow-lg flex items-center justify-center hover:bg-[#171C28] transition cursor-pointer"
        >
          <ChevronLeft size={15} />
        </button>

        {/* Horizontal Snap Carousel (2 Cards Side-by-Side on Mobile & Desktop) */}
        <div
          ref={trackRef}
          className="flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.map((p) => {
            const attr = p.jewelry_attribute || p.jewelryAttribute;
            const badge = formatKaratBadge(attr?.purity);
            const metaLine = [attr?.metal_type, attr?.certification]
              .filter(Boolean)
              .join(" · ");
            const isAdded = addedId === p.id;
            const productHref = `/shop/${encodeURIComponent(getProductSlug(p))}/`;

            return (
              <div
                key={p.id}
                className="w-[calc(50%-6px)] shrink-0 snap-start rounded-xl border border-slate-800/90 bg-[#11151E] overflow-hidden flex flex-col hover:border-amber-500/45 transition"
              >
                <Link
                  href={productHref}
                  className="relative block h-36 bg-slate-900 overflow-hidden"
                >
                  <img
                    src={resolveThumb(p)}
                    alt={p.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  {badge && (
                    <span className="absolute top-1.5 left-1.5 rounded-md bg-black/80 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-amber-300">
                      {badge}
                    </span>
                  )}
                </Link>

                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400/90 truncate">
                      {metaLine || p.category?.name || "Verified Piece"}
                    </p>
                    <Link
                      href={productHref}
                      className="text-xs font-semibold text-white hover:text-amber-300 line-clamp-1 mt-0.5 transition"
                    >
                      {p.title}
                    </Link>
                    <p className="text-xs font-bold text-amber-300 mt-1">
                      {formatPrice(p.price)}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => onShowSimilar(p)}
                      className="w-full py-1 px-2 rounded-lg border border-amber-500/35 bg-amber-500/5 hover:bg-amber-500/15 text-amber-300 text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-50"
                    >
                      <Layers size={11} />
                      <span>Show Similar</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <Link
                        href={productHref}
                        className="flex-1 py-1 px-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-[10px] font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <ExternalLink size={10} />
                        <span>View</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(p)}
                        title="Add to Cart"
                        aria-label={`Add ${p.title} to Cart`}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                          isAdded
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-[#D4AF37] hover:bg-[#F3DE8A] text-slate-950"
                        }`}
                      >
                        {isAdded ? <Check size={11} /> : <ShoppingBag size={11} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Scroll Arrow */}
        <button
          type="button"
          onClick={() => scrollTrack(1)}
          aria-label="Scroll products right"
          className="absolute right-1 top-[72px] -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-[#0B0E14]/90 border border-amber-500/40 text-amber-300 shadow-lg flex items-center justify-center hover:bg-[#171C28] transition cursor-pointer"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

const WELCOME_QUICK_ACTIONS = [
  {
    label: "585 Gold Rings < €1K",
    prompt: "Find me a 585 gold ring under €1,000 with diamonds.",
  },
  {
    label: "Luxury Necklaces",
    prompt: "Show me luxury necklaces.",
  },
  {
    label: "Wedding Rings",
    prompt: "Find a wedding ring.",
  },
  {
    label: "Gold Bars & Bullion",
    prompt: "Show me certified gold bars and bullion.",
  },
];

export default function AiConciergeDrawer() {
  const {
    isOpen,
    isLoading,
    locale,
    messages,
    suggestedFollowups,
    error,
    setLocale,
    openDrawer,
    closeDrawer,
    sendMessage,
    clearHistory,
  } = useAiAssistant();
  const { addToCart } = useCart();
  const { formatPrice, faviconUrl } = useSettings();

  const [input, setInput] = useState("");
  const [addedId, setAddedId] = useState<number | null>(null);
  const [faviconError, setFaviconError] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const brandFavicon = faviconUrl || siteAsset("favicons/favicon-32x32.png");

  useEffect(() => {
    const t = setTimeout(() => setShowGreeting(true), 1400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeDrawer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput("");
    await sendMessage(text);
  };

  const handleQuickAdd = (p: VerifiedProduct) => {
    const attr = p.jewelry_attribute || p.jewelryAttribute;
    addToCart(
      {
        id: String(p.id),
        name: p.title,
        slug: getProductSlug(p),
        sku: p.sku || `SKU-${p.id}`,
        price: Number(p.price || 0),
        vatRate: Number((p as any).vat_rate ?? 0),
        image: resolveThumb(p),
        quantity: 1,
        purity: attr?.purity || undefined,
        goldWeight: attr?.weight_grams ? `${attr.weight_grams}g` : undefined,
        seller: p.seller?.shop_name || p.seller?.name || undefined,
        category: p.category?.name || undefined,
      },
      1
    );
    setAddedId(p.id);
    setTimeout(() => setAddedId(null), 1600);
  };

  const handleShowSimilar = (p: VerifiedProduct) => {
    const prompt =
      locale === "de"
        ? `Zeige mir ähnliche Produkte wie "${p.title}"`
        : `Find something similar to "${p.title}" but cheaper`;
    sendMessage(prompt, { contextProductId: p.id });
  };

  return (
    <>
      {/* Teardrop Launcher + Floating Interactive Greeting Bubble */}
      {!isOpen && (
        <div
          style={{ position: "fixed", bottom: "18px", right: "16px", zIndex: 9999 }}
          className="flex items-end gap-2.5"
        >
          {showGreeting && (
            <div className="hidden sm:flex items-center gap-2 rounded-2xl rounded-br-sm border border-[#D4AF37]/45 bg-[#0E131E]/95 backdrop-blur-md px-3.5 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.65)] animate-bounce [animation-duration:3s]">
              <button
                type="button"
                onClick={() => {
                  setShowGreeting(false);
                  openDrawer();
                }}
                className="text-left cursor-pointer"
              >
                <p className="text-[11px] font-bold text-[#F3DE8A] leading-tight">
                  {locale === "de" ? "NEOS7 KI-Berater" : "Ask NEOS7 AI Concierge"}
                </p>
                <p className="text-[10px] text-slate-300 leading-tight mt-0.5">
                  {locale === "de"
                    ? "Ringe & Schmuck per Chat finden ✨"
                    : "Need help finding your piece? ✨"}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setShowGreeting(false)}
                aria-label="Dismiss greeting"
                className="p-0.5 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>
          )}

          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-[100px_100px_0px_100px] bg-[#D4AF37]/30 animate-ping [animation-duration:2.8s]"
            />
            <button
              type="button"
              onClick={() => {
                setShowGreeting(false);
                openDrawer();
              }}
              aria-label="Open NEOS7 AI Shopping Concierge"
              title="NEOS7 AI Concierge"
              className="relative w-14 h-14 sm:w-[68px] sm:h-[68px] p-2 sm:p-2.5 rounded-[100px_100px_0px_100px] bg-[#0B0E14] border-[3px] sm:border-4 border-[#D4AF37] text-[#F3DE8A] shadow-[0_10px_30px_rgba(212,175,55,0.45)] hover:scale-105 hover:bg-[#131823] active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
            >
              <Sparkles size={20} className="text-[#D4AF37] sm:w-[22px] sm:h-[22px] animate-pulse" />
              <span className="text-[8px] sm:text-[9px] font-extrabold tracking-wider uppercase text-amber-200 leading-none">
                AI
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Full-Width Bottom Sheet on Mobile (<640px) · Floating 410px Card on Desktop */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="NEOS7 AI Shopping Concierge"
          style={{ position: "fixed", zIndex: 9999 }}
          className="inset-x-0 bottom-0 h-[85dvh] rounded-t-2xl sm:inset-auto sm:bottom-6 sm:right-6 sm:h-auto sm:max-h-[600px] sm:w-[410px] sm:rounded-2xl bg-[#0B0E14] text-slate-100 border-t sm:border border-amber-500/35 shadow-[0_16px_48px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden"
        >
          {/* Compact Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-gradient-to-r from-[#1A150B] via-[#12161F] to-[#0B0E14] border-b border-amber-500/25 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-500/15 border border-[#D4AF37]/60 flex items-center justify-center text-[#D4AF37] shrink-0 overflow-hidden p-1">
                {!faviconError ? (
                  <img
                    src={brandFavicon}
                    alt="NEOS7 Gold"
                    className="w-full h-full object-contain rounded-full"
                    onError={() => setFaviconError(true)}
                  />
                ) : (
                  <Sparkles size={15} />
                )}
              </div>
              <div>
                <h2 className="text-xs font-bold tracking-wide text-white leading-tight">
                  NEOS7 AI Concierge
                </h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-emerald-300 font-medium">
                    Online · Verified Catalog
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLocale(locale === "en" ? "de" : "en")}
                title="Switch assistant language (EN / DE)"
                className="px-1.5 py-0.5 rounded border border-slate-700 hover:border-amber-500/50 text-[10px] font-bold uppercase text-amber-300 transition cursor-pointer"
              >
                {locale}
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearHistory}
                  title="Restart chat"
                  aria-label="Restart chat"
                  className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer"
                >
                  <RotateCcw size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Minimize chat"
                title="Minimize"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close chat"
                title="Close"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Scrollable Body (Compact in Welcome State, Expands with Conversation) */}
          <div
            className={`ai-concierge-scroll flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-[#0B0E14] ${
              messages.length > 0 ? "sm:min-h-[340px]" : ""
            }`}
          >
            {messages.length > 0 && (
              <div className="flex justify-center">
                <span className="px-3 py-0.5 rounded-full border border-amber-500/35 bg-[#12161F] text-[10px] font-medium text-amber-300">
                  Today
                </span>
              </div>
            )}

            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-500/20 bg-[#12161F]/90 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-400">
                    <Sparkles size={13} />
                    <span>Hello! How can I assist you today?</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Ask naturally for gold rings, luxury necklaces, wedding
                    pieces, comparisons, or matching sets. Every card links
                    directly to verified catalog data.
                  </p>
                </div>

                {/* Intentional 2x2 Quick Actions Grid (Eliminates Empty Space) */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-0.5">
                    Popular Searches
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {WELCOME_QUICK_ACTIONS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={isLoading}
                        onClick={() => sendMessage(item.prompt)}
                        className="text-left rounded-xl border border-slate-800 hover:border-amber-500/45 bg-[#11151E] hover:bg-[#161B26] px-3 py-2.5 text-[11px] font-medium text-slate-200 hover:text-amber-300 transition cursor-pointer disabled:opacity-50"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((msg) => {
              const timeStr = formatMessageTime(msg.created_at);
              return (
                <div key={msg.id} className="space-y-2.5">
                  {msg.role === "user" ? (
                    <div className="flex flex-col items-end gap-1">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-3 py-2 text-xs text-amber-50 leading-relaxed">
                        {msg.content}
                      </div>
                      {timeStr && (
                        <span className="text-[10px] text-slate-500 pr-1">
                          {timeStr}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {/* AI Advice Bubble (Clearly Distinguished per Section 13) */}
                      <div className="rounded-xl rounded-tl-sm border border-slate-800 bg-[#12161F] p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                            <Sparkles size={9} />
                            AI Concierge Suggestion
                          </span>
                          {msg.intent === "compare_products" && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                              <Scale size={10} />
                              Comparison
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {msg.content}
                        </p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1">
                          <ShieldCheck
                            size={10}
                            className="text-emerald-400 shrink-0"
                          />
                          <span>
                            AI-generated advice · Specs below are verified
                            catalog data
                          </span>
                        </p>
                      </div>

                      {/* Structured Comparison Matrix */}
                      {msg.comparison_matrix &&
                        Array.isArray(msg.comparison_matrix.items) &&
                        msg.comparison_matrix.items.length >= 2 && (
                          <div className="rounded-xl border border-slate-800 bg-[#0F131B] overflow-x-auto">
                            <table className="w-full text-[11px] text-left border-collapse">
                              <thead>
                                <tr className="border-b border-slate-800 bg-slate-900/70">
                                  <th className="p-2 text-slate-400 font-semibold">
                                    Spec
                                  </th>
                                  {msg.comparison_matrix.items.map((item) => (
                                    <th
                                      key={item.id}
                                      className="p-2 text-amber-300 font-semibold min-w-[105px]"
                                    >
                                      {item.title}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {msg.comparison_matrix.attributes.map((attr) => (
                                  <tr
                                    key={attr.key}
                                    className="border-b border-slate-800/60 last:border-0"
                                  >
                                    <td className="p-2 text-slate-400 font-medium">
                                      {attr.label}
                                    </td>
                                    {msg.comparison_matrix!.items.map((item) => {
                                      const rawVal = item[attr.key];
                                      const displayVal =
                                        attr.key === "price"
                                          ? formatPrice(rawVal)
                                          : rawVal ?? "—";
                                      return (
                                        <td
                                          key={`${attr.key}-${item.id}`}
                                          className="p-2 text-slate-200"
                                        >
                                          {String(displayVal)}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                      {/* Horizontal Product Carousel */}
                      {Array.isArray(msg.verified_products) &&
                        msg.verified_products.length > 0 && (
                          <VerifiedProductCarousel
                            products={msg.verified_products}
                            addedId={addedId}
                            isLoading={isLoading}
                            formatPrice={formatPrice}
                            onQuickAdd={handleQuickAdd}
                            onShowSimilar={handleShowSimilar}
                          />
                        )}

                      {timeStr && (
                        <span className="block text-[10px] text-slate-500 pl-1">
                          {timeStr}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-amber-300 px-1 py-1">
                <Loader2 size={13} className="animate-spin" />
                <span>Searching verified catalog...</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">
                {error}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Single-Row Horizontal Scrollable Chips & Unified Gold-Glow Input Bar */}
          <div className="border-t border-slate-800/90 bg-[#0E121A] px-3 py-2.5 space-y-2 shrink-0">
            {suggestedFollowups.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto whitespace-nowrap pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {suggestedFollowups.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={isLoading}
                    onClick={() => sendMessage(chip)}
                    className="shrink-0 text-[10px] px-2.5 py-1 rounded-full border border-slate-700/80 bg-slate-900/70 hover:border-[#D4AF37]/60 hover:text-amber-300 text-slate-300 transition cursor-pointer disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#141923] pl-3 pr-1.5 py-1.5 focus-within:border-[#D4AF37] focus-within:shadow-[0_0_0_1px_rgba(212,175,55,0.25)] transition"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  locale === "de"
                    ? "Fragen Sie nach 585 Goldringen, Ketten..."
                    : "Ask for 585 gold rings, necklaces..."
                }
                maxLength={500}
                className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="w-7 h-7 rounded-lg bg-[#D4AF37] hover:bg-[#F3DE8A] text-slate-950 flex items-center justify-center transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Send size={13} />
              </button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
