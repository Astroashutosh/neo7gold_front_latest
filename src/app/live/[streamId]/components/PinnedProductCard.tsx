'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingBag, Zap, Flame, Clock, Sparkles, Check, ShieldCheck } from 'lucide-react';
import { ShowcaseProduct } from './LiveShowcaseTray';

interface PinnedProductCardProps {
  product: any;
  onAddToCart: (product: any, selectedVariant?: any) => void;
  onBuyNow: (product: any, selectedVariant?: any) => void;
  flashExpiresAt?: string | null;
  flashPrice?: number | null;
  className?: string;
}

const METAL_TONE_COLORS: Record<string, string> = {
  'Yellow Gold': '#D4AF37',
  'White Gold': '#E5E7EB',
  'Rose Gold': '#E0A899',
  Platinum: '#94A3B8',
};

export default function PinnedProductCard({
  product,
  onAddToCart,
  onBuyNow,
  flashExpiresAt,
  flashPrice,
  className = '',
}: PinnedProductCardProps) {
  if (!product) {
    return (
      <div className={`p-4 rounded-2xl bg-zinc-950/80 border border-white/10 text-center text-zinc-500 text-xs ${className}`}>
        <Sparkles className="w-5 h-5 text-zinc-600 mx-auto mb-2" />
        <p>No featured piece currently pinned by the host.</p>
      </div>
    );
  }

  const variants = product.variants || [];

  // Extract available metal tones & sizes
  const availableTones = useMemo(() => {
    const set = new Set<string>();
    variants.forEach((v: any) => {
      const tone = v.attributes_json?.metal_tone;
      if (tone) set.add(tone);
    });
    return Array.from(set);
  }, [variants]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    variants.forEach((v: any) => {
      const size =
        v.attributes_json?.ring_size ||
        v.attributes_json?.chain_length ||
        v.attributes_json?.wrist_size;
      if (size) set.add(size);
    });
    return Array.from(set);
  }, [variants]);

  const [selectedTone, setSelectedTone] = useState<string>(() => availableTones[0] || 'Yellow Gold');
  const [selectedSize, setSelectedSize] = useState<string>(() => availableSizes[0] || '');
  const [added, setAdded] = useState(false);

  // Active matched variant
  const activeVariant = useMemo(() => {
    if (variants.length === 0) return null;
    return (
      variants.find((v: any) => {
        const toneMatch = !selectedTone || v.attributes_json?.metal_tone === selectedTone;
        const sizeMatch =
          !selectedSize ||
          v.attributes_json?.ring_size === selectedSize ||
          v.attributes_json?.chain_length === selectedSize ||
          v.attributes_json?.wrist_size === selectedSize;
        return toneMatch && sizeMatch;
      }) || variants[0]
    );
  }, [variants, selectedTone, selectedSize]);

  // Flash Sale Countdown Timer
  const [timeLeft, setTimeLeft] = useState<string | null>(null);

  useEffect(() => {
    if (!flashExpiresAt) {
      setTimeLeft(null);
      return;
    }

    const targetTime = new Date(flashExpiresAt).getTime();

    const updateTimer = () => {
      const diff = Math.max(0, targetTime - Date.now());
      if (diff === 0) {
        setTimeLeft(null);
        return;
      }
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [flashExpiresAt]);

  const effectivePrice = flashPrice || (activeVariant?.price ?? product.price);
  const comparePrice = flashPrice ? (activeVariant?.price ?? product.price) : activeVariant?.compare_at_price;
  const displayImage = activeVariant?.image_url || product.image_url || product.images?.[0] || '/placeholder.png';

  const handleAdd = () => {
    onAddToCart(product, activeVariant);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#111624] via-[#0D121F] to-[#0A0D17] border border-[#D4AF37]/40 shadow-2xl p-4 select-none ${className}`}
    >
      {/* Top Banner: Pinned Indicator & Flash Countdown */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] text-[10px] font-bold uppercase tracking-wider">
          <Sparkles className="w-3 h-3" />
          <span>Featured Spotlight</span>
        </div>

        {timeLeft && (
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-mono font-bold tracking-wider animate-pulse shadow-md">
            <Flame className="w-3 h-3" />
            <span>FLASH: {timeLeft}</span>
          </div>
        )}
      </div>

      {/* Main Content: Thumbnail & Titles */}
      <div className="flex gap-3 items-center mb-3">
        <div className="relative w-20 h-20 rounded-xl bg-black border border-white/10 overflow-hidden shrink-0 shadow-lg">
          <img src={displayImage} alt={product.title} className="w-full h-full object-cover" />
          <span className="absolute bottom-1 right-1 text-[9px] font-mono text-emerald-400 bg-black/80 px-1 rounded">
            18K
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
            {product.title}
          </h3>

          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-base font-serif font-black text-[#F3E5AB]">
              €{Number(effectivePrice).toLocaleString()}
            </span>
            {comparePrice && comparePrice > effectivePrice && (
              <span className="text-xs text-zinc-500 line-through">
                €{Number(comparePrice).toLocaleString()}
              </span>
            )}
          </div>

          <p className="text-[10px] text-zinc-400 mt-0.5 font-mono">
            Ref #{product.sku || product.id}
          </p>
        </div>
      </div>

      {/* Interactive Variant Swatches: Metal Tone */}
      {availableTones.length > 0 && (
        <div className="mb-2.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
            Metal Tone: <span className="text-zinc-200">{selectedTone}</span>
          </label>
          <div className="flex items-center gap-1.5">
            {availableTones.map((tone) => {
              const isSelected = selectedTone === tone;
              const colorHex = METAL_TONE_COLORS[tone] || '#D4AF37';
              return (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setSelectedTone(tone)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium border transition cursor-pointer ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-white shadow-sm'
                      : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full border border-black/40"
                    style={{ backgroundColor: colorHex }}
                  />
                  <span>{tone.replace(' Gold', '')}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Variant Swatches: Size */}
      {availableSizes.length > 0 && (
        <div className="mb-3">
          <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
            Size: <span className="text-zinc-200">{selectedSize || 'Select'}</span>
          </label>
          <div className="flex flex-wrap gap-1">
            {availableSizes.map((size) => {
              const isSelected = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition cursor-pointer ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-black'
                      : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/30'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* CTA Buttons: Add to Bag & Buy Now */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={handleAdd}
          className={`py-2 px-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
            added
              ? 'bg-emerald-600 border-emerald-500 text-white'
              : 'bg-white/10 hover:bg-white/15 border-white/15 text-zinc-100 hover:text-white'
          }`}
        >
          {added ? (
            <>
              <Check className="w-3.5 h-3.5 text-white" />
              <span>Added</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Add to Bag</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onBuyNow(product, activeVariant)}
          className="py-2 px-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#AA771C] hover:brightness-110 text-black font-extrabold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 text-black fill-black" />
          <span>Buy Now</span>
        </button>
      </div>
    </div>
  );
}
