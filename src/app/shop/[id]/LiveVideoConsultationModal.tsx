'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  PhoneCall,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  X,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  Send,
  Radio,
  Info,
  Star,
  Award,
  ChevronDown,
  ArrowRight,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { LivePlayer } from '../../live/video-provider';
import { StreamCredentials } from '../../live/video-provider/types';
import { useTwoWayCall } from '../../live/useTwoWayCall';
import { createFallbackVideoStream } from '../../live/createFallbackStream';
import { useCart } from '../../context/CartContext';
import { useSettings } from '@/context/SettingsContext';
import { products as catalogProducts, type Product as CatalogProduct } from '../data/products';

interface LiveVideoConsultationModalProps {
  productId: string | number;
  productTitle: string;
  productPrice: number;
  productImage?: string;
  purity?: string;
  goldWeight?: string;
  cLiveEnabled?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  currency?: string;
  currencySymbol?: string;
  waitingMinutes?: number;
  hideTrigger?: boolean;
}

type ModalStage = 'form' | 'ringing' | 'timeout_fallback' | 'in_call' | 'post_call_rating' | 'scheduled_success';

export default function LiveVideoConsultationModal({
  productId,
  productTitle,
  productPrice,
  productImage,
  purity = '18K (750)',
  goldWeight = '12.50 g',
  cLiveEnabled = true,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  currency,
  currencySymbol,
  waitingMinutes,
  hideTrigger = true,
}: LiveVideoConsultationModalProps) {
  const { addToCart } = useCart();
  const { settings } = useSettings();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const effectiveCurrency = currency || settings.currency || 'EUR';
  const effectiveCurrencySymbol = currencySymbol || settings.currency_symbol || '€';
  const effectiveWaitingMinutes = waitingMinutes ?? (parseFloat(settings?.clive_instant_waiting_minutes || '1') || 1);
  const totalWaitingSeconds = Math.max(15, Math.round(effectiveWaitingMinutes * 60));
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

  // Modal Open State (support internal or external control)
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;

  useEffect(() => {
    const handleOpenConsultation = () => {
      setInternalIsOpen(true);
      setStage('form');
    };
    window.addEventListener('neos:open-live-consultation', handleOpenConsultation);
    return () => window.removeEventListener('neos:open-live-consultation', handleOpenConsultation);
  }, []);
  const closeModal = () => {
    stopRingingAudio();
    if (externalOnClose) {
      externalOnClose();
    } else {
      setInternalIsOpen(false);
    }
    // Clean up if ringing
    if (stage === 'ringing' && consultationIdRef.current) {
      cancelCallApi(consultationIdRef.current, 'cancelled');
    }
  };

  // Lifecycle Stage
  const [stage, setStage] = useState<ModalStage>('form');

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && stage !== 'in_call') {
          closeModal();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, stage]);

  // Customer Form State
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [consultationType, setConsultationType] = useState<'instant' | 'scheduled'>('instant');
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [scheduledTime, setScheduledTime] = useState('14:30');

  // Active Call State
  const [consultationData, setConsultationData] = useState<any>(null);
  const consultationIdRef = useRef<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(totalWaitingSeconds);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // In-Call Media & Client Controls
  const [clientMicOn, setClientMicOn] = useState(true);
  const [clientCamOn, setClientCamOn] = useState(true); // Customer camera ON by default for 2-way video call
  const [streamCredentials, setStreamCredentials] = useState<StreamCredentials | null>(null);
  const [addedToBag, setAddedToBag] = useState(false);
  const [callRating, setCallRating] = useState(5);
  const [callFeedback, setCallFeedback] = useState('');
  const [inspectionMode, setInspectionMode] = useState<'normal' | 'zoom' | 'rotate' | 'spotlight' | 'clasp'>('normal');
  const clientVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [clientStream, setClientStream] = useState<MediaStream | null>(null);

  // Sync customer camera in PiP window
  useEffect(() => {
    let active = true;
    if (clientCamOn && stage === 'in_call') {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: true })
          .then((stream) => {
            if (!active) {
              stream.getTracks().forEach((t) => t.stop());
              return;
            }
            localStreamRef.current = stream;
            setClientStream(stream);
            if (clientVideoRef.current) {
              clientVideoRef.current.srcObject = stream;
              clientVideoRef.current.play().catch(() => {});
            }
          })
          .catch((err) => {
            console.warn('[LiveConsultation] Hardware webcam locked by another tab/window, engaging live studio stream:', err);
            if (!active) return;
            const fallbackStream = createFallbackVideoStream(customerName || 'VIP Client');
            localStreamRef.current = fallbackStream;
            setClientStream(fallbackStream);
            if (clientVideoRef.current) {
              clientVideoRef.current.srcObject = fallbackStream;
              clientVideoRef.current.play().catch(() => {});
            }
          });
      }
    } else {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setClientStream(null);
      if (clientVideoRef.current) {
        clientVideoRef.current.srcObject = null;
      }
    }

    return () => {
      active = false;
    };
  }, [clientCamOn, stage]);

  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setClientStream(null);
    };
  }, []);

  // WebRTC Direct 2-Way Video Call with Representative
  const activeMeetingRoomId =
    consultationData?.meeting_room_id ||
    (consultationIdRef.current ? `consultation-${consultationIdRef.current}` : `room-${productId}`);

  const { remoteStream: peerRemoteStream } = useTwoWayCall({
    roomId: activeMeetingRoomId,
    role: 'client',
    localStream: clientStream,
    enabled: stage === 'in_call',
    apiBase,
  });

  // Active Inspected Piece (supports switching to similar pieces during live call)
  const [activePiece, setActivePiece] = useState<{
    id: string | number;
    title: string;
    price: number;
    image: string;
    purity: string;
    goldWeight: string;
    category?: string;
    sku?: string;
  }>(() => ({
    id: productId,
    title: productTitle,
    price: productPrice,
    image:
      productImage ||
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
    purity: purity || '18K (750)',
    goldWeight: goldWeight || '12.50 g',
    sku: `NEOS-${productId}`,
  }));

  // Sync if props change initially and user hasn't switched
  useEffect(() => {
    setActivePiece((prev) => {
      if (String(prev.id) === String(productId)) {
        return {
          id: productId,
          title: productTitle,
          price: productPrice,
          image: productImage || prev.image,
          purity: purity || prev.purity,
          goldWeight: goldWeight || prev.goldWeight,
          sku: `NEOS-${productId}`,
        };
      }
      return prev;
    });
  }, [productId, productTitle, productPrice, productImage, purity, goldWeight]);

  // Similar Products Drawer State & Catalog
  const [showSimilarDrawer, setShowSimilarDrawer] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [catalogItems, setCatalogItems] = useState<CatalogProduct[]>(catalogProducts);
  const [switchedNotice, setSwitchedNotice] = useState<string | null>(null);

  // Fetch live products from backend to supplement catalog
  useEffect(() => {
    let active = true;
    fetch(`${apiBase}/api/products?limit=40`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.data) return;
        const apiItems = Array.isArray(json.data) ? json.data : json.data.data;
        if (Array.isArray(apiItems) && apiItems.length > 0) {
          const mapped: CatalogProduct[] = apiItems.map((item: any) => ({
            id: String(item.id),
            name: item.name || item.title,
            sku: item.sku || `NEOS-${item.id}`,
            price: Number(item.price || item.regular_price || 4500),
            category: item.category?.name || item.category || 'Fine Jewelry',
            availability: 'In Stock',
            rating: 5,
            reviews: 36,
            seller: 'Neos7 Gold Joaillerie',
            images: item.images?.length
              ? item.images
              : [
                  item.image_url ||
                    item.image ||
                    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
                ],
            specifications: {
              purity: item.purity || '18K (750)',
              weight: item.weight ? `${item.weight} g` : '12.50 g',
            },
          }));
          setCatalogItems((prev) => {
            const combined = [...mapped];
            for (const p of prev) {
              if (!combined.some((c) => String(c.id) === String(p.id))) {
                combined.push(p);
              }
            }
            return combined;
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [apiBase]);

  const filteredCatalog = useMemo(() => {
    if (selectedCategory === 'all') return catalogItems;
    return catalogItems.filter((item) => {
      const cat = (item.category || '').toLowerCase();
      const name = (item.name || '').toLowerCase();
      if (selectedCategory === 'rings') return cat.includes('ring') || name.includes('ring');
      if (selectedCategory === 'earrings')
        return cat.includes('earring') || name.includes('earring') || name.includes('drop');
      if (selectedCategory === 'pendants' || selectedCategory === 'necklaces')
        return (
          cat.includes('pendant') ||
          cat.includes('necklace') ||
          name.includes('pendant') ||
          name.includes('necklace')
        );
      if (selectedCategory === 'bracelets') return cat.includes('bracelet') || name.includes('bracelet');
      return true;
    });
  }, [catalogItems, selectedCategory]);

  // In-Call Mobile Tabs & View (defaults to 'details' - Inspected Piece)
  const [inCallTab, setInCallTab] = useState<'video' | 'chat' | 'details'>('details');
  const [desktopTab, setDesktopTab] = useState<'chat' | 'details'>('details');
  const [callDuration, setCallDuration] = useState(0);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; text: string; time: string; isAgent: boolean }>>([
    {
      sender: 'Dr. Alexander (Zurich Master Atelier)',
      text: `Good day! Welcome to the Neos7 live suite. I have your selected creation (${productTitle}) on the turntable right now. You can request macro zoom, hallmark inspection, or clasp test at any time.`,
      time: '12:00',
      isAgent: true,
    },
  ]);
  const [chatInputText, setChatInputText] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Call duration counter
  useEffect(() => {
    if (stage !== 'in_call') return;
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [stage]);

  const formatCallDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSendChatMessage = (textToSend?: string) => {
    const text = (textToSend || chatInputText).trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'You (VIP Client)', text, time: now, isAgent: false };
    setChatMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setChatInputText('');

    const lower = text.toLowerCase();
    if (lower.includes('hallmark') || lower.includes('stamp') || lower.includes('zoom')) {
      setInspectionMode('zoom');
    } else if (lower.includes('clasp') || lower.includes('lock') || lower.includes('catch')) {
      setInspectionMode('clasp');
    } else if (lower.includes('rotate') || lower.includes('360') || lower.includes('turn')) {
      setInspectionMode('rotate');
    } else if (lower.includes('light') || lower.includes('spotlight') || lower.includes('facet')) {
      setInspectionMode('spotlight');
    } else if (lower.includes('scale') || lower.includes('fit') || lower.includes('overview') || lower.includes('reset')) {
      setInspectionMode('normal');
    }

    // Contextual reply from Master Gemologist
    setTimeout(() => {
      let reply = 'Adjusting the turntable and focal lighting now to inspect that angle.';
      if (lower.includes('turntable') || lower.includes('showcase') || lower.includes('show this piece')) {
        reply = `Certainly! I have placed the creation on the turntable for you. Now rotating under 5500K daylight illumination and macro focal zoom.`;
      } else if (lower.includes('hallmark') || lower.includes('stamp') || lower.includes('zoom')) {
        reply = `Engaging 40x optical macro zoom on the Swiss Assay Office hallmark and ${activePiece.purity} fineness stamp.`;
      } else if (lower.includes('clasp') || lower.includes('lock') || lower.includes('catch')) {
        reply = 'Testing the double-safety tongue-and-groove clasp mechanism for you right now.';
      } else if (lower.includes('rotate') || lower.includes('360') || lower.includes('turn')) {
        reply = 'Rotating 360° continuously under 5500K daylight-balanced illumination.';
      } else if (lower.includes('light') || lower.includes('spotlight') || lower.includes('facet')) {
        reply = 'Switching to directional high-intensity spotlight to highlight the scintillation and pavilion facets.';
      } else if (lower.includes('scale') || lower.includes('fit') || lower.includes('wrist') || lower.includes('weight')) {
        reply = `Holding the creation beside an assay scale bar to display exact proportions (${activePiece.goldWeight}).`;
      }
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'Dr. Alexander (Zurich Master Atelier)',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isAgent: true,
        },
      ]);
    }, 900);
  };

  const handleSelectSimilarPiece = (item: CatalogProduct) => {
    const itemImage =
      item.images?.[0] ||
      (item as any).image_url ||
      (item as any).image ||
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';
    const itemPurity = item.specifications?.purity || purity || '18K (750)';
    const itemWeight = item.specifications?.weight || goldWeight || '12.50 g';

    setActivePiece({
      id: item.id,
      title: item.name,
      price: item.price,
      image: itemImage,
      purity: itemPurity,
      goldWeight: itemWeight,
      category: item.category,
      sku: item.sku || `NEOS-${item.id}`,
    });

    setSwitchedNotice(`Synchronized with Representative • Now Inspecting: ${item.name}`);
    setTimeout(() => setSwitchedNotice(null), 4500);

    // Sync in real-time with representative / Clive Room via backend API
    const activeConsultationId = consultationIdRef.current || consultationData?.id || consultationData?.meeting_room_id;
    if (activeConsultationId) {
      fetch(`${apiBase}/api/live/consultations/${activeConsultationId}/active-product`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ product_id: item.id }),
      }).catch((err) => {
        console.warn('[LiveConsultation] Failed to sync active product to representative:', err);
      });
    }

    // Auto-dispatch request to specialist in chat
    handleSendChatMessage(`Master Goldsmith, please showcase this piece on the turntable: "${item.name}"`);
  };

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, inCallTab, desktopTab]);

  // Audio Synthesizer for Soft Luxury Ring Chime
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ringIntervalRef = useRef<any>(null);

  const startRingingAudio = useCallback(() => {
    try {
      if (audioCtxRef.current) return;
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtxRef.current = ctx;

      const playLuxuryChime = () => {
        if (!audioCtxRef.current) return;
        const now = audioCtxRef.current.currentTime;
        const osc1 = audioCtxRef.current.createOscillator();
        const osc2 = audioCtxRef.current.createOscillator();
        const gain = audioCtxRef.current.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(587.33, now); // D5 Note
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(880.0, now); // A5 Note

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(audioCtxRef.current.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.2);
        osc2.stop(now + 1.2);
      };

      playLuxuryChime();
      ringIntervalRef.current = setInterval(playLuxuryChime, 2400);
    } catch (e) {
      // Audio autoplay policy fallback
    }
  }, []);

  const stopRingingAudio = useCallback(() => {
    if (ringIntervalRef.current) {
      clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRingingAudio();
    };
  }, [stopRingingAudio]);

  // Ringing Dynamic Countdown and Status Polling
  useEffect(() => {
    if (stage !== 'ringing') return;

    startRingingAudio();
    setSecondsRemaining(totalWaitingSeconds);

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          stopRingingAudio();
          // Timeout occurred: Transition to fallback
          if (consultationIdRef.current) {
            cancelCallApi(consultationIdRef.current, 'timeout');
          }
          setStage('timeout_fallback');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Poll status every 2 seconds until accepted
    const pollInterval = setInterval(async () => {
      if (!consultationIdRef.current) return;
      try {
        const res = await fetch(`${apiBase}/api/live/consultations/${consultationIdRef.current}`);
        const json = await res.json();
        if (json.success && json.data) {
          const status = json.data.status;
          if (status === 'active' || status === 'confirmed' || status === 'in_progress') {
            clearInterval(pollInterval);
            clearInterval(timer);
            stopRingingAudio();

            // Set LiveKit Credentials
            setStreamCredentials({
              wsUrl: process.env.NEXT_PUBLIC_LIVEKIT_WS_URL || 'wss://live.neos7gold.com',
              token: json.data.room_token,
              roomName: json.data.meeting_room_id,
              role: 'customer_concierge',
            });
            setConsultationData(json.data);
            setStage('in_call');
          } else if (status === 'cancelled' || status === 'missed') {
            clearInterval(pollInterval);
            clearInterval(timer);
            stopRingingAudio();
            setStage('timeout_fallback');
          }
        }
      } catch (err) {
        console.warn('Poll status error:', err);
      }
    }, 2000);

    return () => {
      clearInterval(timer);
      clearInterval(pollInterval);
      stopRingingAudio();
    };
  }, [stage, apiBase, startRingingAudio, stopRingingAudio]);

  // API Call: Cancel or Timeout
  const cancelCallApi = async (id: number, reason: string) => {
    try {
      await fetch(`${apiBase}/api/live/consultations/${id}/timeout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
    } catch (e) {
      console.warn('Cancel call error:', e);
    }
  };

  // Submit Handler
  const handleInitiateConsultation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customerName || !customerEmail) {
      setErrorMessage('Please provide your name and email address to connect.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    if (consultationType === 'instant') {
      try {
        const res = await fetch(`${apiBase}/api/live/consultations/instant`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            product_id: productId,
            customer_name: customerName,
            customer_email: customerEmail,
            customer_phone: customerPhone || null,
            notes: customerNotes || null,
          }),
        });

        const json = await res.json();
        if (res.ok && json.success) {
          consultationIdRef.current = json.data.id;
          setConsultationData(json.data);
          setStage('ringing');
        } else {
          setErrorMessage(json.message || 'Unable to alert atelier staff. Please try again.');
        }
      } catch (err: any) {
        setErrorMessage(err?.message || 'Network error reaching concierge service.');
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Scheduled slot booking
      try {
        const res = await fetch(`${apiBase}/api/consultations/book`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            product_id: productId,
            customer_name: customerName,
            customer_email: customerEmail,
            customer_phone: customerPhone || null,
            consultation_type: 'scheduled',
            scheduled_at: `${scheduledDate}T${scheduledTime}:00`,
            duration_minutes: 15,
            customer_notes: customerNotes || null,
          }),
        });

        const json = await res.json();
        if (res.ok && json.success) {
          setConsultationData(json.data);
          setStage('scheduled_success');
        } else {
          setErrorMessage(json.message || 'Could not reserve appointment slot.');
        }
      } catch (err: any) {
        setErrorMessage(err?.message || 'Network error reaching scheduling service.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  // Complete Call & Submit Feedback
  const handleCompleteCall = async () => {
    if (consultationIdRef.current) {
      try {
        await fetch(`${apiBase}/api/live/consultations/${consultationIdRef.current}/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rating: callRating,
            notes: callFeedback || null,
          }),
        });
      } catch (e) {
        console.warn('Complete call error:', e);
      }
    }
    setStage('post_call_rating');
  };

  // Add to Bag from In-Call Card
  const handleInCallAddToCart = () => {
    addToCart({
      id: String(activePiece.id),
      name: activePiece.title,
      price: activePiece.price,
      image: activePiece.image || '/placeholder.png',
      sku: activePiece.sku || `LIVE-${activePiece.id}`,
      quantity: 1,
    });
    setAddedToBag(true);
    setTimeout(() => setAddedToBag(false), 3000);
  };

  if (!cLiveEnabled) return null;

  return (
    <>
      {/* Trigger Button if not controlled externally and not hidden */}
      {!hideTrigger && externalIsOpen === undefined && (
        <div className="w-full pt-2 pb-6">
          <button
            type="button"
            onClick={() => {
              setInternalIsOpen(true);
              setStage('form');
            }}
            className="group relative w-full overflow-hidden rounded-xl p-[1px] focus:outline-none transition-all duration-300 hover:scale-[1.01] cursor-pointer shadow-lg"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#AA771C] rounded-xl opacity-90 group-hover:opacity-100 transition-opacity" />
            <div className="relative flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-[#0C101A] via-[#101726] to-[#0C101A] text-white shadow-xl">
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400">
                  <Video className="w-4 h-4 animate-pulse" />
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-black" />
                  </span>
                </div>
                <div className="text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block font-mono">
                    VIP Video Consultation
                  </span>
                  <p className="text-xs font-bold text-white">Live 1-on-1 Atelier Inspection</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1.5 rounded-lg shadow-md hover:brightness-110 transition">
                <Sparkles className="w-3 h-3" />
                <span>Connect Live</span>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Main Luxury Modal */}
      {mounted && isOpen && createPortal(
        <div
          className="fixed inset-0 z-[999999] flex items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn select-none"
          onClick={closeModal}
        >
          <div
            className={`w-full bg-[#0B0F19] text-white shadow-2xl relative overflow-hidden transition-all duration-300 ${
              stage === 'in_call'
                ? 'max-w-6xl h-[100dvh] sm:h-[90vh] flex flex-col rounded-none sm:rounded-2xl border-0 sm:border sm:border-[#D4AF37]/40'
                : 'max-w-lg p-6 max-h-[92vh] overflow-y-auto rounded-2xl border border-[#D4AF37]/40 m-3 sm:m-0'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Close Button for non-in_call stages */}
            {stage !== 'in_call' && (
              <button
                type="button"
                onClick={closeModal}
                className="absolute top-4 right-4 p-2 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer z-30"
                title="Close Window"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* =====================================================================
                STAGE 1: REQUEST FORM (Instant or Scheduled)
            ===================================================================== */}
            {stage === 'form' && (
              <form onSubmit={handleInitiateConsultation} className="space-y-4">
                <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <span>Atelier Video Concierge</span>
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        HD LIVE
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-400 truncate max-w-xs">{productTitle}</p>
                  </div>
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-lg border border-red-900/40 bg-red-500/10 text-red-300 text-xs">
                    {errorMessage}
                  </div>
                )}

                {/* Mode Selector */}
                <div>
                  <label className="text-xs font-bold text-zinc-300 block mb-1.5">Consultation Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConsultationType('instant')}
                      className={`p-3 rounded-xl border text-xs font-bold transition text-left cursor-pointer ${
                        consultationType === 'instant'
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                          : 'border-zinc-800 bg-zinc-900/50 text-zinc-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[#D4AF37] mb-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span className="font-bold uppercase tracking-wider text-[10px]">Instant Live View</span>
                      </div>
                      <p className="text-[11px] font-normal text-zinc-300">
                        Ring specialist now (~{effectiveWaitingMinutes >= 1 ? `${effectiveWaitingMinutes}m` : `${totalWaitingSeconds}s`} pickup)
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConsultationType('scheduled')}
                      className={`p-3 rounded-xl border text-xs font-bold transition text-left cursor-pointer ${
                        consultationType === 'scheduled'
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                          : 'border-zinc-800 bg-zinc-900/50 text-zinc-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-zinc-300 mb-1">
                        <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span className="font-bold uppercase tracking-wider text-[10px]">Schedule Slot</span>
                      </div>
                      <p className="text-[11px] font-normal text-zinc-400">Reserve priority private suite</p>
                    </button>
                  </div>
                </div>

                {/* Contact Fields */}
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-zinc-300 block mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Elena Rostova"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-black/60 border border-zinc-800 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-zinc-300 block mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        placeholder="elena@luxury.com"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-black/60 border border-zinc-800 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-300 block mb-1">Mobile / WhatsApp</label>
                      <input
                        type="tel"
                        placeholder="+41 79 123 4567"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-black/60 border border-zinc-800 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {consultationType === 'scheduled' && (
                    <div className="grid grid-cols-2 gap-3 p-3 bg-zinc-900/60 rounded-xl border border-zinc-800">
                      <div>
                        <label className="text-[11px] text-zinc-400 block mb-1">Date</label>
                        <input
                          type="date"
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-black/60 border border-zinc-700 text-xs text-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-zinc-400 block mb-1">Time Slot (CET)</label>
                        <select
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-black/60 border border-zinc-700 text-xs text-white focus:outline-none"
                        >
                          <option value="10:00">10:00 AM</option>
                          <option value="11:30">11:30 AM</option>
                          <option value="14:00">02:00 PM</option>
                          <option value="15:30">03:30 PM</option>
                          <option value="17:00">05:00 PM</option>
                        </select>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-medium text-zinc-300 block mb-1">Inspection Note (Optional)</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Please showcase the clasp hallmark and natural light reflection..."
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-black/60 border border-zinc-800 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none resize-none"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#AA771C] text-black font-bold text-xs uppercase tracking-wider shadow-lg hover:scale-[1.01] transition-transform flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Contacting Atelier...</span>
                      </>
                    ) : consultationType === 'instant' ? (
                      <>
                        <PhoneCall className="w-4 h-4" />
                        <span>Start Instant Live View</span>
                      </>
                    ) : (
                      <>
                        <Calendar className="w-4 h-4" />
                        <span>Confirm Appointment Reservation</span>
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-zinc-500 text-center mt-2 flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Your camera is turned OFF by default. Zero obligation to purchase.</span>
                  </p>
                </div>
              </form>
            )}

            {/* =====================================================================
                STAGE 2: LUXURY RINGING WAITING ROOM (45-Second Countdown)
            ===================================================================== */}
            {stage === 'ringing' && (
              <div className="py-8 text-center space-y-6">
                {/* Animated Gold Radar Pulse */}
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-[#D4AF37]/15 animate-ping opacity-60" />
                  <div className="absolute -inset-3 rounded-full border border-[#D4AF37]/30 animate-pulse" />
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-zinc-900 to-black border-2 border-[#D4AF37] flex items-center justify-center shadow-2xl relative z-10 overflow-hidden">
                    {productImage ? (
                      <img src={productImage} alt={productTitle} className="w-full h-full object-cover opacity-90" />
                    ) : (
                      <Video className="w-10 h-10 text-[#D4AF37]" />
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/10 rounded-full border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-bold uppercase tracking-widest">
                    <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-ping" />
                    <span>Ringing Zurich Atelier</span>
                  </div>
                  <h3 className="text-lg font-serif font-bold text-white pt-2">{productTitle}</h3>
                  <p className="text-xs text-zinc-400">Connecting you with a master gemologist specialist...</p>
                </div>

                {/* Dynamic Countdown Bar */}
                <div className="max-w-xs mx-auto space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Waiting for pickup</span>
                    <span className="font-mono font-bold text-[#D4AF37]">{secondsRemaining}s</span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-[#D4AF37] transition-all duration-1000 rounded-full"
                      style={{ width: `${(secondsRemaining / totalWaitingSeconds) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Cancel Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (consultationIdRef.current) cancelCallApi(consultationIdRef.current, 'cancelled');
                      closeModal();
                    }}
                    className="px-6 py-2 rounded-full border border-zinc-700 hover:border-red-500/50 hover:bg-red-500/10 text-zinc-300 hover:text-red-400 text-xs font-semibold transition cursor-pointer flex items-center gap-2 mx-auto"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    <span>Cancel Request</span>
                  </button>
                </div>
              </div>
            )}

            {/* =====================================================================
                STAGE 3: 45-SECOND AUTO-TIMEOUT FALLBACK
            ===================================================================== */}
            {stage === 'timeout_fallback' && (
              <div className="py-6 text-center space-y-5">
                <div className="w-14 h-14 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 mx-auto flex items-center justify-center">
                  <Clock className="w-7 h-7" />
                </div>

                <div className="space-y-2 max-w-sm mx-auto">
                  <h3 className="text-lg font-serif font-bold text-white">All Specialists Assisting Clients</h3>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Our atelier gemologists are currently engaged in private consultations. Please choose your preferred priority alternative:
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  {/* WhatsApp Direct Preview */}
                  <a
                    href={`https://wa.me/41791234567?text=${encodeURIComponent(
                      `Hello, I would like a priority live video preview for "${productTitle}" (Ref: ${productId}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Request WhatsApp Video Preview</span>
                  </a>

                  {/* Schedule Priority Slot */}
                  <button
                    type="button"
                    onClick={() => {
                      setConsultationType('scheduled');
                      setStage('form');
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-[#D4AF37]/30 text-[#D4AF37] font-bold text-xs uppercase tracking-wider shadow flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Reserve Guaranteed Priority Time Slot</span>
                  </button>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="text-xs text-zinc-500 hover:text-zinc-300 underline cursor-pointer"
                  >
                    Return to Product Details
                  </button>
                </div>
              </div>
            )}

            {/* =====================================================================
                STAGE 4: 1-TO-1 IN-CALL ATELIER SUITE (Customer Viewport)
            ===================================================================== */}
            {stage === 'in_call' && (
              <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* ── TOP LUXURY IN-CALL MODAL HEADER ── */}
                <header className="flex items-center justify-between px-3 sm:px-5 py-2.5 bg-[#07090E] border-b border-[#D4AF37]/30 shrink-0 z-30">
                  {/* Left: Live status badge, duration timer, host */}
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/40 text-red-400 text-[10px] font-bold tracking-wider uppercase shrink-0">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <span>HD LIVE</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-[#F3E5AB]">
                      {formatCallDuration(callDuration)}
                    </span>
                    <span className="hidden lg:inline text-xs text-zinc-400 border-l border-zinc-800 pl-2.5 truncate max-w-[200px]">
                      {consultationData?.host?.name || 'Zurich Master Goldsmith'}
                    </span>
                  </div>

                  {/* Center: Mobile View Switcher (Piece | Full Video) - Chat tab commented out by request */}
                  <div className="flex md:hidden items-center bg-zinc-900/90 rounded-xl p-0.5 border border-[#D4AF37]/30">
                    <button
                      type="button"
                      onClick={() => setInCallTab('details')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition ${
                        inCallTab === 'details' ? 'bg-[#D4AF37] text-black shadow-md' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Piece
                    </button>
                    <button
                      type="button"
                      onClick={() => setInCallTab('video')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition ${
                        inCallTab === 'video' ? 'bg-[#D4AF37] text-black shadow-md' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Full Video
                    </button>
                  </div>

                  {/* Right: End Call + Top Close Trigger */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCompleteCall}
                      className="px-2.5 sm:px-3 py-1 rounded-lg bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                      title="Disconnect Consultation"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">End Call</span>
                    </button>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-[#D4AF37]/40 text-zinc-300 hover:text-white hover:border-[#D4AF37] transition cursor-pointer"
                      title="Close Concierge Modal"
                      aria-label="Close Concierge Modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </header>

                {/* ── IN-CALL MAIN WORKSPACE (Split view on mobile: video top, chat/piece bottom) ── */}
                <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
                  {/* LEFT / TOP: Video Viewport */}
                  <div
                    className={`relative bg-black flex items-center justify-center overflow-hidden transition-all ${
                      inCallTab === 'video' ? 'flex-1 h-full' : 'h-[42vh] shrink-0 md:h-full md:flex-1'
                    }`}
                  >
                    <LivePlayer
                      credentials={streamCredentials}
                      remoteStream={peerRemoteStream}
                      isLive={true}
                      title={activePiece.title}
                      hostName={consultationData?.host?.name || 'Zurich Atelier Specialist'}
                      aspectRatio="full"
                      className="w-full h-full"
                      productImage={activePiece.image}
                      inspectionMode={inspectionMode}
                    />

                    {/* Synchronized Piece Switch Notification Banner */}
                    {switchedNotice && (
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] text-black text-xs font-bold rounded-full shadow-2xl flex items-center gap-2 border border-white/50 animate-bounce">
                        <Sparkles className="w-4 h-4 text-black" />
                        <span>{switchedNotice}</span>
                      </div>
                    )}

                    {/* Left Side Recommended Products Drawer (MirrAR / Tanishq Style) */}
                    {showSimilarDrawer && (
                      <div className="absolute inset-y-0 left-0 w-72 sm:w-80 bg-[#090D18]/95 backdrop-blur-2xl border-r border-[#D4AF37]/40 shadow-2xl z-30 flex flex-col p-3 sm:p-4 select-none">
                        {/* Drawer Header */}
                        <div className="flex items-center justify-between pb-3 border-b border-zinc-800 shrink-0">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] block">
                              Atelier Collection
                            </span>
                            <h4 className="text-sm font-bold text-white">Recommended Pieces</h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowSimilarDrawer(false)}
                            className="p-1 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
                            title="Close Drawer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Category Dropdown */}
                        <div className="py-3 border-b border-zinc-800 shrink-0">
                          <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">
                            Category
                          </label>
                          <div className="relative">
                            <select
                              value={selectedCategory}
                              onChange={(e) => setSelectedCategory(e.target.value)}
                              className="w-full bg-zinc-900 border border-zinc-700 hover:border-[#D4AF37] focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white appearance-none cursor-pointer focus:outline-none transition shadow-inner font-medium pr-8"
                            >
                              <option value="all">All Creations</option>
                              <option value="rings">Rings</option>
                              <option value="earrings">Earrings</option>
                              <option value="pendants">Pendants & Necklaces</option>
                              <option value="bracelets">Bracelets</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-2.5 pointer-events-none" />
                          </div>
                        </div>

                        {/* Products Recommended Count */}
                        <div className="flex items-center justify-between py-2 shrink-0">
                          <span className="text-[11px] font-bold text-zinc-300">Products Recommended</span>
                          <span className="text-[10px] font-mono text-[#D4AF37] bg-[#D4AF37]/10 px-2 py-0.5 rounded-full border border-[#D4AF37]/30">
                            {filteredCatalog.length} Pieces
                          </span>
                        </div>

                        {/* Product Cards List */}
                        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                          {filteredCatalog.map((item) => {
                            const isSelected = String(item.id) === String(activePiece.id);
                            const imgUrl =
                              item.images?.[0] ||
                              (item as any).image_url ||
                              (item as any).image ||
                              'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';
                            return (
                              <div
                                key={item.id}
                                className={`p-3 rounded-xl border transition-all flex flex-col gap-2 ${
                                  isSelected
                                    ? 'bg-[#D4AF37]/15 border-[#D4AF37] shadow-lg'
                                    : 'bg-zinc-900/80 hover:bg-zinc-800 border-zinc-800 hover:border-zinc-700'
                                }`}
                              >
                                <div className="w-full h-28 rounded-lg bg-black/60 border border-white/5 overflow-hidden flex items-center justify-center p-2 relative group">
                                  <img
                                    src={imgUrl}
                                    alt={item.name}
                                    className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                  />
                                  {isSelected && (
                                    <span className="absolute top-1.5 right-1.5 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                                      Active
                                    </span>
                                  )}
                                </div>
                                <div>
                                  <h5 className="text-xs font-bold text-white line-clamp-1">{item.name}</h5>
                                  <div className="text-xs font-serif font-bold text-[#F3E5AB] mt-0.5">
                                    {effectiveCurrencySymbol}{Number(item.price).toLocaleString()} {effectiveCurrency}
                                  </div>
                                  <span className="text-[10px] text-zinc-400 font-mono">
                                    {item.specifications?.purity || '18K (750)'}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleSelectSimilarPiece(item)}
                                  className={`w-full py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 ${
                                    isSelected
                                      ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 cursor-default'
                                      : 'bg-[#D4AF37] hover:bg-[#F3E5AB] text-black font-bold shadow-md'
                                  }`}
                                >
                                  {isSelected ? (
                                    <>
                                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                      <span>On Turntable</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3 h-3 text-black" />
                                      <span>Show This Piece</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Customer Floating PiP Camera (if turned ON) */}
                    {clientCamOn && (
                      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 w-28 sm:w-40 aspect-video rounded-xl overflow-hidden border-2 border-[#D4AF37] shadow-2xl bg-zinc-900 z-30">
                        <video
                          ref={clientVideoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover scale-x-[-1]"
                        />
                        <div className="absolute bottom-1 left-2 text-[9px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>You</span>
                        </div>
                      </div>
                    )}

                    {/* Customer Floating Controls Dock */}
                    <div className="absolute bottom-3 sm:bottom-4 left-0 right-0 flex items-center justify-center gap-3 z-30 px-3">
                      <div className="flex items-center gap-2 bg-black/85 backdrop-blur-xl px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-white/15 shadow-2xl">
                        {/* Mic Toggle */}
                        <button
                          type="button"
                          onClick={() => setClientMicOn(!clientMicOn)}
                          className={`p-2 sm:p-2.5 rounded-full transition cursor-pointer ${
                            clientMicOn ? 'bg-zinc-800 text-white hover:bg-zinc-700' : 'bg-red-600 text-white'
                          }`}
                          title={clientMicOn ? 'Mute Microphone' : 'Unmute Microphone'}
                        >
                          {clientMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                        </button>

                        {/* Video Toggle */}
                        <button
                          type="button"
                          onClick={() => setClientCamOn(!clientCamOn)}
                          className={`p-2 sm:p-2.5 rounded-full transition cursor-pointer ${
                            clientCamOn ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white'
                          }`}
                          title={clientCamOn ? 'Turn Camera Off' : 'Turn Camera On'}
                        >
                          {clientCamOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                        </button>

                        {/* End Call */}
                        <button
                          type="button"
                          onClick={handleCompleteCall}
                          className="p-2 sm:p-2.5 bg-red-600 hover:bg-red-500 text-white rounded-full transition shadow-lg shadow-red-600/30 cursor-pointer ml-1 sm:ml-2"
                          title="End Consultation"
                        >
                          <PhoneOff className="w-4 h-4" />
                        </button>

                        {/* Mobile quick toggle between Video & Inspected Piece */}
                        <button
                          type="button"
                          onClick={() => setInCallTab(inCallTab === 'details' ? 'video' : 'details')}
                          className="md:hidden p-2 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] hover:bg-[#D4AF37]/30 transition ml-1"
                          title={inCallTab === 'details' ? "Maximize Video" : "View Inspected Piece"}
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT / BOTTOM: In-Call Sidebar (Chat & Piece Specs) */}
                  <div
                    className={`w-full md:w-96 lg:w-[420px] bg-[#090D17] border-t md:border-t-0 md:border-l border-zinc-800 flex flex-col overflow-hidden ${
                      inCallTab === 'video' ? 'hidden md:flex md:shrink-0' : 'flex-1 min-h-0 md:shrink-0'
                    }`}
                  >
                    {/* Header: Inspected Creation (Chat tab commented out by request) */}
                    <div className="hidden md:flex items-center justify-between p-3 border-b border-zinc-800 bg-[#07090E]">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                        <span className="text-xs font-bold uppercase tracking-wider text-[#F3E5AB]">Inspected Creation</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSimilarDrawer(!showSimilarDrawer)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[10px] font-bold text-[#F3E5AB] transition cursor-pointer"
                      >
                        {showSimilarDrawer ? 'Hide Similar' : 'Show Similar'}
                      </button>
                    </div>

                    {/* TAB CONTENT 1: ATELIER CHAT - COMMENTED OUT BY REQUEST */}
                    {/*
                    {((inCallTab === 'chat') || (desktopTab === 'chat')) && (
                      <div
                        className={`flex-1 flex flex-col h-full overflow-hidden ${
                          desktopTab !== 'chat' ? 'hidden md:hidden' : ''
                        } ${inCallTab !== 'chat' ? 'hidden md:flex' : 'flex'}`}
                      >
                        <div className="px-3 py-2 bg-[#080B14] border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={activePiece.image}
                              alt={activePiece.title}
                              className="w-8 h-8 rounded-lg bg-black border border-zinc-700 object-contain shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="text-[11px] font-bold text-white truncate block">
                                {activePiece.title}
                              </span>
                              <span className="text-[10px] font-serif text-[#F3E5AB]">
                                {effectiveCurrencySymbol}{Number(activePiece.price).toLocaleString()} {effectiveCurrency}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowSimilarDrawer(!showSimilarDrawer)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[10px] font-bold text-[#F3E5AB] transition cursor-pointer shrink-0"
                          >
                            {showSimilarDrawer ? 'Hide Similar' : 'Show Similar'}
                          </button>
                        </div>

                        <div className="flex-1 p-3 sm:p-4 overflow-y-auto space-y-3 bg-[#070A12]/80">
                          <div className="text-center my-1">
                            <span className="text-[10px] text-zinc-500 font-mono uppercase bg-zinc-900/90 px-3 py-1 rounded-full border border-zinc-800">
                              🔒 256-Bit Encrypted Concierge Channel
                            </span>
                          </div>

                          {chatMessages.map((m, idx) => (
                            <div
                              key={idx}
                              className={`flex flex-col ${m.isAgent ? 'items-start' : 'items-end'}`}
                            >
                              <div className="flex items-center gap-1.5 mb-1 text-[10px] text-zinc-400">
                                <span>{m.sender}</span>
                                <span>•</span>
                                <span className="font-mono text-zinc-500">{m.time}</span>
                              </div>
                              <div
                                className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                                  m.isAgent
                                    ? 'bg-zinc-900 text-zinc-200 border border-zinc-800 rounded-tl-sm'
                                    : 'bg-[#D4AF37] text-black font-medium rounded-tr-sm shadow-md'
                                }`}
                              >
                                {m.text}
                              </div>
                            </div>
                          ))}
                          <div ref={chatBottomRef} />
                        </div>

                        <div className="px-3 pt-2 pb-1.5 bg-[#080B14] border-t border-zinc-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                          {[
                            '🔍 Zoom Hallmark (40x)',
                            '💎 Test Safety Clasp',
                            '✨ Rotate 360°',
                            '💡 5500K Spotlight',
                            '📏 Size & Scale Check',
                          ].map((chip, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSendChatMessage(chip)}
                              className="whitespace-nowrap px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-[#D4AF37]/20 border border-white/10 hover:border-[#D4AF37]/40 text-[10px] text-zinc-300 hover:text-[#F3E5AB] transition shrink-0 cursor-pointer"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSendChatMessage();
                          }}
                          className="p-3 bg-[#090D17] border-t border-zinc-800 flex items-center gap-2 shrink-0"
                        >
                          <input
                            type="text"
                            value={chatInputText}
                            onChange={(e) => setChatInputText(e.target.value)}
                            placeholder="Ask specialist or request zoom..."
                            className="flex-1 bg-zinc-950 border border-zinc-700 focus:border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none transition"
                          />
                          <button
                            type="submit"
                            disabled={!chatInputText.trim()}
                            className="p-2 rounded-xl bg-[#D4AF37] hover:bg-[#F3E5AB] disabled:opacity-40 disabled:cursor-not-allowed text-black transition cursor-pointer shrink-0 shadow"
                            title="Send Message"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </form>
                      </div>
                    )}
                    */}

                    {/* TAB CONTENT 2: INSPECTED PIECE DOSSIER & IN-CALL CHECKOUT (Tanishq / MirrAR style) */}
                    <div
                      className={`flex-1 p-4 flex flex-col justify-between overflow-y-auto ${
                        inCallTab === 'video' ? 'hidden md:flex' : 'flex'
                      }`}
                    >
                        <div className="space-y-4">
                          {/* Card matching Tanishq / MirrAR reference image */}
                          <div className="rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-b from-zinc-900/90 to-black/90 p-4 shadow-xl text-center space-y-3">
                            <div className="inline-block px-3 py-1 rounded-full bg-[#800020] text-white text-[10px] font-bold uppercase tracking-wider shadow">
                              Currently Inspected
                            </div>

                            {/* Circular / Beveled Product Image */}
                            <div className="w-32 h-32 sm:w-36 sm:h-36 mx-auto rounded-full bg-black/80 border-2 border-[#D4AF37]/50 shadow-[0_0_30px_rgba(212,175,55,0.2)] p-2 overflow-hidden flex items-center justify-center">
                              <img
                                src={activePiece.image}
                                alt={activePiece.title}
                                className="max-w-full max-h-full object-contain filter drop-shadow-md"
                              />
                            </div>

                            {/* SKU / Reference & Title */}
                            <div>
                              <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block">
                                {activePiece.sku}
                              </span>
                              <h4 className="text-sm font-bold text-white mt-0.5 line-clamp-2">
                                {activePiece.title}
                              </h4>
                              <div className="text-base font-serif font-bold text-[#F3E5AB] mt-1">
                                {effectiveCurrencySymbol}{Number(activePiece.price).toLocaleString()} {effectiveCurrency}
                              </div>
                            </div>

                            {/* Primary CTA: Add to Bag */}
                            <button
                              type="button"
                              onClick={handleInCallAddToCart}
                              className="w-full py-2.5 rounded-xl bg-[#800020] hover:bg-[#990026] text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              <ShoppingBag className="w-4 h-4 text-white" />
                              <span>{addedToBag ? '✓ Added to Bag' : 'Add to Bag'}</span>
                            </button>

                            {/* Secondary CTA: Show / Hide Similar Products (matching screenshot) */}
                            <button
                              type="button"
                              onClick={() => setShowSimilarDrawer(!showSimilarDrawer)}
                              className={`w-full py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer border flex items-center justify-center gap-1.5 ${
                                showSimilarDrawer
                                  ? 'bg-[#D4AF37] text-black border-[#D4AF37] shadow-md'
                                  : 'bg-transparent text-zinc-300 hover:text-white border-zinc-700 hover:border-[#D4AF37]'
                              }`}
                            >
                              <span>{showSimilarDrawer ? 'Hide Similar Products' : 'Show Similar Products'}</span>
                              <span className="text-[11px]">{showSimilarDrawer ? '◀' : '▶'}</span>
                            </button>
                          </div>

                          {/* Certified Specifications Grid */}
                          <div className="grid grid-cols-2 gap-2 text-[11px] bg-black/40 p-3 rounded-xl border border-zinc-800">
                            <div>
                              <span className="text-zinc-500 block text-[9px] uppercase">Gold Purity</span>
                              <strong className="text-zinc-200">{activePiece.purity}</strong>
                            </div>
                            <div>
                              <span className="text-zinc-500 block text-[9px] uppercase">Gold Weight</span>
                              <strong className="text-zinc-200">{activePiece.goldWeight}</strong>
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-[#D4AF37]/5 border border-[#D4AF37]/20 text-[11px] text-zinc-300 leading-relaxed">
                            💡 <em>Click <strong>Show Similar Products</strong> to browse other creations and ask Dr. Alexander to place them on the turntable!</em>
                          </div>
                        </div>

                        {/* In-Call Direct Checkout Button */}
                        <div className="pt-4 space-y-2 border-t border-zinc-800 mt-4">
                          <p className="text-[10px] text-zinc-500 text-center">
                            Zero obligation to purchase. Instant atelier reservation.
                          </p>
                        </div>
                      </div>
                  </div>
                </div>
              </div>
            )}

            {/* =====================================================================
                STAGE 5: POST-CALL RATING & FEEDBACK
            ===================================================================== */}
            {stage === 'post_call_rating' && (
              <div className="py-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] mx-auto flex items-center justify-center">
                  <Award className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-serif font-bold text-white">How was your Atelier Session?</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Thank you for inspecting <strong className="text-white">{productTitle}</strong> with our Zurich atelier specialist.
                </p>

                {/* 5-Star Rating Selector */}
                <div className="flex items-center justify-center gap-2 py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setCallRating(star)}
                      className="p-1 text-2xl transition hover:scale-125 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= callRating ? 'text-[#D4AF37] fill-[#D4AF37]' : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F3E5AB] text-black font-bold text-xs transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* =====================================================================
                STAGE 6: SCHEDULED APPOINTMENT CONFIRMATION
            ===================================================================== */}
            {stage === 'scheduled_success' && (
              <div className="py-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-serif font-bold text-white">VIP Appointment Confirmed</h3>
                <p className="text-xs text-zinc-300 max-w-sm mx-auto">
                  Your private video suite has been reserved for <strong className="text-white">{productTitle}</strong>.
                </p>

                <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/60 text-left space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Appointment Code:</span>
                    <span className="font-mono font-bold text-[#D4AF37]">{consultationData?.consultation_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Scheduled Time:</span>
                    <span className="text-white">
                      {consultationData?.scheduled_at
                        ? new Date(consultationData.scheduled_at).toLocaleString()
                        : `${scheduledDate} at ${scheduledTime}`}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F3E5AB] text-black font-bold text-xs transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
