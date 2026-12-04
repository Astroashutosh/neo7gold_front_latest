'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Download,
  Share2,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  Maximize2,
  X,
  ChevronRight,
  ArrowRight,
  Star,
  Award,
  Lock,
  Layers,
  Heart,
  Eye,
  Sliders,
} from 'lucide-react';
import type { Product } from '../shop/data/products';

interface TryOnLandingClientProps {
  initialCatalog: Product[];
  initialProduct: Product;
}

export default function TryOnLandingClient({
  initialCatalog,
  initialProduct,
}: TryOnLandingClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Filter catalog by category
  const filteredCatalog = initialCatalog.filter((item) => {
    if (selectedCategory === 'all') return true;
    const cat = (item.category || (item as any).subcategory || (item as any).title || item.name || '').toLowerCase();
    const tryOnType = ((item as any).try_on_type || (item as any).tryOnType || '').toLowerCase();
    return cat.includes(selectedCategory) || tryOnType.includes(selectedCategory);
  });

  // Categories config matching reference
  const categoriesList = [
    {
      id: 'ring',
      name: 'Rings',
      tagline: 'Solitaire, Eternity & Statement Bands',
      count: '12+ Designs',
      image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=700&q=80',
      href: '/shop/?category=Rings&tryon=1',
    },
    {
      id: 'necklace',
      name: 'Necklaces & Chokers',
      tagline: 'Regal Collars, Tennis Chains & Rivières',
      count: '8+ Designs',
      image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=700&q=80',
      href: '/shop/?category=Necklaces&tryon=1',
    },
    {
      id: 'earring',
      name: 'Earrings',
      tagline: 'Chandelier Drops, Huggies & Solitaire Studs',
      count: '15+ Designs',
      image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=700&q=80',
      href: '/shop/?category=Earrings&tryon=1',
    },
    {
      id: 'bracelet',
      name: 'Bangles & Bracelets',
      tagline: 'Atelier Cuffs & High-Jewelry Tennis Links',
      count: '7+ Designs',
      image: 'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=700&q=80',
      href: '/shop/?category=Bracelets&tryon=1',
    },
    {
      id: 'pendant',
      name: 'Pendants',
      tagline: 'Brilliant Pavé Solitaires & Lockets',
      count: '10+ Designs',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=700&q=80',
      href: '/shop/?category=Necklaces&search=pendant&tryon=1',
    },
  ];

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:py-20 border-b border-amber-500/10 bg-gradient-to-b from-[#090D17] via-[#07090E] to-[#080B12]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(212,175,55,0.15),rgba(255,255,255,0))] pointer-events-none" />

        <div className="max-w-[1380px] w-[95%] mx-auto relative z-10 text-center">
          {/* Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold mb-6 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="uppercase tracking-widest font-mono text-[11px]">Virtual Try-On</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white tracking-tight max-w-4xl mx-auto leading-tight">
            Try Jewellery Virtually <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-[#F3DE8A] via-[#D4AF37] to-[#AA7C11] bg-clip-text text-transparent">
              From Anywhere
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto font-light leading-relaxed">
            Experience our fine jewellery with real-time biometric tracking, true-to-life millimeter scale, and natural metallic reflections directly on any piece's detail page.
          </p>

          {/* CTAs */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Link
              href="/shop?tryon=1"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-xl shadow-amber-500/20 hover:brightness-110 active:scale-95 transition"
            >
              <Camera className="w-5 h-5 text-slate-950" />
              <span>Explore Try-On Collection</span>
            </Link>

            <a
              href="#categories"
              className="w-full sm:w-auto px-7 py-4 rounded-xl bg-[#121829] hover:bg-[#182035] border border-slate-800 hover:border-amber-500/30 text-slate-200 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition"
            >
              <span>Explore Categories</span>
              <ChevronRight className="w-4 h-4 text-amber-400" />
            </a>
          </div>

          {/* Trust Guarantees Strip */}
          <div className="mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto text-xs text-slate-400">
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>No App Download Needed</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>100% True-to-Scale mm</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Private &amp; Secure Session</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Works on Phone &amp; PC</span>
            </div>
          </div>
        </div>
      </section>

      {/* Three Simple Steps Section */}
      <section className="py-16 sm:py-24 bg-[#07090E] relative border-b border-slate-800/80">
        <div className="max-w-[1380px] w-[95%] mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 block mb-2 font-semibold">
              EASY 3-STEP EXPERIENCE
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white">
              Three Simple Steps To Try Jewellery At Home
            </h2>
            <p className="mt-3 text-slate-400 text-sm">
              Explore your favorite rings, necklaces, earrings, and bangles in seconds with zero hassle.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="bg-[#0D1220] border border-slate-800/80 hover:border-amber-500/40 rounded-2xl p-8 relative group transition shadow-xl flex flex-col justify-between">
              <div className="absolute top-6 right-6 font-serif font-black text-4xl text-slate-800 group-hover:text-amber-500/20 transition">
                01
              </div>
              <div>
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-6 group-hover:scale-110 transition">
                  <Camera className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-serif font-bold text-white mb-3">
                  1. Spot The Camera
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Simply click on the camera icon on any product page or tap <strong>Launch Atelier Studio</strong> to start. No complicated calibration required.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800/80 text-xs text-amber-400/90 font-medium flex items-center gap-1">
                <span>Instant biometric alignment</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-[#0D1220] border border-slate-800/80 hover:border-amber-500/40 rounded-2xl p-8 relative group transition shadow-xl flex flex-col justify-between">
              <div className="absolute top-6 right-6 font-serif font-black text-4xl text-slate-800 group-hover:text-amber-500/20 transition">
                02
              </div>
              <div>
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-6 group-hover:scale-110 transition">
                  <Download className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-serif font-bold text-white mb-3">
                  2. Try, Download, Share
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  View similar and matching designs in real time. You can download the high-resolution fitting image as well as share it directly with friends and family.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800/80 text-xs text-amber-400/90 font-medium flex items-center gap-1">
                <span>WhatsApp &amp; Instagram ready</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-[#0D1220] border border-slate-800/80 hover:border-amber-500/40 rounded-2xl p-8 relative group transition shadow-xl flex flex-col justify-between">
              <div className="absolute top-6 right-6 font-serif font-black text-4xl text-slate-800 group-hover:text-amber-500/20 transition">
                03
              </div>
              <div>
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-6 group-hover:scale-110 transition">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-serif font-bold text-white mb-3">
                  3. Buy. Flaunt. Repeat!
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Once you have found your perfect piece, simply click <strong>Buy Now</strong> to checkout with certified Swiss Assay hallmarks and insured vault delivery.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800/80 text-xs text-amber-400/90 font-medium flex items-center gap-1">
                <span>Direct atelier checkout</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 sm:py-24 bg-[#05070B] relative border-b border-slate-800/80">
        <div className="max-w-[1380px] w-[95%] mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 block mb-2 font-semibold">
              UNPARALLELED CONVENIENCE
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white">
              Why Collectors Love Virtual Try-On
            </h2>
            <p className="mt-3 text-slate-400 text-sm">
              Bridging the gap between the European boutique experience and instant digital convenience.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Benefit 1 */}
            <div className="p-6 rounded-2xl bg-[#090D18] border border-slate-800/80 hover:border-amber-500/30 transition">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                <Maximize2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-serif font-bold text-white mb-2">
                From Size to Look.. Know It All!
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Biometric depth estimation ensures the proportions of the solitaires, drops, and bands match your natural anatomy precisely.
              </p>
            </div>

            {/* Benefit 2 */}
            <div className="p-6 rounded-2xl bg-[#090D18] border border-slate-800/80 hover:border-amber-500/30 transition">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                <Layers className="w-6 h-6" />
              </div>
              <h4 className="text-base font-serif font-bold text-white mb-2">
                Try 20+ Similar Designs at Once!
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Seamlessly swipe through the bottom carousel tray to compare 18K yellow, white, rose gold, and platinum variations in seconds.
              </p>
            </div>

            {/* Benefit 3 */}
            <div className="p-6 rounded-2xl bg-[#090D18] border border-slate-800/80 hover:border-amber-500/30 transition">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                <Clock className="w-6 h-6" />
              </div>
              <h4 className="text-base font-serif font-bold text-white mb-2">
                Available 24x7, No Appointment Needed!
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Instant access to our entire catalog at any hour, on any smart device, without requiring a reservation or scheduling.
              </p>
            </div>

            {/* Benefit 4 */}
            <div className="p-6 rounded-2xl bg-[#090D18] border border-slate-800/80 hover:border-amber-500/30 transition">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                <RotateCcw className="w-6 h-6" />
              </div>
              <h4 className="text-base font-serif font-bold text-white mb-2">
                Gift Fitting Mode!
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Flip the camera to try pieces on your partner, or choose from our studio hand and facial models to preview gifts with certainty.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="py-16 sm:py-24 bg-[#07090E] relative border-b border-slate-800/80">
        <div className="max-w-[1380px] w-[95%] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 block mb-2 font-semibold">
                CURATED ATELIER ARCHIVE
              </span>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white">
                Try On By Category
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md">
              Select any collection below to browse all available pieces with Virtual AR Try-On enabled.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {categoriesList.map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                className="group relative rounded-2xl overflow-hidden bg-[#0F1422] border border-slate-800 hover:border-amber-500/50 cursor-pointer transition-all duration-300 hover:-translate-y-1 shadow-xl flex flex-col justify-between"
              >
                {/* Category Image */}
                <div className="h-48 overflow-hidden relative">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F1422] via-[#0F1422]/30 to-transparent" />
                  <span className="absolute top-3 right-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-mono text-amber-400 border border-white/10">
                    {cat.count}
                  </span>
                </div>

                {/* Content */}
                <div className="p-4 flex flex-col justify-between flex-1">
                  <div>
                    <h3 className="text-base font-serif font-bold text-white group-hover:text-amber-300 transition">
                      {cat.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                      {cat.tagline}
                    </p>
                  </div>

                  <span className="mt-4 w-full py-2.5 rounded-xl bg-amber-500/10 text-amber-300 group-hover:bg-amber-500 group-hover:text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition border border-amber-500/30">
                    <Camera className="w-3.5 h-3.5" />
                    <span>View {cat.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Try-On Product Carousel Strip */}
      {/* <section className="py-16 bg-[#05070B] border-b border-slate-800/80">
        <div className="max-w-[1380px] w-[95%] mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 block mb-1 font-semibold">
                READY FOR INSTANT FITTING
              </span>
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">
                Featured Try-On Pieces
              </h3>
            </div>
            <Link
              href="/shop?tryon=1"
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition"
            >
              <span>Explore All Pieces</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {initialCatalog.slice(0, 4).map((item) => {
              const productSlug = item.slug || item.id;
              const detailUrl = `/shop/${encodeURIComponent(productSlug)}/?tryon=true`;
              return (
                <div
                  key={item.id}
                  className="bg-[#0B0F19] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-amber-500/40 transition group shadow-lg"
                >
                  <Link href={detailUrl} className="block relative h-44 rounded-xl overflow-hidden mb-3 bg-[#111624]">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-2 left-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded text-[9px] font-mono text-amber-300 uppercase border border-white/10">
                      {(item as any).try_on_type || 'Jewelry'}
                    </span>
                  </Link>

                  <div>
                    <Link href={detailUrl}>
                      <h4 className="text-sm font-serif font-semibold text-white hover:text-amber-400 transition truncate">
                        {item.title}
                      </h4>
                    </Link>
                    <div className="text-amber-300 font-mono font-bold text-sm mt-1">
                      €{Number(item.price || 0).toLocaleString()}
                    </div>
                  </div>

                  <Link
                    href={detailUrl}
                    className="mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md hover:brightness-110 active:scale-95 transition"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Try On Now</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

       */}

      {/* Customer Reviews & Trust Section */}
      <section className="py-16 sm:py-24 bg-[#07090E] relative border-b border-slate-800/80">
        <div className="max-w-[1380px] w-[95%] mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 block mb-2 font-semibold">
              VERIFIED EXPERIENCES
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white">
              Customer Reviews
            </h2>
            <p className="mt-3 text-slate-400 text-sm">
              Discover how our collectors make informed fine jewelry acquisitions with Virtual Try-On.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#0B0F1B] border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 text-amber-400 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic">
                  &ldquo;I found it especially trustworthy for trying out earrings and solitaires — the right size is clearly visible, a sort of reality check for the proportions I had in mind!&rdquo;
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">Sabah Ali</div>
                  <div className="text-[10px] text-slate-400 font-mono">Zurich, Switzerland</div>
                </div>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                  Verified Buyer
                </span>
              </div>
            </div>

            <div className="bg-[#0B0F1B] border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 text-amber-400 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic">
                  &ldquo;I must say this feature is user-friendly and enables making the right choice without travelling to stores. Taking snapshots for family opinion is wonderful.&rdquo;
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">Tanuja M.</div>
                  <div className="text-[10px] text-slate-400 font-mono">Geneva, Switzerland</div>
                </div>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                  Verified Buyer
                </span>
              </div>
            </div>

            <div className="bg-[#0B0F1B] border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 text-amber-400 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic">
                  &ldquo;The hand tracking on rings and bangles is silky smooth. Seeing the 24K yellow gold and 18K rose gold tone against my skin gave me complete purchasing confidence.&rdquo;
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">Claire Dupont</div>
                  <div className="text-[10px] text-slate-400 font-mono">Paris, France</div>
                </div>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                  Verified Buyer
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Launch Call-to-Action Banner */}
      <section className="py-16 bg-gradient-to-r from-amber-950/40 via-[#0B0F1A] to-amber-950/40 border-b border-amber-500/20 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <Award className="w-10 h-10 text-amber-400 mx-auto mb-3" />
          <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Ready to Find Your Perfect Fit?
          </h3>
          <p className="mt-2 text-sm text-slate-300 max-w-xl mx-auto">
            Try on our entire collection of solitaires, necklaces, earrings, and bangles with one click.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/shop?tryon=1"
              className="px-9 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold text-sm sm:text-base flex items-center gap-2 shadow-xl shadow-amber-500/20 hover:brightness-110 active:scale-95 transition"
            >
              <Camera className="w-5 h-5 text-slate-950" />
              <span>Explore Try-On Collection</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
