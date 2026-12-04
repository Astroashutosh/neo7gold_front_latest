'use client';

import React, { useState, useEffect, useRef, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Share2,
  X,
  Volume2,
  VolumeX,
  Heart,
  Eye,
  Clock,
  Radio,
  ArrowLeft,
  ShoppingBag,
} from 'lucide-react';
import { LivePlayer } from '../video-provider';
import { StreamCredentials } from '../video-provider/types';
import LiveShowcaseTray, { ShowcaseProduct } from './components/LiveShowcaseTray';
import PinnedProductCard from './components/PinnedProductCard';
import LiveChatStream, { ChatMessage } from './components/LiveChatStream';
import InStreamCheckoutDrawer from './components/InStreamCheckoutDrawer';
import FloatingReactions, { ReactionItem } from './components/FloatingReactions';
import { useCart } from '../../context/CartContext';

interface PageProps {
  params: Promise<{ streamId: string }>;
}

export default function LiveStreamClient({ params }: PageProps) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { addToCart, cartCount } = useCart();
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'https://demo.worldofsoftware.in/neos7gold_api/public';

  const [streamId, setStreamId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/live/');
      if (parts[1]) {
        const urlId = parts[1].replace(/\/+$/, '').split('/')[0];
        if (urlId) return urlId;
      }
    }
    return resolvedParams?.streamId || '1';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/live/');
      if (parts[1]) {
        const urlId = parts[1].replace(/\/+$/, '').split('/')[0];
        if (urlId && urlId !== streamId) {
          setStreamId(urlId);
        }
      }
    }
  }, [resolvedParams]);

  // Stream & Audience State
  const [streamData, setStreamData] = useState<any>(null);
  const [streamCredentials, setStreamCredentials] = useState<StreamCredentials | null>(null);
  const [showcaseProducts, setShowcaseProducts] = useState<ShowcaseProduct[]>([]);
  const [activeProduct, setActiveProduct] = useState<any>(null);
  const [pinnedProduct, setPinnedProduct] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reactions, setReactions] = useState<ReactionItem[]>([]);
  const [viewerCount, setViewerCount] = useState<number>(1420);
  const [elapsedTime, setElapsedTime] = useState('00:00:00');
  const [isLoading, setIsLoading] = useState(true);

  // In-Stream Checkout Drawer State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState<any>(null);
  const [checkoutVariant, setCheckoutVariant] = useState<any>(null);

  // Elapsed Time Counter
  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const diffSec = Math.floor((Date.now() - startTime) / 1000);
      const hrs = Math.floor(diffSec / 3600);
      const mins = Math.floor((diffSec % 3600) / 60);
      const secs = diffSec % 60;
      setElapsedTime(
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Stream Details & Token
  useEffect(() => {
    let isSubscribed = true;

    async function loadStream() {
      try {
        const res = await fetch(`${apiBase}/api/live/streams/${streamId}`);
        const json = await res.json();

        if (isSubscribed && json.success && json.data) {
          const stream = json.data.stream;
          setStreamData(stream);
          setViewerCount(stream.viewer_count || 1420);

          if (json.data.token_data) {
            setStreamCredentials({
              wsUrl: json.data.token_data.ws_url,
              token: json.data.token_data.token,
              roomName: json.data.token_data.room_name,
              role: 'customer_broadcast',
            });
          }

          // Products
          const prods = (stream.products || []).map((sp: any) => ({
            id: sp.product_id,
            title: sp.product?.title || 'Fine Jewellery',
            slug: sp.product?.slug,
            price: Number(sp.product?.price || 0),
            image: sp.product?.image_url || sp.product?.images?.[0],
            sku: sp.product?.sku,
            is_pinned: sp.is_pinned,
            flash_price: sp.flash_price ? Number(sp.flash_price) : null,
            purity: sp.product?.purity,
            gold_weight: sp.product?.gold_weight,
          }));
          setShowcaseProducts(prods);

          const pinned = prods.find((p: any) => p.is_pinned) || prods[0];
          setPinnedProduct(pinned);
          setActiveProduct(pinned);
        }
      } catch (err) {
        console.warn('Failed to load live stream info:', err);
      } finally {
        if (isSubscribed) setIsLoading(false);
      }
    }

    void loadStream();
    return () => {
      isSubscribed = false;
    };
  }, [streamId, apiBase]);

  const handleSendMessage = async (content: string, type: string = 'chat') => {
    const newMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      user_name: 'You (VIP Collector)',
      content,
      message_type: type,
      created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const handleTriggerReaction = (emoji: string) => {
    const id = `r-${Date.now()}-${Math.random()}`;
    const x = Math.random() * 60 + 20; // 20% to 80%
    setReactions((prev) => [...prev, { id, emoji, x }]);
  };

  const handleRemoveReaction = (id: string) => {
    setReactions((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAddToCart = (product: any) => {
    addToCart({
      id: String(product.id),
      name: product.title,
      price: product.flash_price || product.price,
      image: product.image,
      quantity: 1,
      sku: product.sku || `PROD-${product.id}`,
    });
  };

  const handleBuyNow = (product: any) => {
    setCheckoutProduct(product);
    setIsCheckoutOpen(true);
  };

  return (
    <div className="flex flex-col h-screen bg-[#05070A] text-white select-none overflow-hidden">
      {/* ── TOP LIVE BAR ── */}
      <header className="h-14 px-4 bg-[#080B11]/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between shrink-0 z-20">
        {/* Left: Live indicator, duration, viewers */}
        <div className="flex items-center gap-3">
          <Link
            href="/shop"
            className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition"
            title="Back to Catalog"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2 bg-red-600/20 border border-red-500/40 px-2.5 py-1 rounded-full">
            <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
            <span className="text-[10px] font-bold text-red-400 tracking-wider uppercase">HD LIVE</span>
          </div>
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-mono">
            <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{elapsedTime}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-zinc-400 text-xs">
            <Eye className="w-3.5 h-3.5 text-zinc-400" />
            <span className="font-bold text-zinc-200">{viewerCount.toLocaleString()}</span>
            <span className="text-[11px] text-zinc-500">watching</span>
          </div>
        </div>

        {/* Center: Maison Hallmark Title */}
        <div className="hidden md:flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <h1 className="text-sm font-serif font-bold text-zinc-100 tracking-wide truncate max-w-md">
            {streamData?.title || 'NEOS7 Gold Live Atelier Salon'}
          </h1>
        </div>

        {/* Right: Cart, Share & Close */}
        <div className="flex items-center gap-2">
          <Link
            href="/shop"
            className="relative p-2 rounded-lg bg-black/50 hover:bg-zinc-800 text-zinc-300 hover:text-white transition cursor-pointer"
            title="Cart"
          >
            <ShoppingBag className="w-4 h-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D4AF37] text-black font-extrabold text-[9px] flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: streamData?.title, url: window.location.href });
              }
            }}
            className="p-2 rounded-lg bg-black/50 hover:bg-zinc-800 text-zinc-300 hover:text-white transition cursor-pointer"
            title="Share Broadcast"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <Link
            href="/shop"
            className="p-2 rounded-lg bg-black/50 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition"
            title="Exit Salon"
          >
            <X className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* ── MAIN 3-COLUMN SALON WORKSPACE ── */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* ==================== LEFT COLUMN: SHOWCASE TRAY ==================== */}
        <div className="hidden lg:block shrink-0 h-full">
          <LiveShowcaseTray
            products={showcaseProducts}
            activeProductId={activeProduct?.id}
            onSelectProduct={(p) => {
              setActiveProduct(p);
              setPinnedProduct(p);
            }}
          />
        </div>

        {/* ==================== CENTER COLUMN: HD LIVE VIDEO STAGE ==================== */}
        <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
          <LivePlayer
            credentials={streamCredentials}
            title={streamData?.title}
            hostName={streamData?.seller?.company_name || 'Maison Master Goldsmith'}
            viewerCount={viewerCount}
            isLive={true}
            aspectRatio="full"
            className="w-full h-full"
          />

          {/* Floating Reaction Animation Overlay */}
          <FloatingReactions reactions={reactions} onRemove={handleRemoveReaction} />
        </div>

        {/* ==================== RIGHT COLUMN: PINNED CARD & CHAT ==================== */}
        <div className="w-full md:w-88 lg:w-96 flex flex-col h-full bg-[#080B12]/95 border-l border-white/10 shrink-0 overflow-hidden relative">
          {/* Top: Pinned Product Card */}
          <div className="p-3 shrink-0">
            <PinnedProductCard
              product={pinnedProduct}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              flashPrice={pinnedProduct?.flash_price}
              flashExpiresAt={pinnedProduct?.flash_expires_at}
            />
          </div>

          {/* Bottom: Real-Time Chat & Q&A Stream */}
          <div className="flex-1 flex flex-col min-h-0">
            <LiveChatStream
              streamId={streamId}
              messages={messages}
              onSendMessage={handleSendMessage}
              onTriggerReaction={handleTriggerReaction}
              pinnedAnnouncement="📌 Special atelier live privilege: Complimentary bespoke engraving on all pieces presented tonight."
              className="flex-1 min-h-0"
            />
          </div>

          {/* Slide-over In-Stream Mini Checkout Drawer */}
          <InStreamCheckoutDrawer
            isOpen={isCheckoutOpen}
            onClose={() => setIsCheckoutOpen(false)}
            product={checkoutProduct}
            variant={checkoutVariant}
            flashPrice={checkoutProduct?.flash_price}
          />
        </div>
      </div>
    </div>
  );
}
