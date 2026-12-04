'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Radio,
  Sparkles,
  Eye,
  Calendar,
  Clock,
  ArrowRight,
  ShieldCheck,
  Award,
  Video,
  Play,
  Bell,
  Search,
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

interface LiveStreamItem {
  id: number | string;
  title: string;
  description?: string;
  cover_image?: string;
  status: 'live' | 'scheduled' | 'ended';
  viewer_count?: number;
  scheduled_at?: string;
  seller?: {
    id: number;
    company_name: string;
    slug?: string;
    logo?: string;
  };
  pinned_product?: {
    product: {
      id: number;
      title: string;
      price: number;
    };
  };
}

const DEFAULT_STREAMS: LiveStreamItem[] = [
  {
    id: 'spring-showcase-2026',
    title: 'Haute Joaillerie Spring Solitaire Showcase',
    description: 'Direct broadcast from our Zurich vault: examining 3ct+ certified natural diamonds and 18k royal gold finishes under polarized loupe.',
    cover_image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=1200&auto=format&fit=crop',
    status: 'live',
    viewer_count: 1420,
    seller: { id: 1, company_name: 'Zurich Master Goldsmith Atelier' },
  },
  {
    id: 'empress-emerald-collection',
    title: 'The Empress Colombian Emerald & Platinum Suite',
    description: 'An exclusive viewing of rare untreated Muzo emeralds set in custom hand-cast platinum micro-prongs.',
    cover_image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=1200&auto=format&fit=crop',
    status: 'scheduled',
    scheduled_at: '2026-11-20T18:00:00Z',
    seller: { id: 2, company_name: 'Geneva Gemological Maison' },
  },
  {
    id: 'swiss-bullion-haute-horlogerie',
    title: 'Swiss Bullion & Vintage Complication Salon',
    description: 'Live assay analysis and physical verification of certified 999.9 fine gold ingots and guilloché dials.',
    cover_image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=1200&auto=format&fit=crop',
    status: 'scheduled',
    scheduled_at: '2026-11-24T15:30:00Z',
    seller: { id: 3, company_name: 'Helvetia Precious Vaults' },
  },
];

export default function LiveCommerceDiscoveryPage() {
  const [streams, setStreams] = useState<LiveStreamItem[]>(DEFAULT_STREAMS);
  const [filter, setFilter] = useState<'all' | 'live' | 'scheduled'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [apiBase, setApiBase] = useState(() => {
    const defaultUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    if (typeof window !== 'undefined' && window.location?.hostname) {
      const host = window.location.hostname;
      if (host !== 'localhost' && host !== '127.0.0.1') {
        return defaultUrl.replace(/localhost|127\.0\.0\.1/, host);
      }
    }
    return defaultUrl;
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      const host = window.location.hostname;
      if (host !== 'localhost' && host !== '127.0.0.1') {
        const defaultUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        setApiBase(defaultUrl.replace(/localhost|127\.0\.0\.1/, host));
      }
    }
  }, []);

  useEffect(() => {
    async function fetchLiveStreams() {
      try {
        const res = await fetch(`${apiBase}/api/live/streams`);
        const json = await res.json();
        if (json.success && json.data) {
          const fetched = Array.isArray(json.data) ? json.data : json.data.data || [];
          if (fetched.length > 0) {
            setStreams(fetched);
          }
        }
      } catch (err) {
        // Fallback to luxury default streams
      }
    }
    fetchLiveStreams();
  }, [apiBase]);

  const liveStreams = streams.filter((s) => s.status === 'live');
  const scheduledStreams = streams.filter((s) => s.status === 'scheduled');

  const filteredStreams =
    filter === 'live' ? liveStreams : filter === 'scheduled' ? scheduledStreams : streams;

  return (
    <div className="min-h-screen bg-[#07090E] text-white flex flex-col select-none">
      <Header />

      <main className="flex-1 max-w-[1380px] w-[95%] mx-auto py-10 space-y-12">
        {/* ================= HERO SPOTLIGHT BANNER ================= */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-zinc-950 via-[#101626] to-zinc-950 border border-[#D4AF37]/30 shadow-2xl p-6 sm:p-12">
          {/* Ambient Glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-600/20 rounded-full border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span>NEOS7 C-Live Broadcast Shopping</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-serif font-black tracking-tight text-white leading-tight">
              Haute Joaillerie <br />
              <span className="bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#AA771C] bg-clip-text text-transparent">
                Live Broadcast Salons
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-300 font-light leading-relaxed">
              Step inside Europe&apos;s most prestigious jewelry ateliers. Inspect natural brilliance, ask master goldsmiths real-time questions, and secure bespoke pieces live with instant in-stream checkout.
            </p>

            {/* Quick Actions */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {liveStreams.length > 0 && (
                <Link
                  href={`/live/${liveStreams[0].id}`}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#AA771C] text-black font-extrabold text-xs uppercase tracking-wider shadow-xl hover:brightness-110 transition flex items-center gap-2"
                >
                  <Radio className="w-4 h-4 animate-pulse" />
                  <span>Enter Live Salon Now</span>
                </Link>
              )}

              <Link
                href="/shop"
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs uppercase tracking-wider transition flex items-center gap-2"
              >
                <span>Browse Vault Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= FILTER PILLS ================= */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                filter === 'all'
                  ? 'bg-[#D4AF37] text-black'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              All Presentations ({streams.length})
            </button>
            <button
              onClick={() => setFilter('live')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 ${
                filter === 'live'
                  ? 'bg-red-600 text-white'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Live Now ({liveStreams.length})</span>
            </button>
            <button
              onClick={() => setFilter('scheduled')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 ${
                filter === 'scheduled'
                  ? 'bg-[#D4AF37] text-black'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Upcoming Schedule ({scheduledStreams.length})</span>
            </button>
          </div>
        </div>

        {/* ================= LIVE STREAMS GRID ================= */}
        <section className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStreams.map((stream) => {
              const isLive = stream.status === 'live';

              return (
                <div
                  key={stream.id}
                  className="group relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#111726] to-[#0A0D15] border border-white/10 hover:border-[#D4AF37]/50 shadow-xl transition-all duration-300 flex flex-col"
                >
                  {/* Media Cover Image */}
                  <div className="relative aspect-video w-full overflow-hidden bg-black">
                    <img
                      src={stream.cover_image || 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=1200&auto=format&fit=crop'}
                      alt={stream.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />

                    {/* Status Pill */}
                    <div className="absolute top-3 left-3">
                      {isLive ? (
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-red-600/90 text-white rounded-full font-bold text-[10px] tracking-wider shadow-lg">
                          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                          <span>LIVE</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-zinc-900/90 text-zinc-300 border border-white/15 rounded-full font-medium text-[10px] tracking-wider">
                          <Calendar className="w-3 h-3 text-[#D4AF37]" />
                          <span>SCHEDULED</span>
                        </div>
                      )}
                    </div>

                    {/* Viewer count if live */}
                    {isLive && stream.viewer_count && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10 text-[11px] text-white">
                        <Eye className="w-3 h-3 text-zinc-400" />
                        <span>{stream.viewer_count.toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-[10px] font-mono text-[#D4AF37] uppercase tracking-wider">
                        <Sparkles className="w-3 h-3" />
                        <span>{stream.seller?.company_name || 'Haute Joaillerie Atelier'}</span>
                      </div>

                      <h3 className="text-base font-bold text-white group-hover:text-[#F3E5AB] transition-colors line-clamp-2">
                        {stream.title}
                      </h3>

                      <p className="text-xs text-zinc-400 font-light line-clamp-2 leading-relaxed">
                        {stream.description}
                      </p>
                    </div>

                    {/* Bottom CTA */}
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                      {isLive ? (
                        <Link
                          href={`/live/${stream.id}`}
                          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#AA771C] text-black font-extrabold text-xs uppercase tracking-wider text-center shadow-lg hover:brightness-110 transition flex items-center justify-center gap-2"
                        >
                          <Play className="w-3.5 h-3.5 fill-black" />
                          <span>Join Live Salon</span>
                        </Link>
                      ) : (
                        <div className="w-full flex items-center justify-between text-xs text-zinc-400">
                          <div className="flex items-center gap-1.5 text-zinc-300 font-mono">
                            <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>
                              {stream.scheduled_at
                                ? new Date(stream.scheduled_at).toLocaleDateString(undefined, {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'Upcoming Soon'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => alert('Reminder registered. You will receive an SMS and push notice before broadcast begins.')}
                            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-white font-medium text-[11px] transition flex items-center gap-1 cursor-pointer"
                          >
                            <Bell className="w-3 h-3 text-[#D4AF37]" />
                            <span>Remind Me</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= 1-TO-1 CONCIERGE PROMO FOOTER BANNER ================= */}
        <section className="rounded-3xl bg-gradient-to-r from-[#0C1221] via-black to-[#0C1221] border border-[#D4AF37]/30 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] shrink-0">
              <Video className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] block">
                VIP Private Atelier Suite
              </span>
              <h3 className="text-lg font-bold text-white">Prefer a Private 1-on-1 Video Consultation?</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Inspect any individual piece in our collection live with an atelier master gemologist.
              </p>
            </div>
          </div>

          <Link
            href="/shop"
            className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs uppercase tracking-wider transition whitespace-nowrap"
          >
            Explore Jewelry Catalog &amp; Book
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
