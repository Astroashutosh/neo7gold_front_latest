
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchPublicFaqs, PublicFaq } from "@/lib/api";

export default function FaqPage() {
  const [faqData, setFaqData] = useState<PublicFaq[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const [activeCategory, setActiveCategory] = useState("All Questions");
  const [search, setSearch] = useState("");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // FETCH PUBLIC FAQS FROM API
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadFaqs = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchPublicFaqs();

        if (!response.success) {
          throw new Error("Unable to load FAQs.");
        }

        if (active) {
          setFaqData(response.data?.faqs || []);
          setCategories(response.data?.categories || []);
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || "Something went wrong while loading FAQs.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadFaqs();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // FILTER FAQS
  // ==========================================

  const filteredFaqs = useMemo(() => {
    return faqData.filter((faq) => {
      const matchesCategory =
        activeCategory === "All Questions" ||
        faq.category === activeCategory;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        faq.question.toLowerCase().includes(searchText) ||
        faq.answer.toLowerCase().includes(searchText) ||
        faq.category.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [faqData, activeCategory, search]);

  // ==========================================
  // RESET FILTERS
  // ==========================================

  const clearFilters = () => {
    setSearch("");
    setActiveCategory("All Questions");
    setOpenIndex(null);
  };

  return (
    <main className="min-h-screen bg-[#080806] px-5 py-20 text-[#f5edda] md:px-12">
      <div className="mx-auto max-w-5xl">

        {/* HEADER */}

        <header className="mb-16 text-center">
          <p className="text-xs tracking-[0.45em] text-[#c9a84c]">
            WE ARE HERE TO HELP
          </p>

          <h1 className="mt-6 font-serif text-5xl md:text-7xl">
            Frequently <span className="italic text-[#c9a84c]">Asked</span>
            <br />
            Questions
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-[#aaa18e]">
            Find answers to common questions about shopping, jewellery,
            payments and customer support at NEOS7 GOLD.
          </p>
        </header>

        {/* SEARCH */}

        <div className="mx-auto mb-10 max-w-2xl">
          <div className="flex items-center border border-[#c9a84c]/30 bg-[#11100c] px-5">
            <span className="mr-3 text-xl text-[#c9a84c]">⌕</span>

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setOpenIndex(null);
              }}
              placeholder="Search your question..."
              className="w-full bg-transparent py-5 text-sm text-[#f5edda] outline-none placeholder:text-[#756e5d]"
            />
          </div>
        </div>

        {/* CATEGORY FILTERS */}

        {!loading && !error && categories.length > 0 && (
          <div className="mb-12 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveCategory("All Questions");
                setOpenIndex(null);
              }}
              className={`border px-5 py-3 text-xs tracking-wider transition ${
                activeCategory === "All Questions"
                  ? "border-[#c9a84c] bg-[#c9a84c] text-black"
                  : "border-[#c9a84c]/25 text-[#b8ad94] hover:border-[#c9a84c] hover:text-[#e6ca7d]"
              }`}
            >
              All Questions
            </button>

            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setActiveCategory(category);
                  setOpenIndex(null);
                }}
                className={`border px-5 py-3 text-xs tracking-wider transition ${
                  activeCategory === category
                    ? "border-[#c9a84c] bg-[#c9a84c] text-black"
                    : "border-[#c9a84c]/25 text-[#b8ad94] hover:border-[#c9a84c] hover:text-[#e6ca7d]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {/* FAQ LIST */}

        <div className="space-y-3">

          {loading ? (
            <div className="border border-[#c9a84c]/20 bg-[#11100c] px-6 py-16 text-center">
              <p className="text-sm tracking-wider text-[#c9a84c]">
                LOADING QUESTIONS...
              </p>
            </div>
          ) : error ? (
            <div className="border border-red-500/20 bg-[#11100c] px-6 py-16 text-center">
              <p className="font-serif text-2xl text-red-400">
                Unable to load FAQs
              </p>

              <p className="mt-3 text-sm text-[#aaa18e]">
                {error}
              </p>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 text-xs tracking-widest text-[#d9b65a] underline"
              >
                TRY AGAIN
              </button>
            </div>
          ) : filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq, index) => {
              const isOpen = openIndex === index;

              return (
                <div
                  key={faq.id}
                  className={`border transition duration-300 ${
                    isOpen
                      ? "border-[#c9a84c]/60 bg-[#141109]"
                      : "border-[#c9a84c]/20 bg-[#0e0d09] hover:border-[#c9a84c]/45"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-5 px-6 py-6 text-left md:px-8"
                  >
                    <span>
                      <span className="mb-2 block text-[10px] tracking-[0.2em] text-[#c9a84c]">
                        {faq.category}
                      </span>

                      <span className="font-serif text-lg md:text-xl">
                        {faq.question}
                      </span>
                    </span>

                    <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#c9a84c]/40 text-xl text-[#c9a84c]">
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#c9a84c]/15 px-6 py-6 md:px-8">
                      <p className="max-w-3xl whitespace-pre-line text-sm leading-8 text-[#aaa18e]">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="border border-[#c9a84c]/20 bg-[#11100c] px-6 py-16 text-center">
              <p className="font-serif text-2xl text-[#d9b65a]">
                No questions found
              </p>

              <p className="mt-3 text-sm text-[#aaa18e]">
                Try another search term or select a different category.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 text-xs tracking-widest text-[#d9b65a] underline"
              >
                CLEAR FILTERS
              </button>
            </div>
          )}
        </div>

        {/* CONTACT SECTION */}

        <section className="mt-20 border border-[#c9a84c]/25 bg-[#11100c] px-6 py-12 text-center md:px-12">
          <p className="text-xs tracking-[0.35em] text-[#c9a84c]">
            STILL NEED ASSISTANCE?
          </p>

          <h2 className="mt-5 font-serif text-3xl md:text-4xl">
            We are always happy to help.
          </h2>

          <p className="mt-4 text-sm text-[#aaa18e]">
            Can't find the answer you're looking for?
          </p>

          <Link
            href="/contact"
            className="mt-8 inline-block border border-[#c9a84c] px-9 py-4 text-xs tracking-[0.2em] text-[#d9b65a] transition hover:bg-[#c9a84c] hover:text-black"
          >
            CONTACT US
          </Link>
        </section>
      </div>
    </main>
  );
}
