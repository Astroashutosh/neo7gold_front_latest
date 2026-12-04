'use client';

import React, { useMemo } from 'react';
import DOMPurify from 'isomorphic-dompurify';
import {
  Sparkles,
  ShieldCheck,
  Gem,
  AlertCircle,
} from 'lucide-react';
import type { LegalDocumentSection } from '@/lib/api';

interface Props {
  sections?: LegalDocumentSection[] | null;
  legacyContent?: string | null;
}

const designs = ['default', 'premium-card', 'notice', 'numbered', 'minimal'] as const;

type SectionDesign = (typeof designs)[number];

const sanitizeConfig = {
  USE_PROFILES: { html: true },
  ADD_ATTR: ['class', 'target', 'rel', 'data-icon', 'aria-label'],
};

const richTextClass = `
  legal-content min-w-0 break-words text-[13px] leading-[1.85] text-[#C8C9CE]
  [&_h1]:mb-4 [&_h1]:mt-6 [&_h1]:font-serif [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:text-[#F4E8CE]
  [&_h2]:mb-3 [&_h2]:mt-5 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#F0DDAF]
  [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:font-serif [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-[#E8D09A]
  [&_p]:mb-3 [&_p:last-child]:mb-0
  [&_ul]:mb-4 [&_ul]:list-none [&_ul]:space-y-2 [&_ul]:pl-0
  [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5
  [&_li]:relative [&_li]:mb-1 [&_li]:pl-6
  [&_ul_li]:before:absolute [&_ul_li]:before:left-0 [&_ul_li]:before:top-[3px]
  [&_ul_li]:before:flex [&_ul_li]:before:h-4 [&_ul_li]:before:w-4
  [&_ul_li]:before:items-center [&_ul_li]:before:justify-center
  [&_ul_li]:before:rounded-full [&_ul_li]:before:bg-gradient-to-br
  [&_ul_li]:before:from-[#F5D27B] [&_ul_li]:before:to-[#A97725]
  [&_ul_li]:before:text-[9px] [&_ul_li]:before:font-black
  [&_ul_li]:before:text-[#17120A] [&_ul_li]:before:content-['✓']
  [&_strong]:font-semibold [&_strong]:text-[#F3E5C4]
  [&_b]:font-semibold [&_b]:text-[#F3E5C4]
  [&_a]:text-[#E3C477] [&_a]:underline [&_a]:decoration-[#A9843E]/70 [&_a]:underline-offset-4
  [&_blockquote]:my-5 [&_blockquote]:rounded-r-lg [&_blockquote]:border-l-2
  [&_blockquote]:border-[#D4AE5B] [&_blockquote]:bg-[#D4AE5B]/[0.06]
  [&_blockquote]:px-4 [&_blockquote]:py-3
  [&_table]:my-5 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left
  [&_th]:border [&_th]:border-[#B89551]/20 [&_th]:bg-[#D4AE5B]/[0.08]
  [&_th]:p-3 [&_th]:text-[11px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-[#E3C477]
  [&_td]:border [&_td]:border-white/[0.08] [&_td]:p-3 [&_td]:align-top
  [&_img]:max-w-full [&_img]:rounded-lg
`;

function getDesign(value: unknown): SectionDesign {
  return designs.includes(value as SectionDesign)
    ? (value as SectionDesign)
    : 'default';
}

function SectionNumber({ value }: { value: string }) {
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D8B86D]/35 bg-gradient-to-br from-[#D8B86D]/20 to-[#9A702B]/[0.06] font-serif text-sm font-semibold tracking-wide text-[#F0D38D] shadow-[inset_0_1px_0_rgba(255,231,174,.12),0_5px_18px_rgba(0,0,0,.25)]">
      {value}
    </span>
  );
}

function GoldDivider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-px bg-gradient-to-r from-[#D5B46B]/65 via-white/[0.10] to-transparent ${className}`}
    />
  );
}

export default function LegalSectionsRenderer({
  sections,
  legacyContent,
}: Props) {
  const activeSections = useMemo(
    () =>
      (sections || [])
        .filter((section) => section.enabled !== false)
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [sections]
  );

  const sanitize = (html: string) =>
    DOMPurify.sanitize(html, sanitizeConfig);

  if (activeSections.length === 0) {
    const safeLegacy = sanitize(legacyContent || '');
    return safeLegacy ? (
      <>
        <LegalSectionsStyles />
        <div
          className={`${richTextClass} legal-rich-content`}
          dangerouslySetInnerHTML={{ __html: safeLegacy }}
        />
      </>
    ) : null;
  }

  return (
    <>
      <LegalSectionsStyles />
      <div className="legal-sections-grid">
        {activeSections.map((section, index) => {
          const safeHtml = sanitize(section.content || '');
          const design = getDesign(section.design);
          const number = String(index + 1).padStart(2, '0');
          const title = section.title || `Section ${index + 1}`;

          const content = safeHtml ? (
            <div
              className={`${richTextClass} legal-rich-content`}
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-white/10 bg-white/[0.02] px-4 py-3 text-xs italic text-[#858B96]">
              <AlertCircle size={14} className="shrink-0 text-[#B99550]" />
              This section has no content yet.
            </div>
          );

          return (
            <section
              key={section.id || index}
              id={`legal-section-${section.id || index}`}
              className={`legal-section legal-design-${design}`}
            >
              {design === 'premium-card' && (
                <article className="legal-premium-card group">
                  <div className="legal-card-topline" />
                  <div className="legal-card-glow" />
                  <div className="legal-card-corner legal-card-corner-tr" />
                  <div className="legal-card-corner legal-card-corner-bl" />

                  <header className="relative z-[1] flex items-start gap-3">
                    <SectionNumber value={number} />
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="mb-1 text-[8px] font-semibold uppercase tracking-[0.25em] text-[#A98A4D]">
                        NEOS7 GOLD · LEGAL
                      </p>
                      <h2 className="font-serif text-[17px] font-semibold leading-snug text-[#F2DDAA] sm:text-lg">
                        {title}
                      </h2>
                    </div>
                    <Sparkles
                      size={17}
                      className="mt-1 shrink-0 text-[#C9A45C]/80 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110"
                    />
                  </header>

                  <GoldDivider className="relative z-[1] my-4" />

                  <div className="legal-premium-card-content relative z-[1]">
                    {content}
                  </div>

                  <footer className="relative z-[1] mt-4 flex shrink-0 items-center justify-between border-t border-white/[0.08] pt-3">
                    <span className="text-[8px] font-semibold uppercase tracking-[0.22em] text-[#A88A4D]">
                      Official Information
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[8px] uppercase tracking-[0.16em] text-[#858B96]">
                      <Gem size={11} className="text-[#D6B56D]" />
                      NEOS7 GOLD
                    </span>
                  </footer>
                </article>
              )}

              {design === 'default' && (
                <article className="legal-default-card group">
                  <div className="legal-card-topline" />
                  <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#C9A45C]/[0.055] blur-[75px] transition-all duration-700 group-hover:bg-[#C9A45C]/[0.09]" />

                  <header className="relative flex items-center gap-4">
                    <SectionNumber value={number} />
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-[8px] font-semibold uppercase tracking-[0.25em] text-[#A98A4D]">
                        Legal Information
                      </p>
                      <h2 className="font-serif text-xl font-semibold leading-tight text-[#F0DDAF] sm:text-2xl">
                        {title}
                      </h2>
                    </div>
                    <ShieldCheck
                      size={20}
                      strokeWidth={1.4}
                      className="hidden shrink-0 text-[#B99550] sm:block"
                    />
                  </header>

                  <GoldDivider className="relative my-6" />
                  <div className="relative">{content}</div>

                  <footer className="relative mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                    <span className="text-[8px] font-semibold uppercase tracking-[0.24em] text-[#A88A4D]">
                      NEOS7 GOLD
                    </span>
                    <span className="inline-flex items-center gap-2 text-[8px] uppercase tracking-[0.18em] text-[#737A87]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D6B56D] shadow-[0_0_8px_rgba(214,181,109,.7)]" />
                      Official Policy
                    </span>
                  </footer>
                </article>
              )}

              {design === 'notice' && (
                <article className="legal-notice-card">
                  <div className="legal-notice-rail" />
                  <header className="mb-5 flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D6B56D]/35 bg-[#D6B56D]/[0.09] text-[#E5C77F] shadow-[0_0_22px_rgba(214,181,109,.08)]">
                      <ShieldCheck size={20} strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-[8px] font-semibold uppercase tracking-[0.25em] text-[#A98A4D]">
                        Important Notice · {number}
                      </p>
                      <h2 className="font-serif text-xl font-semibold text-[#F0DDAF] sm:text-2xl">
                        {title}
                      </h2>
                    </div>
                    <Sparkles size={16} className="shrink-0 text-[#B99550]" />
                  </header>
                  <GoldDivider className="mb-5" />
                  {content}
                  <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#C9A45C]/20 bg-[#C9A45C]/[0.05] px-3 py-1.5 text-[8px] font-semibold uppercase tracking-[0.18em] text-[#C6A45E]">
                    <AlertCircle size={12} />
                    Please read carefully
                  </div>
                </article>
              )}

              {design === 'numbered' && (
                <article className="legal-numbered-card">
                  <div className="legal-numbered-index">{number}</div>
                  <div className="min-w-0 flex-1">
                    <p className="mb-2 text-[8px] font-semibold uppercase tracking-[0.25em] text-[#A98A4D]">
                      NEOS7 GOLD · CLAUSE
                    </p>
                    <h2 className="mb-5 font-serif text-2xl font-semibold text-[#F0DDAF] sm:text-3xl">
                      {title}
                    </h2>
                    {content}
                  </div>
                </article>
              )}

              {design === 'minimal' && (
                <article className="legal-minimal-card">
                  <header className="mb-5 flex items-center gap-4">
                    <span className="h-px w-9 shrink-0 bg-[#D6B56D]" />
                    <span className="font-serif text-sm text-[#C9A45C]">{number}</span>
                    <h2 className="font-serif text-xl font-semibold text-[#F0DDAF] sm:text-2xl">
                      {title}
                    </h2>
                    <span className="h-px flex-1 bg-gradient-to-r from-[#C9A45C]/35 to-transparent" />
                  </header>
                  {content}
                </article>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

export function LegalSectionsStyles() {
  return (
    <style jsx global>{`
      .legal-sections-grid {
        display: grid;
        width: 100%;
        grid-template-columns: minmax(0, 1fr);
        align-items: stretch;
        gap: 18px;
      }

      @media (min-width: 640px) {
        .legal-sections-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }
      }

      @media (min-width: 1280px) {
        .legal-sections-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
        }
      }

      .legal-section {
        position: relative;
        min-width: 0;
        scroll-margin-top: 6rem;
      }

      .legal-design-default,
      .legal-design-notice,
      .legal-design-numbered,
      .legal-design-minimal {
        grid-column: 1 / -1;
      }

      .legal-premium-card,
      .legal-default-card,
      .legal-notice-card {
        position: relative;
        isolation: isolate;
        min-width: 0;
        overflow: hidden;
        border: 1px solid rgba(191, 151, 76, .34);
        border-radius: 16px;
        background:
          radial-gradient(ellipse at 92% 110%, rgba(190, 139, 48, .075), transparent 43%),
          linear-gradient(135deg, #17191F 0%, #0D0F13 56%, #111318 100%);
        box-shadow:
          0 12px 34px rgba(0, 0, 0, .24),
          inset 0 1px 0 rgba(255, 231, 174, .045);
        transition: border-color .28s ease, box-shadow .28s ease, transform .28s ease;
      }

      .legal-premium-card:hover,
      .legal-default-card:hover,
      .legal-notice-card:hover {
        border-color: rgba(224, 187, 104, .72);
        box-shadow:
          0 18px 42px rgba(0, 0, 0, .34),
          0 0 24px rgba(201, 164, 92, .065),
          inset 0 1px 0 rgba(255, 231, 174, .07);
        transform: translateY(-2px);
      }

      .legal-card-topline {
        position: absolute;
        top: 0;
        left: 7%;
        right: 7%;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(238, 199, 112, .8), transparent);
      }

      .legal-card-glow {
        position: absolute;
        z-index: 0;
        right: -55px;
        bottom: -90px;
        width: 190px;
        height: 190px;
        border-radius: 999px;
        background: rgba(194, 139, 41, .10);
        filter: blur(65px);
        pointer-events: none;
      }

      .legal-card-corner {
        position: absolute;
        z-index: 0;
        width: 34px;
        height: 34px;
        border-color: rgba(214, 181, 109, .27);
        pointer-events: none;
      }

      .legal-card-corner-tr {
        top: 10px;
        right: 10px;
        border-top: 1px solid;
        border-right: 1px solid;
        border-top-right-radius: 7px;
      }

      .legal-card-corner-bl {
        bottom: 10px;
        left: 10px;
        border-bottom: 1px solid;
        border-left: 1px solid;
        border-bottom-left-radius: 7px;
      }

      /* Premium cards use equal dimensions so the grid stays aligned. */
      .legal-premium-card {
        display: flex;
        height: 330px;
        min-height: 330px;
        flex-direction: column;
        padding: 19px;
        border-color: rgba(201, 164, 92, .48);
        border-radius: 15px;
        background:
          radial-gradient(ellipse at 85% 0%, rgba(205, 158, 66, .13), transparent 45%),
          radial-gradient(ellipse at 0% 100%, rgba(205, 158, 66, .055), transparent 42%),
          linear-gradient(145deg, #1A1C22 0%, #101217 58%, #0C0E12 100%);
      }

      .legal-premium-card-content {
        min-height: 0;
        flex: 1;
        overflow: auto;
        padding: 0 5px 2px 0;
        scrollbar-width: thin;
        scrollbar-color: rgba(190, 151, 78, .55) transparent;
      }

      .legal-premium-card-content::-webkit-scrollbar {
        width: 4px;
      }

      .legal-premium-card-content::-webkit-scrollbar-thumb {
        border-radius: 10px;
        background: rgba(190, 151, 78, .55);
      }

      .legal-default-card {
        padding: 25px;
      }

      .legal-notice-card {
        padding: 24px 26px 22px 30px;
        border-color: rgba(214, 181, 109, .40);
        background:
          radial-gradient(ellipse at 100% 50%, rgba(201, 164, 92, .09), transparent 48%),
          linear-gradient(110deg, #17191F, #0D0F13 70%);
      }

      .legal-notice-rail {
        position: absolute;
        top: 18px;
        bottom: 18px;
        left: 0;
        width: 2px;
        background: linear-gradient(180deg, transparent, #D6B56D 18%, #D6B56D 82%, transparent);
        box-shadow: 0 0 14px rgba(214, 181, 109, .25);
      }

      .legal-numbered-card {
        display: flex;
        gap: 24px;
        padding: 25px 8px 30px;
        border-bottom: 1px solid rgba(201, 164, 92, .25);
        background: linear-gradient(90deg, rgba(201, 164, 92, .045), transparent 70%);
      }

      .legal-numbered-index {
        flex: 0 0 auto;
        color: rgba(214, 181, 109, .82);
        font-family: Georgia, 'Times New Roman', serif;
        font-size: clamp(38px, 5vw, 58px);
        line-height: 1;
      }

      .legal-minimal-card {
        padding: 22px 4px 28px;
        border-bottom: 1px solid rgba(201, 164, 92, .22);
      }

      .legal-rich-content > :first-child {
        margin-top: 0;
      }

      .legal-rich-content > :last-child {
        margin-bottom: 0;
      }

      .legal-rich-content .legal-feature-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        align-items: stretch;
        gap: 10px;
        margin: 12px 0 5px;
      }

      .legal-rich-content .legal-feature-card {
        position: relative;
        isolation: isolate;
        display: flex;
        min-width: 0;
        min-height: 116px;
        flex-direction: column;
        overflow: hidden;
        padding: 13px 12px 11px;
        border: 1px solid rgba(190, 151, 78, .66);
        border-radius: 11px;
        background:
          radial-gradient(ellipse at 78% 0%, rgba(224, 177, 77, .16), transparent 58%),
          linear-gradient(145deg, #252832, #111318 78%);
        box-shadow: inset 0 1px 0 rgba(255, 220, 140, .08), 0 5px 16px rgba(0, 0, 0, .22);
        transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease;
      }

      .legal-rich-content .legal-feature-card:hover {
        transform: translateY(-3px);
        border-color: rgba(245, 201, 103, .95);
        box-shadow: 0 9px 22px rgba(0, 0, 0, .30), 0 0 14px rgba(222, 157, 34, .10);
      }

      .legal-rich-content .legal-feature-card h3 {
        margin: 0 0 6px !important;
        padding: 0 !important;
        color: #F0DDAF !important;
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 12px !important;
        font-weight: 700;
        line-height: 1.3;
      }

      .legal-rich-content .legal-feature-card h3::before {
        display: flex;
        width: 25px;
        height: 25px;
        align-items: center;
        justify-content: flex-start;
        margin: 0 0 7px;
        color: #F4C65C;
        content: attr(data-icon);
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 700;
        line-height: 1;
        text-shadow: 0 0 10px rgba(245, 177, 38, .32);
      }

      .legal-rich-content .legal-feature-card p {
        margin: 0 !important;
        color: #C6C8CE !important;
        font-size: 10px;
        line-height: 1.5;
      }

      .legal-rich-content .legal-feature-card p + p {
        margin-top: 5px !important;
      }

      @media (max-width: 900px) {
        .legal-rich-content .legal-feature-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 640px) {
        .legal-sections-grid {
          gap: 13px;
        }

        .legal-premium-card {
          height: 310px;
          min-height: 310px;
          padding: 16px;
        }

        .legal-default-card,
        .legal-notice-card {
          padding: 19px 16px;
        }

        .legal-numbered-card {
          gap: 13px;
          padding: 20px 2px 24px;
        }

        .legal-rich-content .legal-feature-grid {
          gap: 8px;
        }

        .legal-rich-content .legal-feature-card {
          min-height: 108px;
          padding: 10px;
        }

        .legal-rich-content .legal-feature-card h3 {
          font-size: 11px !important;
        }

        .legal-rich-content .legal-feature-card p {
          font-size: 9px;
        }
      }

      @media (max-width: 360px) {
        .legal-rich-content .legal-feature-grid {
          grid-template-columns: 1fr;
        }
      }
    `}</style>
  );
}
