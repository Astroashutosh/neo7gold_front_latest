'use client';

import React from 'react';
import { Sparkles, ShieldCheck, ChevronRight, Eye, Truck, Check } from 'lucide-react';

export interface ShowcaseProduct {
  id: number | string;
  title: string;
  slug?: string;
  price: number;
  image?: string;
  images?: string[];
  sku?: string;
  is_pinned?: boolean;
  flash_price?: number | null;
  purity?: string;
}

interface LiveShowcaseTrayProps {
  products: ShowcaseProduct[];
  activeProductId?: number | string | null;
  onSelectProduct: (product: ShowcaseProduct) => void;
  className?: string;
}

export default function LiveShowcaseTray({
  products = [],
  activeProductId,
  onSelectProduct,
  className = '',
}: LiveShowcaseTrayProps) {
  return (
    <aside
      className={`w-full md:w-72 lg:w-80 h-full flex flex-col bg-[#080B12]/95 border-r border-white/10 select-none overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="p-3.5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
            Showcase Catalog
          </h3>
        </div>
        <span className="text-[10px] font-mono font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-2 py-0.5 rounded-full border border-[#D4AF37]/20">
          {products.length} {products.length === 1 ? 'Piece' : 'Pieces'}
        </span>
      </div>

      {/* Product List Queue */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
        {products.length === 0 ? (
          <div className="py-12 text-center text-zinc-500 text-xs">
            <p>No pieces queued in this showcase yet.</p>
          </div>
        ) : (
          products.map((item, index) => {
            const isActive = String(item.id) === String(activeProductId) || item.is_pinned;
            const displayImage = item.image || item.images?.[0] || '/placeholder.png';
            const effectivePrice = item.flash_price || item.price;

            return (
              <div
                key={item.id}
                onClick={() => onSelectProduct(item)}
                className={`group relative rounded-xl p-2.5 transition-all duration-200 cursor-pointer border ${
                  isActive
                    ? 'bg-gradient-to-r from-[#D4AF37]/15 to-transparent border-[#D4AF37] shadow-lg shadow-[#D4AF37]/10'
                    : 'bg-zinc-950/60 hover:bg-zinc-900/80 border-white/5 hover:border-white/15'
                }`}
              >
                {/* Active Glowing Dot */}
                {isActive && (
                  <div className="absolute top-2 right-2 flex items-center gap-1 bg-[#D4AF37] text-black font-extrabold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full shadow-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping" />
                    <span>ON STAGE</span>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  {/* Thumbnail */}
                  <div className="relative w-14 h-14 rounded-lg bg-black border border-white/10 overflow-hidden shrink-0">
                    <img
                      src={displayImage}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1 left-1 text-[9px] font-mono text-zinc-400 bg-black/70 px-1 rounded">
                      #{index + 1}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <h4
                      className={`text-xs font-semibold truncate ${
                        isActive ? 'text-[#F3E5AB]' : 'text-zinc-200 group-hover:text-white'
                      }`}
                    >
                      {item.title}
                    </h4>

                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xs font-serif font-bold text-white">
                        €{Number(effectivePrice).toLocaleString()}
                      </span>
                      {item.flash_price && item.flash_price < item.price && (
                        <span className="text-[10px] text-zinc-500 line-through">
                          €{Number(item.price).toLocaleString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[10px] text-zinc-400 font-mono">
                      <span>{item.purity || '18K (750)'}</span>
                      {item.sku && <span>• {item.sku}</span>}
                    </div>
                  </div>

                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isActive ? 'text-[#D4AF37] translate-x-0.5' : 'text-zinc-600 group-hover:text-zinc-400'
                    }`}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Reassurance Footer */}
      <div className="p-3 bg-black/50 border-t border-white/10 text-[11px] text-zinc-400 space-y-1.5">
        <div className="flex items-center gap-2 text-emerald-400 font-medium">
          <Truck className="w-3.5 h-3.5" />
          <span>Complimentary Armored Courier</span>
        </div>
        <div className="flex items-center gap-2 text-zinc-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>Zurich Hallmark Assay Guarantee</span>
        </div>
      </div>
    </aside>
  );
}
