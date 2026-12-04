'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DOMPurify from 'isomorphic-dompurify';
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowUp,
  CheckCircle2,
  Cookie,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  getPublicLegalDocument,
  PublicLegalDocument,
} from '@/lib/api';

export default function CookiePolicyPage() {
  const [document, setDocument] = useState<PublicLegalDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let active = true;

    const loadDocument = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await getPublicLegalDocument('cookie-policy');

        if (!active) return;
        if (response?.data) {
          setDocument(response.data);
        } else {
          setError(response?.message || 'Cookie Policy not found.');
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load Cookie Policy.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDocument();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!document) return;

    window.document.title = document.seo_title || document.title;
    let meta = window.document.querySelector(
      'meta[name="description"]'
    ) as HTMLMetaElement | null;

    if (!meta) {
      meta = window.document.createElement('meta');
      meta.name = 'description';
      window.document.head.appendChild(meta);
    }
    meta.content = document.seo_description || '';
  }, [document]);

  useEffect(() => {
    const updateProgress = () => {
      const root = window.document.documentElement;
      const scrollable = root.scrollHeight - window.innerHeight;
      setProgress(
        scrollable > 0 ? Math.min(100, (window.scrollY / scrollable) * 100) : 0
      );
      setShowTop(window.scrollY > 420);
    };

    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
    return () => window.removeEventListener('scroll', updateProgress);
  }, []);

  const safeContent = useMemo(
    () =>
      DOMPurify.sanitize(document?.content || '', {
        USE_PROFILES: { html: true },
        ADD_ATTR: ['target', 'rel'],
      }),
    [document?.content]
  );

  const formattedDate = document?.effective_date
    ? new Date(document.effective_date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : 'Not specified';

  if (loading) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#08090D] px-5">
        <div className="text-center">
          <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#C9A45C]/30">
            <div className="absolute inset-1 animate-spin rounded-full border border-transparent border-t-[#C9A45C]" />
            <Cookie size={30} strokeWidth={1.1} className="text-[#C9A45C]" />
          </div>
          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[.42em] text-[#D6B56D]">
            NEOS7 GOLD
          </p>
          <p className="mt-3 text-[10px] uppercase tracking-[.25em] text-[#89847C]">
            Preparing legal document
          </p>
        </div>
      </main>
    );
  }

  if (error || !document) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#08090D] px-5 py-16 text-[#F4F0E8]">
        <div className="w-full max-w-xl border border-[rgba(201,164,92,.22)] bg-[#10121A] px-8 py-12 text-center shadow-[0_25px_80px_rgba(0,0,0,.35)] md:px-14">
          <Cookie size={42} strokeWidth={1} className="mx-auto mb-6 text-[#C9A45C]" />
          <p className="text-[9px] font-semibold uppercase tracking-[.4em] text-[#C9A45C]">
            NEOS7 GOLD · LEGAL LIBRARY
          </p>
          <h1 className="mt-5 font-serif text-3xl md:text-4xl">Cookie Policy unavailable</h1>
          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#A7A29A]">
            {error || 'This document is not currently available.'}
          </p>
          <Link
            href="/"
            className="mt-9 inline-flex items-center gap-3 bg-[#C9A45C] px-7 py-4 text-[10px] font-semibold uppercase tracking-[.2em] text-[#08090D] transition hover:bg-[#E2C47D]"
          >
            <ArrowLeft size={14} /> Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#08090D] text-[#F4F0E8] selection:bg-[#C9A45C]/40 selection:text-white">
      <style>{`
        @keyframes ng-fade-up { from { opacity: 0; transform: translate3d(0, 22px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
        @keyframes ng-shimmer { 0% { transform: translateX(-120%); } 55%, 100% { transform: translateX(340%); } }
        .ng-fade-up { animation: ng-fade-up .9s cubic-bezier(.2,.7,.2,1) both; }
        .ng-shimmer { animation: ng-shimmer 5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .ng-fade-up, .ng-shimmer { animation: none !important; } }
      `}</style>
      {/* Ambient luxury lighting and subtle texture */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-56 right-[-8rem] h-[34rem] w-[34rem] rounded-full bg-[#C9A45C]/[0.09] blur-[130px] animate-[pulse_9s_ease-in-out_infinite]" />
        <div className="absolute top-[42%] left-[-15rem] h-[30rem] w-[30rem] rounded-full bg-[#C9A45C]/[0.055] blur-[140px] animate-[pulse_12s_ease-in-out_infinite]" />
        <div className="absolute bottom-[-12rem] right-[18%] h-[26rem] w-[26rem] rounded-full bg-[#9B7638]/[0.06] blur-[130px] animate-[pulse_10s_ease-in-out_infinite]" />
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: 'radial-gradient(rgba(214,181,109,.8) .7px, transparent .7px)', backgroundSize: '28px 28px' }} />
      </div>
      {/* Reading indicator */}
      <div className="fixed left-0 right-0 top-0 z-[100] h-[3px] bg-[rgba(255,255,255,.06)]">
        <div
          className="h-full bg-gradient-to-r from-[#9B7638] via-[#E2C47D] to-[#9B7638] transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Editorial masthead */}
      <header className="relative border-b border-[rgba(201,164,92,.22)] bg-[#10121A]/90 backdrop-blur-xl print:hidden ng-fade-up">
        <div className="mx-auto max-w-[1380px] w-[95%]">
          <div className="flex items-center justify-between border-b border-[rgba(201,164,92,.16)] py-5">
            <Link href="/" className="group inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#A7A29A] transition hover:text-[#D6B56D]">
              <ArrowLeft size={14} className="transition group-hover:-translate-x-1" />
              Back to website
            </Link>
            <span className="text-[9px] font-semibold uppercase tracking-[.38em] text-[#D6B56D]">
              NEOS7 GOLD
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#A7A29A] transition hover:text-[#D6B56D]"
            >
              <Printer size={14} /> <span className="hidden sm:inline">Print policy</span>
            </button>
          </div>

          <div className="grid gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-end lg:gap-20 lg:py-24">
            <div>
              <div className="mb-8 flex items-center gap-4">
                <span className="h-px w-12 bg-[#C9A45C]" />
                <span className="text-[9px] font-semibold uppercase tracking-[.42em] text-[#D6B56D]">
                  Legal information / {document.document_type || 'Policy'}
                </span>
              </div>
              <h1 className="max-w-4xl font-serif text-[clamp(3rem,7vw,6.8rem)] leading-[.98] tracking-[-.045em] text-[#FFFFFF]">
                {document.title}
              </h1>
              {document.seo_description && (
                <p className="mt-8 max-w-2xl border-l border-[#C9A45C] pl-5 text-sm leading-8 text-[#A7A29A] md:text-base">
                  {document.seo_description}
                </p>
              )}
            </div>

            <aside className="group relative overflow-hidden border border-[rgba(201,164,92,.22)] bg-gradient-to-br from-[#171820] to-[#0E1017] p-7 shadow-[0_25px_90px_rgba(0,0,0,.35)] transition-all duration-700 hover:-translate-y-2 hover:border-[#D6B56D]/60 md:p-8 ng-fade-up">
              <div className="absolute -right-3 -top-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#D6B56D]/50 bg-[#11131B] text-[#D6B56D] shadow-[0_0_35px_rgba(201,164,92,.18)] transition-transform duration-700 group-hover:rotate-12 group-hover:scale-110">
                <Cookie size={25} strokeWidth={1} />
              </div>
              <p className="text-[9px] font-semibold uppercase tracking-[.34em] text-[#D6B56D]">
                Document details
              </p>
              <div className="mt-7 space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-[rgba(201,164,92,.18)] pb-4">
                  <span className="text-xs text-[#89847C]">Effective date</span>
                  <span className="text-right text-xs font-medium text-[#E9E1D0]">{formattedDate}</span>
                </div>
                <div className="flex items-start justify-between gap-4 border-b border-[rgba(201,164,92,.18)] pb-4">
                  <span className="text-xs text-[#89847C]">Version</span>
                  <span className="text-xs font-medium text-[#E9E1D0]">{document.version || '1.0'}</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs text-[#89847C]">Status</span>
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#E9E1D0]">
                    <span className={`h-2 w-2 rounded-full ${document.status === 'Published' ? 'bg-emerald-600' : 'bg-amber-500'}`} />
                    {document.status}
                  </span>
                </div>
              </div>
              <div className="mt-8 flex items-center gap-2 border-t border-[rgba(201,164,92,.18)] pt-5 text-[9px] uppercase tracking-[.22em] text-[#89847C]">
                <ShieldCheck size={14} className="text-[#C9A45C]" />
                Official policy document
              </div>
            </aside>
          </div>
        </div>
        <div className="relative h-[2px] overflow-hidden bg-[#C9A45C]/20"><div className="ng-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E7CC8D] to-transparent" /></div>
      </header>

      {/* Main document */}
      <section className="relative mx-auto max-w-[1380px] w-[95%] py-14 md:py-20 lg:py-24 ng-fade-up">
        <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
          <aside className="lg:sticky lg:top-10 lg:self-start">
            <p className="text-[9px] font-semibold uppercase tracking-[.35em] text-[#D6B56D]">
              NEOS7 GOLD
            </p>
            <div className="mt-5 h-px w-12 bg-[#C9A45C]" />
            <p className="mt-5 font-serif text-2xl leading-snug text-[#E9E1D0]">
              A clear view of our policy.
            </p>
            <p className="mt-4 text-xs leading-6 text-[#89847C]">
              Please read this document carefully to understand how this policy applies when you use our website.
            </p>
            <div className="mt-8 hidden border-l border-[rgba(201,164,92,.25)] pl-4 lg:block">
              <div className="flex items-center gap-2 text-[9px] uppercase tracking-[.2em] text-[#89847C]">
                <CheckCircle2 size={13} className="text-[#C9A45C]" />
                Current document
              </div>
              <p className="mt-3 break-words text-xs leading-5 text-[#C1B9A9]">{document.slug}</p>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(201,164,92,.22)] pb-6">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[.34em] text-[#D6B56D]">
                  The policy
                </p>
                <h2 className="mt-3 font-serif text-3xl tracking-tight text-[#FFFFFF] md:text-4xl">
                  {document.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[.16em] text-[#918A7E]">
                <FileText size={15} className="text-[#C9A45C]" />
                Legal document
              </div>
            </div>

            <article className="group relative overflow-hidden border border-[rgba(201,164,92,.22)] bg-gradient-to-br from-[#151720] via-[#10121A] to-[#0C0E14] shadow-[0_30px_100px_rgba(0,0,0,.4)] transition-all duration-700 hover:border-[#D6B56D]/45 print:border-0 print:bg-white print:shadow-none">
              <div className="absolute left-0 top-0 h-full w-[3px] bg-gradient-to-b from-[#E7CC8D] via-[#C9A45C] to-transparent" />
              <div className="absolute left-0 top-0 h-px w-full overflow-hidden"><div className="h-full w-1/3 bg-gradient-to-r from-transparent via-[#E7CC8D] to-transparent ng-shimmer" /></div>
              <div className="px-6 py-9 sm:px-10 sm:py-12 md:px-14 md:py-16 lg:px-20">
                {safeContent ? (
                  <div
                    className="cookie-policy-content break-words text-[14px] leading-[2] text-[#A7A29A] md:text-[15px]
                      [&_h1]:mb-5 [&_h1]:mt-12 [&_h1]:font-serif [&_h1]:text-3xl [&_h1]:font-normal [&_h1]:tracking-tight [&_h1]:text-[#E2C47D]
                      [&_h2]:mb-5 [&_h2]:mt-12 [&_h2]:border-b [&_h2]:border-[rgba(201,164,92,.18)] [&_h2]:pb-4 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-normal [&_h2]:tracking-tight [&_h2]:text-[#D6B56D] [&_h2]:md:text-3xl
                      [&_h3]:mb-3 [&_h3]:mt-8 [&_h3]:font-semibold [&_h3]:text-[#E9E1D0]
                      [&_p]:mb-6 [&_ul]:mb-7 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-7 [&_ol]:list-decimal [&_ol]:pl-6
                      [&_li]:mb-3 [&_li]:pl-2 [&_li]:marker:text-[#C9A45C] [&_strong]:font-semibold [&_strong]:text-[#E9E1D0] [&_b]:text-[#E9E1D0]
                      [&_a]:text-[#D6B56D] [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-[#E9E1D0]
                      [&_blockquote]:my-9 [&_blockquote]:border-l-2 [&_blockquote]:border-[#C9A45C] [&_blockquote]:bg-[rgba(201,164,92,.08)] [&_blockquote]:px-6 [&_blockquote]:py-5 [&_blockquote]:text-[#D8CFBE]
                      [&_table]:my-9 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[rgba(201,164,92,.18)] [&_th]:bg-[rgba(201,164,92,.12)] [&_th]:p-3 [&_th]:text-left [&_th]:font-semibold [&_th]:text-[#E2C47D] [&_td]:border [&_td]:border-[rgba(201,164,92,.16)] [&_td]:p-3
                      [&_hr]:my-10 [&_hr]:border-[rgba(201,164,92,.18)] [&_img]:h-auto [&_img]:max-w-full"
                    dangerouslySetInnerHTML={{ __html: safeContent }}
                  />
                ) : (
                  <div className="py-16 text-center">
                    <FileText size={36} className="mx-auto mb-5 text-[#C9A45C]" />
                    <p className="text-sm text-[#89847C]">No content available for this document.</p>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(201,164,92,.18)] bg-[#0C0E14] px-6 py-5 sm:px-10 md:px-14 lg:px-20">
                <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.16em] text-[#89847C]">
                  <ShieldCheck size={14} className="text-[#C9A45C]" />
                  {document.title}
                </span>
                <span className="text-[9px] uppercase tracking-[.2em] text-[#89847C]">
                  Version {document.version || '1.0'}
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Minimal premium closing */}
      <footer className="border-t border-[rgba(201,164,92,.22)] bg-[#0C0E14]/95 print:hidden">
        <div className="mx-auto flex max-w-[1380px] w-[95%] flex-col items-center justify-between gap-7 py-10 md:flex-row">
          <div className="text-center md:text-left">
            <p className="font-serif text-2xl tracking-[.08em] text-[#E9E1D0]">NEOS7 GOLD</p>
            <p className="mt-2 text-[9px] uppercase tracking-[.3em] text-[#89847C]">Legal & policy information</p>
          </div>
          <Link
            href="/"
            className="group inline-flex items-center gap-3 border border-[#C9A45C] px-6 py-3 text-[9px] font-semibold uppercase tracking-[.2em] text-[#D6B56D] transition hover:bg-[#E2C47D] hover:text-[#08090D]"
          >
            Explore NEOS7 GOLD
            <ArrowUpRight size={14} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
          <p className="text-[9px] uppercase tracking-[.15em] text-[#89847C]">
            © {new Date().getFullYear()} NEOS7 GOLD
          </p>
        </div>
      </footer>

      {showTop && (
        <button
          type="button"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A45C]/50 bg-[#11131B]/90 text-[#D6B56D] shadow-[0_0_30px_rgba(201,164,92,.14)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-[#C9A45C] hover:text-[#08090D] print:hidden"
        >
          <ArrowUp size={18} />
        </button>
      )}
    </main>
  );
}
