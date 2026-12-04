
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import DOMPurify from "isomorphic-dompurify";
import About from "../components/About";
import { fetchPublicAbout, PublicAboutData } from "@/lib/api";

interface AboutSection {
  id: string;
  title: string;
  content: string;
  design: string;
  enabled: boolean;
  order: number;
}

export default function AboutPage() {
  const [about, setAbout] = useState<PublicAboutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadAbout = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchPublicAbout();

        if (response?.status !== true && response?.success !== true) {
          throw new Error(
            response?.message || "Unable to load About Us content."
          );
        }

        if (active) {
          setAbout(response.data || null);
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load About Us content."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAbout();

    return () => {
      active = false;
    };
  }, []);

  const allSections = useMemo(() => {
    return [...((about?.sections || []) as AboutSection[])]
      .filter((section) => section.enabled === true)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [about?.sections]);

  // Default section goes into the Hero instead of a normal card.
  const heroSection = useMemo(() => {
    return allSections.find(
      (section) =>
        (section.design || "default").toLowerCase().trim() === "default"
    );
  }, [allSections]);

  // All non-default sections are displayed below the main content.
  const displaySections = useMemo(() => {
    return allSections.filter(
      (section) =>
        (section.design || "default").toLowerCase().trim() !== "default"
    );
  }, [allSections]);

  const sanitizeContent = (content: string) => {
    return DOMPurify.sanitize(content || "");
  };

  const getSectionDesign = (design?: string) => {
    const normalized = (design || "default")
      .toLowerCase()
      .trim()
      .replace(/[\s_]+/g, "-");

    switch (normalized) {
      case "premium-card":
        return {
          card: `
            group relative flex h-full flex-col overflow-hidden
            rounded-2xl border border-[#c9a84c]/25
            bg-gradient-to-br from-[#211c10] via-[#15130d] to-[#0b0b08]
            p-8 md:p-9
            shadow-[0_15px_45px_rgba(0,0,0,0.25)]
            transition-all duration-700
            hover:-translate-y-2 hover:border-[#c9a84c]/70
            hover:shadow-[0_20px_55px_rgba(201,168,76,0.12)]
          `,
          number: `
            inline-flex h-12 w-12 items-center justify-center
            rounded-full border border-[#c9a84c]/30
            bg-[#c9a84c]/5 font-serif text-xl text-[#d9b85e]
          `,
          title: "mt-8 font-serif text-2xl leading-snug text-[#f5edda] md:text-3xl",
          content: "mt-5 text-sm leading-8 text-[#aaa18e] md:text-base",
          decoration: "mt-8 h-px w-12 bg-[#c9a84c]/70 transition-all duration-500 group-hover:w-24",
          showNumber: true,
        };

      case "notice":
        return {
          card: `
            group relative col-span-full flex w-full flex-col
            overflow-hidden rounded-r-2xl rounded-l-sm
            border border-[#c9a84c]/15 border-l-[4px]
            border-l-[#c9a84c]
            bg-gradient-to-r from-[#211a0b] to-[#100f0b]
            p-8 md:p-10
            shadow-[0_12px_35px_rgba(0,0,0,0.25)]
            transition-all duration-500 hover:border-[#c9a84c]/50
          `,
          number: "hidden",
          title: "font-serif text-2xl leading-snug text-[#e7ca7b] md:text-3xl",
          content: "mt-5 whitespace-pre-line text-sm leading-8 text-[#c0b49a] md:text-base",
          decoration: "mt-8 h-px w-full bg-gradient-to-r from-[#c9a84c]/60 to-transparent",
          showNumber: false,
        };

      case "numbered":
        return {
          card: `
            group relative flex h-full flex-col overflow-hidden
            rounded-2xl border border-[#c9a84c]/20
            bg-[#100f0b] p-8 md:p-9
            transition-all duration-500
            hover:-translate-y-2 hover:border-[#c9a84c]/60
            hover:bg-[#17140d]
          `,
          number: `
            font-serif text-6xl font-light leading-none
            text-[#c9a84c]/70 transition-all duration-500
            group-hover:text-[#d9b85e]
          `,
          title: "mt-8 font-serif text-2xl leading-snug text-[#f5edda] md:text-3xl",
          content: "mt-5 whitespace-pre-line text-sm leading-8 text-[#aaa18e] md:text-base",
          decoration: "mt-8 h-px w-12 bg-[#c9a84c]/60 transition-all duration-500 group-hover:w-24",
          showNumber: true,
        };

      case "minimal":
        return {
          card: `
            group relative flex h-full flex-col
            border-b border-[#c9a84c]/25
            bg-transparent px-3 py-8
            transition-all duration-500 hover:border-[#c9a84c]/80
          `,
          number: "hidden",
          title: "font-serif text-2xl leading-snug text-[#e7ca7b] transition-colors duration-300 group-hover:text-[#f5edda] md:text-3xl",
          content: "mt-5 whitespace-pre-line text-sm leading-8 text-[#aaa18e] md:text-base",
          decoration: "mt-7 h-px w-10 bg-[#c9a84c]/50 transition-all duration-500 group-hover:w-20",
          showNumber: false,
        };

      default:
        return {
          card: "rounded-2xl border border-[#c9a84c]/20 bg-[#11100c] p-8",
          number: "hidden",
          title: "font-serif text-2xl text-[#f5edda]",
          content: "mt-4 text-sm leading-8 text-[#aaa18e]",
          decoration: "mt-6 h-px w-12 bg-[#c9a84c]/50",
          showNumber: false,
        };
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#080806] text-[#f5edda]">

      {/* DYNAMIC HERO SECTION */}
      {loading ? (
        <section className="min-h-[500px] animate-pulse bg-[#100e09]" />
      ) : error ? (
        <section className="bg-[#100e09] px-6 py-24 text-center">
          <p className="text-sm text-red-400">{error}</p>
        </section>
      ) : (
        <About
          title={heroSection?.title || about?.title || "About Us"}
          content={heroSection?.content || ""}
        />
      )}

      {/* MAIN ABOUT CONTENT */}
      <section className="relative overflow-hidden px-6 py-20 md:px-16 md:py-28 lg:px-24">

        <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-[#c9a84c]/[0.035] blur-[120px]" />

        <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#c9a84c]/[0.025] blur-[120px]" />

        <div className="relative mx-auto max-w-7xl">

          {/* PHILOSOPHY INTRO */}
          <div className="mb-16 max-w-4xl md:mb-20">

            <div className="mb-6 flex items-center gap-4">
              <span className="h-px w-10 bg-[#c9a84c]" />

              <p className="text-[11px] font-medium tracking-[0.45em] text-[#c9a84c]">
                OUR PHILOSOPHY
              </p>

              <span className="h-px w-10 bg-[#c9a84c]/40" />
            </div>

            <h1 className="font-serif text-4xl leading-[1.2] text-[#f5edda] md:text-5xl lg:text-6xl">
              {about?.title || "About Us"}
              <span className="mt-3 block h-px w-20 bg-[#c9a84c]/70" />
            </h1>

            <div className="mt-8 max-w-3xl">
              {loading ? (
                <div className="space-y-3">
                  <div className="h-3 w-full animate-pulse rounded bg-[#c9a84c]/10" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-[#c9a84c]/10" />
                  <div className="h-3 w-4/6 animate-pulse rounded bg-[#c9a84c]/10" />
                </div>
              ) : error ? (
                <p className="text-sm text-red-400">{error}</p>
              ) : about?.content ? (
                <div
                  className="cms-content text-sm leading-8 text-[#aaa18e] md:text-base"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeContent(about.content),
                  }}
                />
              ) : (
                <p className="text-sm leading-8 text-[#aaa18e]">
                  About Us content has not been added yet.
                </p>
              )}
            </div>
          </div>

          {/* CMS SECTIONS */}
          {!loading && !error && displaySections.length > 0 && (
            <div className="mt-16">

              <div className="mb-10 flex items-center gap-5">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#c9a84c]/40 to-transparent" />

                <p className="whitespace-nowrap text-[10px] tracking-[0.4em] text-[#c9a84c]">
                  WHAT DEFINES US
                </p>

                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#c9a84c]/40 to-transparent" />
              </div>

              <div className="grid items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
                {displaySections.map((item, index) => {
                  const design = getSectionDesign(item.design);

                  return (
                    <article
                      key={item.id || index}
                      className={design.card}
                    >
                      {item.design === "premium-card" && (
                        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#c9a84c]/[0.06] blur-[60px]" />
                      )}

                      {design.showNumber && (
                        <span className={design.number}>
                          {String(index + 1).padStart(2, "0")}.
                        </span>
                      )}

                      {item.title && (
                        <h2 className={design.title}>
                          {item.title}
                        </h2>
                      )}

                      {item.content && (
                        <div
                          className={`cms-content ${design.content}`}
                          dangerouslySetInnerHTML={{
                            __html: sanitizeContent(item.content),
                          }}
                        />
                      )}

                      <div className={design.decoration} />
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading &&
            !error &&
            about &&
            !about.content?.trim() &&
            !heroSection &&
            displaySections.length === 0 && (
              <div className="rounded-2xl border border-[#c9a84c]/20 bg-[#11100c] px-6 py-16 text-center">
                <p className="font-serif text-2xl text-[#f5edda]">
                  About Us
                </p>
                <p className="mt-4 text-sm text-[#aaa18e]">
                  About Us content is currently unavailable.
                </p>
              </div>
            )}
        </div>
      </section>

      {/* PREMIUM CTA */}
      <section className="relative overflow-hidden border-y border-[#c9a84c]/20 bg-gradient-to-b from-[#17140d] to-[#0c0b08] px-6 py-20 text-center md:py-28">

        <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c9a84c]/[0.05] blur-[100px]" />

        <div className="relative mx-auto max-w-4xl">

          <div className="mb-7 flex items-center justify-center gap-4">
            <span className="h-px w-12 bg-[#c9a84c]/60" />

            <p className="text-[10px] tracking-[0.5em] text-[#c9a84c]">
              DISCOVER NEOS7 GOLD
            </p>

            <span className="h-px w-12 bg-[#c9a84c]/60" />
          </div>

          <h2 className="font-serif text-4xl leading-tight text-[#f5edda] md:text-5xl lg:text-6xl">
            Find the beauty that
            <span className="mt-2 block italic text-[#c9a84c]">
              feels uniquely yours.
            </span>
          </h2>

          <p className="mx-auto mt-7 max-w-xl text-sm leading-8 text-[#aaa18e]">
            Explore our thoughtfully curated collection and discover
            jewellery that celebrates your style and individuality.
          </p>

          <Link
            href="/shop"
            className="group mt-10 inline-flex items-center gap-4 border border-[#c9a84c] bg-[#c9a84c]/[0.04] px-10 py-5 text-[11px] tracking-[0.25em] text-[#e7ca7b] transition-all duration-500 hover:bg-[#c9a84c] hover:text-[#080806]"
          >
            EXPLORE COLLECTION

            <span className="transition-transform duration-300 group-hover:translate-x-2">
              →
            </span>
          </Link>
        </div>
      </section>
    </main>
  );
}
