'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Sparkles,
  ShieldCheck,
  Award,
  Maximize2,
  Minimize2,
  ZoomIn,
  MessageSquare,
  Send,
  Eye,
  CheckCircle2,
  Info,
  Clock,
  Volume2,
  VolumeX,
  Camera,
  ShoppingBag,
  ExternalLink,
  Sun,
  Flame,
  FileText,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useTwoWayCall } from '../../live/useTwoWayCall';
import { createFallbackVideoStream } from '../../live/createFallbackStream';

interface ConsultationProduct {
  id: number | string;
  title: string;
  sku: string;
  price: number;
  currency: string;
  image: string;
  metal: string;
  purity: string;
  weight: number;
  certAuthority: string;
  certNumber: string;
  conditionGrade: string;
  hallmarkOffice: string;
}

export default function CliveRoomClient() {
  const params = useParams();
  const router = useRouter();
  const { addToCart, cartCount } = useCart();

  const [roomToken, setRoomToken] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/clive-room/');
      if (parts[1]) {
        const urlToken = parts[1].replace(/\/+$/, '').split('/')[0];
        if (urlToken && urlToken !== 'preview') return urlToken;
      }
    }
    return (params?.token as string) || 'neos7-clive-room';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/clive-room/');
      if (parts[1]) {
        const urlToken = parts[1].replace(/\/+$/, '').split('/')[0];
        if (urlToken && urlToken !== roomToken) {
          setRoomToken(urlToken);
        }
      }
    }
  }, [params]);

  // Controls & AV State
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isMacroMode, setIsMacroMode] = useState(false);
  const [activeLighting, setActiveLighting] = useState<'daylight' | 'spotlight' | 'uv'>('spotlight');
  const [callDuration, setCallDuration] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [callStatus, setCallStatus] = useState<'connected' | 'ended'>('connected');
  const [liveProduct, setLiveProduct] = useState<ConsultationProduct | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [consultationInfo, setConsultationInfo] = useState<any>(null);
  const [stageView, setStageView] = useState<'video' | 'turntable'>('video');
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

  const clientVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const apiBase = (
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
      ? `http://${window.location.hostname}:8000`
      : 'http://localhost:8000')
  ).replace(/\/+$/, '');

  useEffect(() => {
    if (!roomToken || roomToken === 'neos7-clive-room') return;

    const fetchLiveConsultation = () => {
      fetch(`${apiBase}/api/live/consultations/${encodeURIComponent(roomToken)}`)
        .then((res) => res.json())
        .then((payload) => {
          if (payload?.success && payload?.data) {
            setConsultationInfo(payload.data);
            if (payload.data.product) {
              const p = payload.data.product;
              setLiveProduct((prev) => {
                if (prev && String(prev.id) === String(p.id)) return prev;
                if (prev) {
                  setSyncNotice(`Client selected new creation: "${p.title}"`);
                  setTimeout(() => setSyncNotice(null), 5000);
                }
                return {
                  id: p.id || 'CLIVE-PROD',
                  title: p.title || 'Fine Jewellery',
                  sku: p.sku || 'NEOS-VAL',
                  price: Number(p.price || 0),
                  currency: 'EUR',
                  image:
                    p.image_url ||
                    p.images?.[0] ||
                    'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80',
                  metal: p.jewelry_attribute?.metal_type || 'Platinum & 18K Gold',
                  purity: p.jewelry_attribute?.purity || p.purity || 'Pt950 / 18K',
                  weight: Number(p.jewelry_attribute?.weight_grams || p.weight || 8.2),
                  certAuthority: p.jewelry_attribute?.certification || 'Gübelin Gem Lab',
                  certNumber: p.jewelry_attribute?.certificate_number || p.sku || 'CERT-7841',
                  conditionGrade: 'Pristine / Unworn',
                  hallmarkOffice: p.assay_office || 'Swiss Central Assay',
                };
              });
            }
          }
        })
        .catch(() => {});
    };

    fetchLiveConsultation();
    const interval = setInterval(fetchLiveConsultation, 2500);
    return () => clearInterval(interval);
  }, [roomToken]);

  // Fallback creation data
  const isCascade =
    roomToken.toLowerCase().includes('cascade') ||
    roomToken.toLowerCase().includes('emerald') ||
    roomToken.toLowerCase().includes('czkmf1qt');

  const defaultProduct: ConsultationProduct = {
    id: 'CLIVE-PROD-01',
    title: isCascade
      ? 'Cascade Royal Pear-Drop Emerald Earrings'
      : roomToken.includes('riviera')
      ? 'Riviera 24K Pure Gold Regal Choker Necklace'
      : 'Empress 18K Royal Rose Gold Solitaire Ring',
    sku: isCascade
      ? 'NEOS-EAR-EMR-04'
      : roomToken.includes('riviera')
      ? 'NG-NECK-RIVIERA-24K'
      : 'NG-RING-EMPRESS-18K',
    price: isCascade ? 5800 : roomToken.includes('riviera') ? 14850 : 6450,
    currency: 'EUR',
    image: isCascade
      ? 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80'
      : roomToken.includes('riviera')
      ? 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80'
      : 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80',
    metal: isCascade
      ? 'Platinum & 18K Yellow Gold'
      : roomToken.includes('riviera')
      ? '24K Pure Gold'
      : '18K Rose Gold',
    purity: isCascade
      ? 'Pt950 & 750 Gold'
      : roomToken.includes('riviera')
      ? '999.9 Fine Gold'
      : '750 Fine Gold',
    weight: isCascade ? 8.2 : roomToken.includes('riviera') ? 48.5 : 7.82,
    certAuthority: isCascade
      ? 'Gübelin Gem Lab Lucerne'
      : 'GIA (Gemological Institute of America)',
    certNumber: isCascade ? 'GUB-2026-7841' : 'GIA-2890192',
    conditionGrade: 'Pristine / Unworn (Vault Perfect)',
    hallmarkOffice: 'Zurich Central European Assay',
  };

  const product: ConsultationProduct = liveProduct || defaultProduct;

  // Chat message history
  const [messages, setMessages] = useState<Array<{ sender: string; text: string; time: string; isAgent: boolean }>>([
    {
      sender: 'Dr. Alexander von Bern (Master Gemologist)',
      text: 'Good day! Welcome to the Neos7 Geneva High Jewelry Salon. I have your selected piece on the microscope turntable right now.',
      time: '14:00',
      isAgent: true,
    },
    {
      sender: 'Dr. Alexander von Bern (Master Gemologist)',
      text: 'I can toggle between 5500K daylight, high-intensity spotlight, and 40x macro zoom whenever you would like to inspect the prongs or hallmark.',
      time: '14:01',
      isAgent: true,
    },
  ]);

  // Duration timer
  useEffect(() => {
    if (callStatus !== 'connected') return;
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callStatus]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Representative Local Camera setup
  useEffect(() => {
    let mediaStream: MediaStream | null = null;
    if (isVideoOn && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: true })
        .then((stream) => {
          mediaStream = stream;
          setLocalStream(stream);
          if (clientVideoRef.current) {
            clientVideoRef.current.srcObject = stream;
            clientVideoRef.current.play().catch(() => {});
          }
        })
        .catch((err) => {
          console.warn('[CliveRoom] Hardware camera busy, engaging atelier simulated feed:', err);
          const fallbackStream = createFallbackVideoStream('Master Goldsmith');
          setLocalStream(fallbackStream);
          if (clientVideoRef.current) {
            clientVideoRef.current.srcObject = fallbackStream;
            clientVideoRef.current.play().catch(() => {});
          }
        });
    } else {
      setLocalStream(null);
      if (clientVideoRef.current) {
        clientVideoRef.current.srcObject = null;
      }
    }
    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isVideoOn]);

  // WebRTC 2-Way Live Video Call with VIP Client
  const { remoteStream: clientRemoteStream } = useTwoWayCall({
    roomId: roomToken,
    role: 'host',
    localStream,
    enabled: callStatus === 'connected',
    apiBase,
  });

  // Attach customer remote video when received
  useEffect(() => {
    if (!clientRemoteStream || !remoteVideoRef.current) return;
    const video = remoteVideoRef.current;
    video.srcObject = clientRemoteStream;
    video.play().catch(() => {});

    const handleTrackAdded = () => {
      video.play().catch(() => {});
    };
    clientRemoteStream.addEventListener('addtrack', handleTrackAdded);
    return () => {
      clientRemoteStream.removeEventListener('addtrack', handleTrackAdded);
    };
  }, [clientRemoteStream]);

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;

    const newMsg = {
      sender: 'You (VIP Client)',
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isAgent: false,
    };
    setMessages((prev) => [...prev, newMsg]);
    setChatInput('');

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'Dr. Alexander von Bern (Master Gemologist)',
          text: 'Understood. Adjusting magnification and table illumination for your inspection right now.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isAgent: true,
        },
      ]);
    }, 1000);
  };

  const handleSendPrompt = (text: string) => {
    setChatInput(text);
    const newMsg = {
      sender: 'You (VIP Client)',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isAgent: false,
    };
    setMessages((prev) => [...prev, newMsg]);

    setTimeout(() => {
      let reply = 'Adjusting lighting and focal plane to examine that specific angle.';
      if (text.includes('hallmark')) {
        reply = `Engaging 40x macro zoom on the Swiss Central European Assay hallmark and ${product.purity} fineness stamp.`;
        setIsMacroMode(true);
      } else if (text.includes('clasp')) {
        reply = 'Demonstrating the integrated double-locking safety clasp mechanism on camera now.';
      } else if (text.includes('rotate') || text.includes('360')) {
        reply = 'Initiating continuous 360-degree rotation under 5500K daylight-balanced spotlighting.';
      }
      setMessages((prev) => [
        ...prev,
        {
          sender: 'Dr. Alexander von Bern (Master Gemologist)',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isAgent: true,
        },
      ]);
    }, 800);
  };

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isChatOpen]);

  if (callStatus === 'ended') {
    return (
      <div className="min-h-screen bg-[#07090E] text-white flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="max-w-md w-full bg-[#0D121F] border border-[#D4AF37]/30 rounded-2xl p-8 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37] mx-auto flex items-center justify-center mb-4 text-[#D4AF37]">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-serif font-bold text-[#F3E5AB] mb-2">Concierge Consultation Concluded</h2>
          <p className="text-zinc-400 text-xs mb-6 leading-relaxed">
            Thank you for meeting with the Neos7 Zurich Atelier. A complete session recording and high-resolution inspection dossier have been safely deposited in your private vault.
          </p>

          <div className="bg-black/50 border border-zinc-800 rounded-xl p-3.5 mb-6 text-left flex items-center gap-3">
            <img src={product.image} alt={product.title} className="w-12 h-12 rounded-lg object-cover" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{product.title}</div>
              <div className="text-xs text-[#D4AF37] font-mono font-bold mt-0.5">€{product.price.toLocaleString()} EUR</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <Link
              href="/shop"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#AA771C] text-black font-bold text-xs uppercase tracking-wider hover:opacity-90 transition shadow-lg"
            >
              Browse Jewellery Collection
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#04060A] text-slate-100 flex items-center justify-center p-2 sm:p-5 select-none">
      {/* Centered Compact Luxury Studio Window */}
      <div className="w-full max-w-6xl h-[88vh] max-h-[820px] bg-[#07090F] rounded-2xl border border-[#D4AF37]/40 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Luxury Salon Header */}
        <header className="h-13 sm:h-14 bg-[#0B0F1A]/95 backdrop-blur-md border-b border-[#D4AF37]/30 px-3 sm:px-5 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-3">
            <Link href="/shop" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#AA771C] p-0.5 shadow-md group-hover:scale-105 transition">
                <div className="w-full h-full bg-[#0B0F1A] rounded-[10px] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                </div>
              </div>
              <div>
                <div className="text-xs font-serif font-black tracking-widest text-[#F3E5AB] uppercase">
                  NEOS7 GOLD
                </div>
                <div className="text-[9px] text-zinc-400 font-medium tracking-tight">
                  C-Live Atelier Representative Suite
                </div>
              </div>
            </Link>

            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-zinc-800">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-[10px] font-bold text-red-400">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                HD LIVE
              </span>
              <span className="text-xs font-mono text-zinc-400">{formatTime(callDuration)}</span>
            </div>
          </div>

          {/* Center: Inspected Piece Hallmark */}
          <div className="hidden lg:flex items-center gap-2 bg-black/40 px-3 py-1 rounded-full border border-white/10">
            <Award className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="text-xs text-zinc-300 font-medium truncate max-w-sm">{product.title}</span>
            <span className="text-xs font-bold font-mono text-[#D4AF37]">€{product.price.toLocaleString()}</span>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCallStatus('ended')}
              className="px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Conclude Session"
            >
              <PhoneOff className="w-4 h-4" />
              <span>End Call</span>
            </button>
          </div>
        </header>

        {/* Main Workspace (Video + Selected Piece Side Panel) */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
          {/* Left: Video Stage Viewport */}
          <div className="flex-1 flex flex-col bg-[#05070B] relative overflow-hidden">
            <div className="flex-1 relative flex items-center justify-center p-2 sm:p-3 overflow-hidden">
              <div className="relative w-full h-full rounded-2xl overflow-hidden border border-zinc-800 bg-[#090D16] shadow-2xl flex items-center justify-center">
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 z-10 pointer-events-none" />

                {/* 2-Way Live Video Call View */}
                {stageView === 'video' ? (
                  <div className="relative w-full h-full flex items-center justify-center bg-black">
                    {/* Customer Live WebRTC Video */}
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className={`w-full h-full object-cover transition-opacity duration-500 ${
                        clientRemoteStream ? 'opacity-100' : 'opacity-0 absolute inset-0'
                      }`}
                    />

                    {/* Waiting / Establishing Video Call Card */}
                    {!clientRemoteStream && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[radial-gradient(circle_at_50%_50%,_#161922_0%,_#0A0D14_70%,_#05070B_100%)] select-none">
                        <div className="relative">
                          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-[#D4AF37]/40 p-1 flex items-center justify-center bg-gradient-to-b from-[#1C2333] to-[#0A0D14] shadow-[0_0_40px_rgba(212,175,55,0.15)]">
                            <div className="w-full h-full rounded-full bg-gradient-to-tr from-[#0F1420] to-[#1E2638] flex items-center justify-center border border-white/10 overflow-hidden">
                              <span className="text-3xl font-bold font-serif text-[#F3E5AB]">
                                {(consultationInfo?.customer_name || 'V').charAt(0).toUpperCase()}
                              </span>
                            </div>
                          </div>
                          <span className="absolute bottom-1 right-2 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#0A0D14] animate-pulse" />
                        </div>

                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold tracking-wider uppercase">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                            <span>2-Way Video Call Connected</span>
                          </div>
                          <h3 className="text-base font-bold text-white tracking-wide">
                            {consultationInfo?.customer_name || 'VIP Client'}
                          </h3>
                          <p className="text-xs text-zinc-400">Connected to Zurich Atelier Private Suite</p>
                        </div>

                        {/* Live Audio Equalizer Waveform */}
                        <div className="flex items-center gap-2.5 px-4 py-1.5 bg-black/60 backdrop-blur-xl rounded-full border border-white/10 shadow-lg">
                          <span className="flex items-center gap-1 h-3.5">
                            <span className="w-1 h-2.5 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1 h-4 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1 h-2 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            <span className="w-1 h-4 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '200ms' }} />
                            <span className="w-1 h-2.5 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '100ms' }} />
                          </span>
                          <span className="text-[11px] font-medium text-[#F3E5AB]">Live Audio Connected</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Microscope Turntable View */
                  <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.title}
                      className={`w-full h-full object-cover transition-all duration-700 ${
                        isMacroMode ? 'scale-150 filter contrast-125' : 'scale-100'
                      }`}
                    />
                    {activeLighting === 'uv' && (
                      <div className="absolute inset-0 bg-blue-900/30 mix-blend-color-dodge pointer-events-none z-10" />
                    )}
                    {activeLighting === 'daylight' && (
                      <div className="absolute inset-0 bg-amber-50/10 pointer-events-none z-10" />
                    )}
                  </div>
                )}

                {/* Synchronized Piece Switch Notification Banner */}
                {syncNotice && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2 bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] text-black text-xs font-bold rounded-full shadow-2xl flex items-center gap-2 border border-white/50 animate-bounce">
                    <Sparkles className="w-4 h-4 text-black" />
                    <span>{syncNotice}</span>
                  </div>
                )}

                {/* Top Status Badge */}
                <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
                  <div className="flex items-center gap-2 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 text-[11px]">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="font-semibold text-white tracking-wide">
                      {stageView === 'video' ? 'VIP CLIENT 2-WAY LIVE' : 'ATELIER TURNTABLE CAM 1'}
                    </span>
                  </div>
                </div>

                {/* Representative Floating PiP Camera (You) */}
                {isVideoOn && (
                  <div className="absolute bottom-4 right-4 z-20 w-28 sm:w-36 aspect-video rounded-xl overflow-hidden border-2 border-[#D4AF37] bg-black shadow-2xl">
                    <video ref={clientVideoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
                    <div className="absolute bottom-1 left-2 text-[9px] font-bold text-white bg-black/70 px-1.5 py-0.5 rounded flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>You (Representative)</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Stage Controls Bar */}
            <div className="h-14 bg-[#07090F] border-t border-zinc-800 flex items-center justify-between px-4 sm:px-6 z-20">
              {/* View Switcher (Client Video vs Turntable) */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStageView(stageView === 'video' ? 'turntable' : 'video')}
                  className="px-3 py-1.5 rounded-xl border border-[#D4AF37]/50 bg-zinc-900 hover:bg-[#D4AF37]/20 text-[#F3E5AB] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="Toggle between Client Video and Turntable"
                >
                  {stageView === 'video' ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Switch to Turntable</span>
                    </>
                  ) : (
                    <>
                      <Video className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Switch to Client Video</span>
                    </>
                  )}
                </button>
              </div>

              {/* Mic / Video AV Toggles */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMicOn(!isMicOn)}
                  className={`p-2 rounded-full transition cursor-pointer ${
                    isMicOn ? 'bg-zinc-800 text-white hover:bg-zinc-700' : 'bg-red-600 text-white'
                  }`}
                  title={isMicOn ? 'Mute Mic' : 'Unmute Mic'}
                >
                  {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsVideoOn(!isVideoOn)}
                  className={`p-2 rounded-full transition cursor-pointer ${
                    isVideoOn ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                  title={isVideoOn ? 'Turn Camera Off' : 'Turn Camera On'}
                >
                  {isVideoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Selected Product Dossier (Chat Commented Out By Request) */}
          <aside className="w-full md:w-80 lg:w-96 bg-[#090D17] border-t md:border-t-0 md:border-l border-zinc-800 flex flex-col z-20 shadow-2xl overflow-y-auto">
            {/* Header */}
            <div className="p-3 border-b border-zinc-800 flex items-center justify-between bg-[#070A12] shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">Currently Inspected</span>
              </div>
              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                Live Synced
              </span>
            </div>

            {/* Product Card */}
            <div className="p-4 flex flex-col items-center text-center space-y-3 bg-gradient-to-b from-zinc-900/60 to-black/60 border-b border-zinc-800">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-black/80 border-2 border-[#D4AF37]/50 p-2 overflow-hidden flex items-center justify-center shadow-[0_0_30px_rgba(212,175,55,0.15)]">
                <img
                  src={product.image}
                  alt={product.title}
                  className="max-w-full max-h-full object-contain filter drop-shadow-md"
                />
              </div>

              <div>
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block">{product.sku}</span>
                <h4 className="text-sm font-bold text-white mt-0.5 line-clamp-2">{product.title}</h4>
                <div className="text-base font-serif font-bold text-[#F3E5AB] mt-1">€{product.price.toLocaleString()} EUR</div>
              </div>

              <button
                type="button"
                onClick={() => addToCart({ id: String(product.id), name: product.title, price: product.price, image: product.image, quantity: 1, sku: product.sku })}
                className="w-full py-2.5 rounded-xl bg-[#800020] hover:bg-[#990026] text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-white" />
                <span>Add to Bag</span>
              </button>
            </div>

            {/* Certified Specifications Table */}
            <div className="p-3.5 space-y-2.5 text-xs flex-1">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                Certified Attributes
              </span>

              <div className="space-y-1.5 bg-black/40 p-3 rounded-xl border border-zinc-800/80 text-[11px]">
                <div className="flex justify-between py-1 border-b border-zinc-800/50">
                  <span className="text-zinc-500">Gold Purity</span>
                  <strong className="text-zinc-200">{product.purity}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-800/50">
                  <span className="text-zinc-500">Gold Weight</span>
                  <strong className="text-zinc-200">{product.weight} g</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-800/50">
                  <span className="text-zinc-500">Metal Composition</span>
                  <strong className="text-zinc-200">{product.metal}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-800/50">
                  <span className="text-zinc-500">Certification Authority</span>
                  <strong className="text-zinc-200">{product.certAuthority}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-800/50">
                  <span className="text-zinc-500">Certificate Number</span>
                  <strong className="text-zinc-200 font-mono">{product.certNumber}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-800/50">
                  <span className="text-zinc-500">Condition Grade</span>
                  <strong className="text-zinc-200">{product.conditionGrade}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-zinc-500">Assay Office</span>
                  <strong className="text-zinc-200">{product.hallmarkOffice}</strong>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#D4AF37]/5 border border-[#D4AF37]/20 text-[10px] text-zinc-400 leading-relaxed text-center">
                ✨ <em>Synchronized with VIP Client in real-time.</em>
              </div>
            </div>

            {/* In-Call Salon Chat Messages - COMMENTED OUT AS REQUESTED */}
            {/*
            <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-[#070A12]/80">
              <div className="text-center my-1">
                <span className="text-[9px] text-zinc-500 font-mono uppercase bg-zinc-900/90 px-2.5 py-1 rounded-full border border-zinc-800">
                  🔒 256-Bit Encrypted Concierge Channel
                </span>
              </div>
              {messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.isAgent ? 'items-start' : 'items-end'}`}>
                  <div className="flex items-center gap-1.5 mb-1 text-[10px] text-zinc-400">
                    <span>{m.sender}</span>
                    <span>•</span>
                    <span className="font-mono text-zinc-500">{m.time}</span>
                  </div>
                  <div className={`p-2.5 rounded-2xl max-w-[85%] text-xs leading-relaxed ${m.isAgent ? 'bg-zinc-900 text-zinc-200' : 'bg-[#D4AF37] text-black font-medium'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
              <div ref={chatBottomRef} />
            </div>
            */}
          </aside>
        </div>
      </div>
    </div>
  );
}
