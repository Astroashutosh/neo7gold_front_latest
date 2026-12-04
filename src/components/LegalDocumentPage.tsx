'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, ArrowUp, ArrowUpRight, CalendarDays, CheckCircle2,
  Cookie, FileText, Gem, Handshake, LockKeyhole, PackageCheck,
  Scale, ShieldCheck, Sparkles, Store, Truck, UserCheck, Wallet,
  AlertTriangle, Archive, Fingerprint, RotateCcw, BookOpen,
} from 'lucide-react';
import { getPublicLegalDocument, PublicLegalDocument } from '@/lib/api';
import LegalSectionsRenderer from '@/components/LegalSectionsRenderer';

type LegalSection = {
  id?: number | string;
  title?: string;
  enabled?: boolean;
  content?: string;
  [key: string]: unknown;
};

type LegalDocumentWithSections = PublicLegalDocument & {
  sections?: LegalSection[];
};

type PageConfig = {
  slug: string;
  eyebrow: string;
  intro: string;
  concept: string;
  icon: React.ElementType;
  accent: string;
  panel: string;
  motif: 'editorial' | 'seal' | 'minimal' | 'dossier' | 'concierge' | 'grid' | 'journey' | 'delivery' | 'security' | 'compliance' | 'archive';
};

const CONFIG: Record<string, PageConfig> = {
  terms: {
    slug: 'terms', eyebrow: 'THE MARKETPLACE CHARTER',
    intro: 'The principles, responsibilities and conditions that shape every experience across NEOS7 GOLD.',
    concept: 'A considered framework for exceptional experiences.',
    icon: Scale, accent: '#E4C47D', panel: 'from-[#101116] via-[#0B0C10] to-[#08090C]', motif: 'editorial',
  },
  privacy: {
    slug: 'privacy', eyebrow: 'YOUR TRUST, OUR PRIORITY',
    intro: 'Learn how information is handled, protected and respected throughout your NEOS7 GOLD experience.',
    concept: 'Privacy is an essential part of luxury.',
    icon: LockKeyhole, accent: '#E4C47D', panel: 'from-[#12141A] via-[#0D0F14] to-[#08090C]', motif: 'seal',
  },
  'cookie-policy': {
    slug: 'cookie-policy', eyebrow: 'A MORE PERSONAL EXPERIENCE',
    intro: 'Understand how cookies and similar technologies help the marketplace work smoothly.',
    concept: 'A seamless experience, thoughtfully remembered.',
    icon: Cookie, accent: '#D9B66C', panel: 'from-[#111217] via-[#0C0D11] to-[#08090C]', motif: 'minimal',
  },
  'seller-agreement': {
    slug: 'seller-agreement', eyebrow: 'PARTNER WITH DISTINCTION',
    intro: 'The partnership framework for sellers presenting their collections to the NEOS7 GOLD community.',
    concept: 'A partnership built on craftsmanship and trust.',
    icon: Handshake, accent: '#E4C47D', panel: 'from-[#14151A] via-[#0D0F13] to-[#08090C]', motif: 'dossier',
  },
  'buyer-agreement': {
    slug: 'buyer-agreement', eyebrow: 'THE BUYER EXPERIENCE',
    intro: 'Important information about purchasing, customer responsibilities and your marketplace experience.',
    concept: 'Confidence in every considered purchase.',
    icon: Wallet, accent: '#E4C47D', panel: 'from-[#131419] via-[#0D0F13] to-[#08090C]', motif: 'concierge',
  },
  'marketplace-rules': {
    slug: 'marketplace-rules', eyebrow: 'THE STANDARD OF OUR MARKETPLACE',
    intro: 'The standards that help keep our marketplace consistent, respectful and trusted.',
    concept: 'Clear standards. Exceptional community.',
    icon: BookOpen, accent: '#E4C47D', panel: 'from-[#12141A] via-[#0D0F14] to-[#08090C]', motif: 'grid',
  },
  returns: {
    slug: 'returns', eyebrow: 'CARE BEYOND THE PURCHASE',
    intro: 'Explore the applicable return, exchange and refund terms for eligible marketplace orders.',
    concept: 'Thoughtful support at every step.',
    icon: RotateCcw, accent: '#E4C47D', panel: 'from-[#14151A] via-[#0D0F13] to-[#08090C]', motif: 'journey',
  },
  shipping: {
    slug: 'shipping', eyebrow: 'DELIVERY, WITH CARE',
    intro: 'Information about order processing, dispatch, delivery and shipment-related support.',
    concept: 'From our marketplace to your doorstep.',
    icon: Truck, accent: '#E4C47D', panel: 'from-[#12151A] via-[#0D1014] to-[#08090C]', motif: 'delivery',
  },
  'aml-kyc-policy': {
    slug: 'aml-kyc-policy', eyebrow: 'IDENTITY & INTEGRITY',
    intro: 'Read the verification and compliance standards that support a secure marketplace.',
    concept: 'Trust is strengthened through responsible verification.',
    icon: Fingerprint, accent: '#E4C47D', panel: 'from-[#12151B] via-[#0D1016] to-[#08090C]', motif: 'security',
  },
  'prohibited-products': {
    slug: 'prohibited-products', eyebrow: 'RESPONSIBLE MARKETPLACE',
    intro: 'Review the product and listing standards that apply to items offered through the marketplace.',
    concept: 'Protecting quality, safety and confidence.',
    icon: AlertTriangle, accent: '#E4C47D', panel: 'from-[#151419] via-[#0E0F13] to-[#08090C]', motif: 'compliance',
  },
  'data-retention-policy': {
    slug: 'data-retention-policy', eyebrow: 'INFORMATION LIFECYCLE',
    intro: 'Understand the principles governing the retention, management and disposal of information.',
    concept: 'Information managed with purpose and care.',
    icon: Archive, accent: '#E4C47D', panel: 'from-[#12141A] via-[#0D0F14] to-[#08090C]', motif: 'archive',
  },
};



export default function PremiumLegalPage({ slug }: { slug: string }) {
  const config = CONFIG[slug] || CONFIG.terms;
  const Icon = config.icon;
  const [document, setDocument] = useState<LegalDocumentWithSections | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await getPublicLegalDocument(slug);
        if (!active) return;
        if ((response?.success || (response as { status?: boolean })?.status) && response?.data) {
          setDocument(response.data as LegalDocumentWithSections);
        } else {
          setError(response?.message || 'This legal document could not be found.');
        }
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load this document.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!document) return;
    window.document.title = document.seo_title || document.title;
    const description = document.seo_description || '';
    let meta = window.document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = window.document.createElement('meta');
      meta.name = 'description';
      window.document.head.appendChild(meta);
    }
    meta.content = description;
  }, [document]);

  useEffect(() => {
    const update = () => {
      const total = window.document.documentElement.scrollHeight - window.innerHeight;
      setProgress(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
      setShowTop(window.scrollY > 420);
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
    return () => window.removeEventListener('scroll', update);
  }, []);

  const effectiveDate = useMemo(() => document?.effective_date
    ? new Date(document.effective_date).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'long', year: 'numeric',
      })
    : 'Not specified', [document?.effective_date]);

  if (loading) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#08090C] px-5 text-[#F2F2EF]">
        <div className="text-center">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            <div className="absolute inset-0 animate-spin rounded-full border border-[#C9A45C]/20 border-t-[#E4C47D]" />
            <div className="absolute inset-4 animate-[spin_8s_linear_infinite_reverse] rounded-full border border-[#C9A45C]/20" />
            <Gem size={32} strokeWidth={1} className="animate-pulse text-[#D6B56D]" />
          </div>
          <p className="mt-7 text-[10px] uppercase tracking-[0.4em] text-[#D6B56D]">NEOS7 GOLD</p>
          <p className="mt-3 text-xs tracking-[0.2em] text-[#737A87]">PREPARING YOUR EXPERIENCE</p>
        </div>
      </main>
    );
  }

  if (error || !document) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#08090C] px-5 text-[#F2F2EF]">
        <div className="w-full max-w-xl border border-[#C9A45C]/25 bg-[#101115] p-9 text-center md:p-14">
          <ShieldCheck size={46} strokeWidth={1} className="mx-auto mb-7 text-[#D6B56D]" />
          <p className="text-[10px] uppercase tracking-[0.4em] text-[#D6B56D]">NEOS7 GOLD · LEGAL CENTRE</p>
          <h1 className="mt-5 font-serif text-3xl md:text-4xl">Document Unavailable</h1>
          <p className="mt-5 text-sm leading-7 text-[#9298A4]">{error || 'This document is not available.'}</p>
          <Link href="/" className="mt-9 inline-flex items-center gap-3 bg-gradient-to-r from-[#C49A4A] to-[#E7C77F] px-8 py-4 text-[10px] uppercase tracking-[0.2em] text-black transition hover:brightness-110">
            <ArrowLeft size={15} /> Back to Home
          </Link>
        </div>
      </main>
    );
  }

  const hasSections = Boolean(document.sections?.some(section => section.enabled !== false));
  const hasContent = Boolean(document.content?.trim());

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#08090C] text-[#F2F2EF]">
      <div className="fixed left-0 right-0 top-0 z-[100] h-[2px] bg-white/5">
        <div className="h-full bg-gradient-to-r from-[#8B642B] via-[#F0D99C] to-[#B58A3D] shadow-[0_0_14px_rgba(214,181,109,.65)] transition-[width] duration-150" style={{ width: `${progress}%` }} />
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-48 top-0 h-[620px] w-[620px] rounded-full bg-[#687080]/[0.07] blur-[170px]" />
        <div className="absolute -left-56 top-[42%] h-[520px] w-[520px] rounded-full bg-[#687080]/[0.045] blur-[170px]" />
        <div className="absolute inset-0 opacity-[0.022]" style={{ backgroundImage: 'linear-gradient(rgba(201,164,92,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(201,164,92,.5) 1px, transparent 1px)', backgroundSize: '62px 62px' }} />
      </div>

      {/* <section className={`relative overflow-hidden border-b border-[#C9A45C]/20 bg-gradient-to-br ${config.panel}`}>
        <div className="mx-auto w-full px-5 pb-14 pt-9 sm:px-8 md:pb-20 md:pt-14 lg:px-14 xl:px-20">
          <Link href="/" className="group inline-flex items-center gap-3 text-xs text-[#9298A4] transition hover:text-[#E5C77F]">
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" /> Back to Home
          </Link>

          <div className={`mt-14 grid items-center gap-12 lg:mt-20 ${config.motif === 'minimal' ? 'lg:grid-cols-[1fr_280px]' : 'lg:grid-cols-[minmax(0,1fr)_390px]'} xl:gap-20`}>
            <div className="relative z-10">
              <div className="mb-7 flex items-center gap-3">
                <span className="h-px w-11 bg-[#D7B66D]" />
                <span className="text-[10px] uppercase tracking-[0.38em] text-[#D7B66D]">NEOS7 GOLD / {config.eyebrow}</span>
              </div>

              <div className="mb-7 inline-flex items-center gap-3 border border-[#C9A45C]/30 bg-[#C9A45C]/[0.07] px-4 py-2.5">
                <Icon size={16} className="text-[#E1C47E]" />
                <span className="text-[9px] uppercase tracking-[0.24em] text-[#D7C7A7]">{config.concept}</span>
              </div>

              <h1 className="max-w-4xl font-serif text-5xl leading-[1.03] tracking-tight text-[#F5F5F2] sm:text-6xl md:text-7xl lg:text-[82px]">{document.title}</h1>
              <p className="mt-7 max-w-2xl text-sm leading-8 text-[#A2A7B2] md:text-base">{document.seo_description || config.intro}</p>

              <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4 text-xs text-[#9298A4]">
                <span className="inline-flex items-center gap-2"><CalendarDays size={15} className="text-[#D7B66D]" /> Effective {effectiveDate}</span>
                <span className="inline-flex items-center gap-2"><FileText size={15} className="text-[#D7B66D]" /> Version {document.version || '1.0'}</span>
                <span className="inline-flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${document.status === 'Published' ? 'bg-emerald-400' : 'bg-amber-400'}`} /> {document.status}</span>
              </div>
            </div>

            <HeroMotif motif={config.motif} Icon={Icon} />
          </div>

          <div className="mt-16 flex items-center gap-4 md:mt-20">
            <span className="h-px w-16 bg-[#C9A45C]/50" />
            <span className="h-2 w-2 rotate-45 border border-[#D6B56D]" />
            <span className="h-px flex-1 bg-gradient-to-r from-[#C9A45C]/30 to-transparent" />
          </div>
        </div>
      </section> */}



{/* PREMIUM DYNAMIC LEGAL HERO */}

<section
  className={`legal-hero relative isolate overflow-hidden border-b border-[#C9A45C]/20 bg-gradient-to-br ${config.panel}`}
>
  {/* Background effects */}
  <div className="pointer-events-none absolute inset-0 overflow-hidden">

    <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-[#C9A45C]/[0.045] blur-[130px]" />

    <div className="absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-[#C9A45C]/[0.055] blur-[150px]" />

    <div
      className="absolute inset-0 opacity-[0.025]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(201,164,92,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(201,164,92,.6) 1px, transparent 1px)',
        backgroundSize: '70px 70px',
      }}
    />

  </div>

  <div className="relative mx-auto max-w-[1380px] w-[95%] pb-12 pt-9 md:pb-16 md:pt-12">

    {/* Navigation */}
    <Link
      href="/"
      className="group inline-flex items-center gap-3 text-xs text-[#9298A4] transition-all duration-300 hover:text-[#E5C77F]"
    >
      <ArrowLeft
        size={16}
        className="transition-transform duration-300 group-hover:-translate-x-1"
      />
      Back to Home
    </Link>

    {/* Main Hero */}
    <div className={`legal-hero-layout mt-12 grid items-center gap-12 lg:mt-16 lg:gap-16 ${
      config.motif === 'minimal'
        ? 'lg:grid-cols-[minmax(0,1fr)_300px]'
        : 'lg:grid-cols-[minmax(0,1fr)_390px]'
    }`}>

      {/* LEFT CONTENT */}
      <div className="legal-hero-content relative z-10">

        {/* Eyebrow */}
        <div className="legal-hero-eyebrow mb-7 flex items-center gap-3">
          <span className="h-px w-11 bg-[#D7B66D]" />

          <span className="text-[9px] font-semibold uppercase tracking-[0.4em] text-[#D7B66D] sm:text-[10px]">
            NEOS7 GOLD · {config.eyebrow}
          </span>
        </div>

        {/* Concept Badge */}
        <div className="legal-concept-badge mb-7 inline-flex max-w-full items-center gap-3 border border-[#C9A45C]/30 bg-[#C9A45C]/[0.055] px-4 py-3 backdrop-blur-sm transition-all duration-500 hover:border-[#E2C47D]/70 hover:bg-[#C9A45C]/[0.10]">

          <Icon
            size={17}
            strokeWidth={1.5}
            className="shrink-0 text-[#E1C47E]"
          />

          <span className="text-[9px] font-medium uppercase tracking-[0.2em] text-[#D7C7A7]">
            {config.concept}
          </span>

        </div>

        {/* Title */}
        <h1 className="legal-hero-title max-w-4xl font-serif text-5xl leading-[1.02] tracking-tight text-[#F5F5F2] sm:text-6xl md:text-7xl lg:text-[76px] xl:text-[84px]">
          {document.title}
          <span className="text-[#D6B56D]">.</span>
        </h1>

        {/* Description */}
        <p className="mt-7 max-w-2xl text-sm leading-8 text-[#A2A7B2] md:text-base">
          {document.seo_description || config.intro}
        </p>

        {/* Document Meta */}
        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4 text-[11px] text-[#9298A4]">

          <span className="inline-flex items-center gap-2">
            <CalendarDays size={15} className="text-[#D7B66D]" />
            Effective {effectiveDate}
          </span>

          <span className="hidden h-4 w-px bg-white/15 sm:block" />

          <span className="inline-flex items-center gap-2">
            <FileText size={15} className="text-[#D7B66D]" />
            Version {document.version || '1.0'}
          </span>

          <span className="hidden h-4 w-px bg-white/15 sm:block" />

          <span className="inline-flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                document.status === 'Published'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.7)]'
                  : 'bg-amber-400'
              }`}
            />
            {document.status}
          </span>

        </div>

      </div>

      {/* RIGHT DYNAMIC VISUAL */}
      <div className="legal-hero-visual relative z-10 mx-auto flex w-full items-center justify-center">

        {/* Decorative ambient glow */}
        <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-[#C9A45C]/[0.08] blur-[90px]" />

        <div className="legal-hero-art relative w-full transition-transform duration-700 hover:scale-[1.035]">

          <HeroMotif
            motif={config.motif}
            Icon={Icon}
          />

        </div>

      </div>

    </div>

    {/* Bottom ornament */}
    <div className="legal-hero-divider mt-14 flex items-center gap-4 md:mt-16">

      <span className="h-px w-16 bg-[#C9A45C]/50" />

      <span className="h-2 w-2 rotate-45 border border-[#D6B56D]" />

      <span className="h-px flex-1 bg-gradient-to-r from-[#C9A45C]/30 to-transparent" />

    </div>

  </div>
</section>






      <section className="relative mx-auto max-w-[1380px] w-[95%] pt-8">
        <div className="grid gap-px overflow-hidden border border-[#B89551]/25 bg-[#B89551]/20 sm:grid-cols-3">
          <MetaTile label="Document Category" value={document.document_type || 'Legal Document'} icon={<BookOpen size={23} />} />
          <MetaTile label="Current Version" value={document.version || '1.0'} icon={<CheckCircle2 size={23} />} />
          <MetaTile label="Effective Date" value={effectiveDate} icon={<CalendarDays size={23} />} />
        </div>
      </section>

      <section className="relative mx-auto max-w-[1380px] w-[95%] py-16 md:py-24">
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-[#B89551]/25 pb-8 md:flex-row md:items-end">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-10 bg-gradient-to-r from-[#D7B66D] to-transparent" />
              <p className="text-[10px] uppercase tracking-[0.38em] text-[#D7B66D]">Official Legal Document</p>
            </div>
            <h2 className="font-serif text-3xl leading-tight text-[#F2F2EF] sm:text-4xl md:text-5xl">{document.title}</h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[#9298A4]">Please review this document carefully. It contains the current information published by NEOS7 GOLD.</p>
          </div>
          <button type="button" onClick={() => window.print()} className="group inline-flex shrink-0 items-center justify-center gap-3 self-start border border-[#C9A45C]/40 bg-[#C9A45C]/[0.06] px-6 py-4 text-[10px] font-medium uppercase tracking-[0.22em] text-[#E1C47E] transition-all hover:-translate-y-1 hover:border-[#E2C47D]/70 hover:bg-[#C9A45C]/[0.12] md:self-auto">
            <FileText size={15} /> Print Document <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </button>
        </div>

        {/* Render each CMS section as its own independent card. */}
        <div className="relative w-full">
            {hasSections || hasContent ? (
              <LegalSectionsRenderer sections={document.sections as never} legacyContent={document.content} />
            ) : (
              <div className="py-24 text-center">
                <FileText size={42} className="mx-auto mb-5 text-[#D6B56D]" />
                <p className="text-sm text-[#9298A4]">No content is currently available for this document.</p>
              </div>
            )}

        </div>

        <div className="relative mt-20 border-t border-[#C9A45C]/25 px-5 pb-16 pt-16 text-center sm:mt-24 sm:pt-20">
          <div className="mx-auto flex max-w-xl flex-col items-center">
            <div className="mb-7 flex w-full items-center justify-center gap-5">
              <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#C9A45C]/55" />
              <Gem size={22} strokeWidth={1.1} className="text-[#D6B56D]" />
              <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#C9A45C]/55" />
            </div>

            <p className="font-serif text-2xl font-semibold tracking-tight text-[#F4F4F2] sm:text-3xl">
              NEOS7 GOLD
            </p>
            <p className="mt-3 text-[8px] uppercase tracking-[0.42em] text-[#626875] sm:text-[9px]">
              Excellence · Trust · Timeless Elegance
            </p>

            <Link
              href="/"
              className="mt-10 inline-flex min-h-[47px] items-center justify-center gap-4 border border-[#8E713B]/65 bg-transparent px-8 py-3 text-[9px] font-medium uppercase tracking-[0.24em] text-[#D8B96F] transition-all duration-300 hover:border-[#D6B56D] hover:bg-[#C9A45C]/[0.07] hover:text-[#F2D995]"
            >
              Explore Collection
              <ArrowUpRight size={15} />
            </Link>

            <p className="mt-11 text-[8px] uppercase tracking-[0.22em] text-[#414754]">
              © NEOS7 GOLD · {document.title} · Version {document.version || '1.0'}
            </p>
          </div>
        </div>
      </section>

      {showTop && (
        <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A45C]/50 bg-[#101115]/95 text-[#E1C47E] shadow-[0_0_25px_rgba(201,164,92,.16)] backdrop-blur transition hover:-translate-y-1 hover:bg-[#D6B56D] hover:text-[#120D06]">
          <ArrowUp size={18} />
        </button>
      )}

      <style jsx global>{`
        @media print {
          body, main { background: #fff !important; color: #111 !important; }
          button, nav, main > section:last-of-type > div:last-child { display: none !important; }
          .legal-sections-list > section { break-inside: avoid; }
        }
      `}</style>
    </main>
  );
}

function MetaTile({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="group relative overflow-hidden bg-[#101115] p-5 transition-colors hover:bg-[#191C23] sm:p-7">
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#C9A45C]/[0.06] blur-2xl transition-transform group-hover:scale-150" />
      <div className="relative flex items-center justify-between gap-4">
        <div>
          <p className="text-[9px] uppercase tracking-[0.28em] text-[#858B96]">{label}</p>
          <p className="mt-3 font-serif text-xl text-[#E9E9E5]">{value}</p>
        </div>
        <span className="text-[#D6B56D]">{icon}</span>
      </div>
    </div>
  );
}

function HeroMotif({ motif, Icon }: { motif: PageConfig['motif']; Icon: React.ElementType }) {
  if (motif === 'minimal') {
    return (
      <div className="relative mx-auto flex h-[270px] w-[270px] items-center justify-center">
        <div className="absolute inset-0 rotate-45 border border-[#C9A45C]/30" />
        <div className="absolute inset-7 rotate-45 border border-dashed border-[#C9A45C]/35" />
        <div className="relative flex h-36 w-36 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#C9A45C]/[0.06] shadow-[0_0_80px_rgba(201,164,92,.12)]">
          <Icon size={62} strokeWidth={0.8} className="text-[#E4C47D]" />
        </div>
      </div>
    );
  }

  if (motif === 'grid') {
    return (
      <div className="mx-auto grid w-full max-w-[350px] grid-cols-2 gap-3">
        {[Scale, ShieldCheck, Store, CheckCircle2].map((Item, i) => (
          <div key={i} className={`flex aspect-square items-center justify-center border border-[#C9A45C]/25 bg-[#C9A45C]/[0.045] ${i === 1 || i === 2 ? 'translate-y-5' : ''}`}>
            <Item size={42} strokeWidth={1} className="text-[#D9B76D]" />
          </div>
        ))}
      </div>
    );
  }

  if (motif === 'journey' || motif === 'delivery') {
    const items = motif === 'delivery' ? [Store, PackageCheck, Truck] : [FileText, RotateCcw, Wallet];
    return (
      <div className="relative mx-auto w-full max-w-[360px] border border-[#C9A45C]/30 bg-[#C9A45C]/[0.045] p-8 sm:p-10">
        <div className="absolute left-[17%] right-[17%] top-1/2 h-px bg-gradient-to-r from-transparent via-[#C9A45C]/60 to-transparent" />
        <div className="relative flex items-center justify-between">
          {items.map((Item, i) => (
            <div key={i} className="flex h-16 w-16 items-center justify-center border border-[#C9A45C]/40 bg-[#0C0D11] text-[#E4C47D] shadow-[0_0_30px_rgba(201,164,92,.08)]">
              <Item size={26} strokeWidth={1.1} />
            </div>
          ))}
        </div>
        <p className="mt-9 text-center text-[9px] uppercase tracking-[0.35em] text-[#858B96]">{motif === 'delivery' ? 'Care at every stage' : 'A clear, considered process'}</p>
      </div>
    );
  }

  if (motif === 'security' || motif === 'seal') {
    return (
      <div className="relative mx-auto flex h-[320px] w-[320px] items-center justify-center">
        <div className="absolute inset-0 animate-[spin_48s_linear_infinite] rounded-full border border-[#C9A45C]/25" />
        <div className="absolute inset-5 animate-[spin_38s_linear_infinite_reverse] rounded-full border border-dashed border-[#C9A45C]/35" />
        <div className="absolute inset-12 rounded-full border border-[#C9A45C]/20" />
        <div className="relative flex h-48 w-48 items-center justify-center rounded-full border border-[#C9A45C]/45 bg-gradient-to-br from-[#D6B56D]/15 via-[#15141A] to-[#090A0E] shadow-[0_0_90px_rgba(201,164,92,.13)]">
          <div className="absolute inset-4 rounded-full border border-[#C9A45C]/20" />
          <Icon size={78} strokeWidth={0.85} className="relative animate-pulse text-[#E2C47D]" />
        </div>
        <Fingerprint size={19} className="absolute right-10 top-12 text-[#D6B56D]" />
        <Sparkles size={18} className="absolute bottom-12 left-8 text-[#D6B56D]" />
      </div>
    );
  }

  if (motif === 'compliance') {
    return (
      <div className="relative mx-auto w-full max-w-[340px] border border-[#C9A45C]/30 bg-[#101115] p-8 sm:p-10">
        <div className="absolute inset-3 border border-[#C9A45C]/15" />
        <div className="relative text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#C9A45C]/[0.06]">
            <Icon size={43} strokeWidth={1} className="text-[#E4C47D]" />
          </div>
          <p className="mt-7 font-serif text-2xl text-[#E9E9E5]">Marketplace Standards</p>
          <p className="mt-3 text-[9px] uppercase tracking-[0.3em] text-[#858B96]">Quality · Safety · Trust</p>
          <div className="mx-auto mt-7 h-px w-20 bg-[#C9A45C]/50" />
        </div>
      </div>
    );
  }

  if (motif === 'archive') {
    return (
      <div className="relative mx-auto w-full max-w-[330px] space-y-3">
        {[0, 1, 2].map((n) => (
          <div key={n} className={`flex items-center gap-5 border border-[#C9A45C]/25 bg-[#C9A45C]/[0.045] p-5 ${n === 1 ? 'ml-8' : n === 2 ? 'mr-8' : ''}`}>
            <Archive size={25} strokeWidth={1} className="text-[#D9B76D]" />
            <div className="flex-1">
              <div className="h-1.5 w-3/4 bg-[#C9A45C]/30" />
              <div className="mt-3 h-1 w-1/2 bg-[#C9A45C]/15" />
            </div>
            <span className="font-serif text-xl text-[#C9A45C]/70">0{n + 1}</span>
          </div>
        ))}
      </div>
    );
  }

  if (motif === 'concierge') {
    return (
      <div className="relative mx-auto w-full max-w-[330px] border border-[#C9A45C]/30 bg-gradient-to-br from-[#2A1D0D] to-[#100C07] p-8 shadow-[0_25px_80px_rgba(0,0,0,.4)]">
        <div className="flex items-center justify-between border-b border-[#C9A45C]/25 pb-5">
          <span className="text-[9px] uppercase tracking-[0.3em] text-[#D7B66D]">Guest Services</span>
          <Gem size={19} className="text-[#D7B66D]" />
        </div>
        <div className="py-10 text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#C9A45C]/[0.06]">
            <Icon size={43} strokeWidth={1} className="text-[#E4C47D]" />
          </div>
          <p className="mt-7 font-serif text-3xl text-[#E9E9E5]">The Buyer</p>
          <p className="mt-2 text-[9px] uppercase tracking-[0.3em] text-[#858B96]">Marketplace Experience</p>
        </div>
        <div className="border-t border-[#C9A45C]/25 pt-5 text-center text-[9px] uppercase tracking-[0.25em] text-[#858B96]">Considered · Personal · Refined</div>
      </div>
    );
  }

  if (motif === 'dossier') {
    return (
      <div className="relative mx-auto w-full max-w-[340px]">
        <div className="absolute -inset-4 rotate-3 border border-dashed border-[#C9A45C]/25" />
        <div className="relative border border-[#C9A45C]/35 bg-gradient-to-br from-[#14151A] via-[#0D0F13] to-[#08090C] p-8 shadow-[0_25px_80px_rgba(0,0,0,.45)]">
          <div className="flex items-center justify-between border-b border-[#C9A45C]/25 pb-5">
            <span className="text-[9px] uppercase tracking-[0.3em] text-[#D7B66D]">Official Record</span>
            <Handshake size={19} className="text-[#D7B66D]" />
          </div>
          <div className="py-11">
            <div className="mb-7 flex h-16 w-16 items-center justify-center border border-[#C9A45C]/40 bg-[#C9A45C]/[0.07]">
              <Store size={30} strokeWidth={1} className="text-[#E2C47D]" />
            </div>
            <p className="text-[9px] uppercase tracking-[0.35em] text-[#858B96]">Partnership Reference</p>
            <p className="mt-3 font-serif text-3xl text-[#EDEDE9]">NEOS7 GOLD</p>
          </div>
          <div className="border-t border-[#C9A45C]/25 pt-5 text-[9px] uppercase tracking-[0.25em] text-[#858B96]">Seller Partnership Charter</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-[340px] border border-[#C9A45C]/30 bg-gradient-to-br from-[#20170C] to-[#0E0B07] p-8">
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full border border-[#C9A45C]/20" />
      <div className="relative">
        <div className="flex h-20 w-20 items-center justify-center border border-[#C9A45C]/40 bg-[#C9A45C]/[0.06]">
          <Icon size={38} strokeWidth={1} className="text-[#E4C47D]" />
        </div>
        <p className="mt-9 text-[9px] uppercase tracking-[0.35em] text-[#858B96]">NEOS7 GOLD / PRINCIPLES</p>
        <p className="mt-3 font-serif text-3xl leading-tight text-[#E9E9E5]">Crafted with<br />Consideration.</p>
        <div className="mt-8 h-px w-full bg-gradient-to-r from-[#C9A45C]/60 to-transparent" />
      </div>
    </div>
  );
}
