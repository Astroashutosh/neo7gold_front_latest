'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Video,
  Calendar,
  Clock,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Gem,
  ArrowRight,
  PhoneCall,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface ConsultationItem {
  id: number | string;
  consultation_number: string;
  product?: {
    id: number | string;
    title: string;
    price: number;
    image?: string;
  };
  scheduled_at: string;
  duration_minutes: number;
  status: 'requested' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  meeting_room_id?: string;
  meeting_link?: string;
  customer_notes?: string;
}

export default function CustomerConsultationsPage() {
  const { token } = useAuth();
  const [consultations, setConsultations] = useState<ConsultationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    async function loadConsultations() {
      setIsLoading(true);
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      try {
        const res = await fetch(`${apiBase}/api/customer/consultations`, {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const json = await res.json();
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setConsultations(json.data);
        } else {
          // Fallback realistic demo consultations
          setConsultations([
            {
              id: 1,
              consultation_number: 'CLIVE-DEMO-001',
              product: {
                id: 20,
                title: 'Solitaire Empress Diamond Ring',
                price: 3450,
                image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=400&q=80',
              },
              scheduled_at: new Date(Date.now() + 86400000).toISOString(),
              duration_minutes: 15,
              status: 'confirmed',
              meeting_room_id: 'neos7-room-empress-001',
              meeting_link: '/clive-room/neos7-room-empress-001',
              customer_notes: 'Checking solitaire brilliance and prong setting under daylight.',
            },
            {
              id: 2,
              consultation_number: 'CLIVE-DEMO-002',
              product: {
                id: 22,
                title: 'Helvetia Sovereign Riviera Diamond Necklace',
                price: 12500,
                image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=400&q=80',
              },
              scheduled_at: new Date().toISOString(),
              duration_minutes: 30,
              status: 'in_progress',
              meeting_room_id: 'neos7-room-riviera-002',
              meeting_link: '/clive-room/neos7-room-riviera-002',
              customer_notes: 'VIP styling match for Monaco gala gown.',
            },
          ]);
        }
      } catch {
        // Mock fallback
        setConsultations([
          {
            id: 1,
            consultation_number: 'CLIVE-DEMO-001',
            product: {
              id: 20,
              title: 'Solitaire Empress Diamond Ring',
              price: 3450,
              image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=400&q=80',
            },
            scheduled_at: new Date(Date.now() + 86400000).toISOString(),
            duration_minutes: 15,
            status: 'confirmed',
            meeting_room_id: 'neos7-room-empress-001',
            meeting_link: '/clive-room/neos7-room-empress-001',
            customer_notes: 'Checking solitaire brilliance and prong setting under daylight.',
          },
          {
            id: 2,
            consultation_number: 'CLIVE-DEMO-002',
            product: {
              id: 22,
              title: 'Helvetia Sovereign Riviera Diamond Necklace',
              price: 12500,
              image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=400&q=80',
            },
            scheduled_at: new Date().toISOString(),
            duration_minutes: 30,
            status: 'in_progress',
            meeting_room_id: 'neos7-room-riviera-002',
            meeting_link: '/clive-room/neos7-room-riviera-002',
            customer_notes: 'VIP styling match for Monaco gala gown.',
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    }
    loadConsultations();
  }, [token]);

  const filtered = consultations.filter((c) => {
    if (filterStatus === 'all') return true;
    return c.status === filterStatus;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Page Header */}
      <div className="p-6 rounded-2xl border border-purple-500/20 bg-gradient-to-r from-purple-950/40 via-[#0A0E17] to-indigo-950/30 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 bg-purple-500/15 px-2.5 py-0.5 rounded-full border border-purple-500/30">
              VIP Concierge
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              Encrypted Video Suite
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-serif font-bold text-white flex items-center gap-2.5">
            <Video className="w-6 h-6 text-purple-400" />
            <span>VIP Video Consultations</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Live 1-on-1 private video showings with our Zurich atelier gemologists. Inspect brilliance, proportion, and craftsmanship in real time.
          </p>
        </div>

        <Link
          href="/shop/"
          className="py-2.5 px-5 rounded-xl gold-gradient-bg text-black font-extrabold text-xs shadow-lg hover:opacity-95 transition flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
        >
          <Gem className="w-4 h-4" />
          <span>Browse Haute Joaillerie</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-xs">
        {[
          { id: 'all', label: 'All Appointments' },
          { id: 'in_progress', label: 'Live Now' },
          { id: 'confirmed', label: 'Confirmed' },
          { id: 'requested', label: 'Requested' },
          { id: 'completed', label: 'Archive' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={`py-1.5 px-3.5 rounded-xl font-bold transition cursor-pointer ${
              filterStatus === tab.id
                ? 'bg-purple-500/20 text-purple-200 border border-purple-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Appointment Cards */}
      {isLoading ? (
        <div className="text-center py-16 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-400 mb-2" />
          <span className="text-xs font-semibold">Loading your VIP consultation appointments...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 border border-slate-800/80 rounded-2xl bg-[#0A0E17]/60 p-8 space-y-3">
          <Video className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-white">No consultations found in this category</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Book a 1-on-1 video call directly from any product page by clicking &ldquo;View Piece Live on Video&rdquo;.
          </p>
          <Link
            href="/shop/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-400 hover:text-purple-300 mt-2"
          >
            <span>Explore High Jewelry Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => {
            const isLiveNow = item.status === 'in_progress';
            const roomUrl = item.meeting_link || `/clive-room/${item.meeting_room_id || 'demo'}`;

            return (
              <div
                key={item.id}
                className={`p-5 rounded-2xl border transition-all space-y-4 shadow-xl ${
                  isLiveNow
                    ? 'border-purple-500/50 bg-gradient-to-b from-purple-950/30 to-[#0A0E17] shadow-purple-900/20'
                    : 'border-slate-800 bg-[#0A0E17]/90 hover:border-slate-700'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-purple-300">
                      {item.consultation_number}
                    </span>
                    {isLiveNow && (
                      <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30 animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Room Active
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                      item.status === 'confirmed'
                        ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                        : item.status === 'in_progress'
                        ? 'text-purple-300 bg-purple-500/15 border-purple-500/40'
                        : item.status === 'completed'
                        ? 'text-slate-400 bg-slate-800 border-slate-700'
                        : 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
                    }`}
                  >
                    {item.status.replace('_', ' ')}
                  </span>
                </div>

                {/* Product Preview */}
                {item.product && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                    {item.product.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.product.image}
                        alt={item.product.title}
                        className="w-14 h-14 rounded-lg object-cover border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-slate-800 flex items-center justify-center text-slate-500 shrink-0">
                        <Gem className="w-6 h-6" />
                      </div>
                    )}
                    <div className="overflow-hidden flex-1">
                      <h4 className="text-xs font-bold text-white truncate">{item.product.title}</h4>
                      <span className="text-xs text-[#D4AF37] font-bold block mt-0.5">
                        ${Number(item.product.price).toLocaleString()} USD
                      </span>
                    </div>
                  </div>
                )}

                {/* Time & Duration */}
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-purple-400" />
                    <span>{new Date(item.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-purple-400" />
                    <span>{new Date(item.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({item.duration_minutes}m)</span>
                  </div>
                </div>

                {item.customer_notes && (
                  <p className="text-[11px] text-slate-400 italic bg-slate-950/40 p-2 rounded border border-slate-900">
                    &ldquo;{item.customer_notes}&rdquo;
                  </p>
                )}

                {/* Action CTA */}
                <div className="pt-1">
                  <Link
                    href={roomUrl}
                    className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg ${
                      isLiveNow
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black hover:opacity-95 shadow-emerald-900/30 animate-pulse'
                        : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-900/30'
                    }`}
                  >
                    <Video className="w-4 h-4" />
                    <span>{isLiveNow ? 'Join Live Session Now' : 'Enter Private Video Suite'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
