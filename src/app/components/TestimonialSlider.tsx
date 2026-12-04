"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, ShieldCheck, Star } from "lucide-react";
import "./TestimonialSlider.css";

interface TestimonialItem {
  id: number;
  name: string;
  location: string;
  piece: string;
  quote: string;
  avatar: string;
  rating: number;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 1,
    name: "Elena Rostova",
    location: "Zurich, Switzerland",
    piece: "Solitaire Empress Diamond Ring",
    quote:
      "The craftsmanship and GIA documentation arrived in an armored velvet parcel. Seeing it via live video consultation made choosing the exact setting effortless.",
    avatar:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=240&auto=format&fit=crop&q=80",
    rating: 5,
  },
  {
    id: 2,
    name: "Marcus Vance",
    location: "London, United Kingdom",
    piece: "24K Swiss Sovereign Gold Bar",
    quote:
      "Transparent spot-linked pricing and an immutable Digital Product Passport. NEOS7 Gold sets the benchmark for institutional-grade bullion online.",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80",
    rating: 5,
  },
  {
    id: 3,
    name: "Ananya Deshmukh",
    location: "Munich, Germany",
    piece: "Helvetia Sovereign Riviera Necklace",
    quote:
      "From the AR try-on preview to the hallmarked 22K finish, every detail felt like a private Zurich atelier appointment. Truly heirloom quality.",
    avatar:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&auto=format&fit=crop&q=80",
    rating: 5,
  },
  {
    id: 4,
    name: "Julian Sterling",
    location: "Vienna, Austria",
    piece: "18K Royal Gold Tennis Bracelet",
    quote:
      "Ordered for our tenth anniversary—insured delivery arrived ahead of schedule with full assay certification and impeccable presentation.",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop&q=80",
    rating: 5,
  },
  {
    id: 5,
    name: "Clara Lindqvist",
    location: "Stockholm, Sweden",
    piece: "Aura Ceylon Sapphire Pendant",
    quote:
      "The AI concierge narrowed down 18K pieces under my budget in seconds, and the sapphire brilliance in person exceeded every expectation.",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80",
    rating: 5,
  },
];

export default function TestimonialSlider() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const scrollToSlide = (idx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const bounded = ((idx % TESTIMONIALS.length) + TESTIMONIALS.length) % TESTIMONIALS.length;
    setActiveIndex(bounded);
    const card = track.children[bounded] as HTMLElement | undefined;
    if (card) {
      track.scrollTo({
        left: card.offsetLeft - track.offsetLeft,
        behavior: "smooth",
      });
    }
  };

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % TESTIMONIALS.length;
        const track = trackRef.current;
        const card = track?.children[next] as HTMLElement | undefined;
        if (track && card) {
          track.scrollTo({
            left: card.offsetLeft - track.offsetLeft,
            behavior: "smooth",
          });
        }
        return next;
      });
    }, 5500);

    return () => clearInterval(timer);
  }, [isPaused]);

  return (
    <section
      className="testimonial-slider-section"
      aria-label="Collector Testimonials"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="testimonial-container">
        <div className="testimonial-header">
          <div className="testimonial-title-group">
            <span className="testimonial-eyebrow">
              <span>✦</span>
              <span>Verified Collectors</span>
            </span>
            <h2 className="testimonial-heading">Voices of Trust &amp; Craftsmanship</h2>
          </div>

          <div className="testimonial-controls">
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex - 1)}
              aria-label="Previous testimonial"
              className="testimonial-nav-btn"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex + 1)}
              aria-label="Next testimonial"
              className="testimonial-nav-btn"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div ref={trackRef} className="testimonial-track">
          {TESTIMONIALS.map((item) => (
            <article key={item.id} className="testimonial-card">
              <div className="testimonial-card-top">
                <div className="testimonial-stars" aria-label={`${item.rating} out of 5 stars`}>
                  {Array.from({ length: item.rating }).map((_, i) => (
                    <Star key={i} size={13} className="testimonial-star-icon" />
                  ))}
                </div>
                <Quote size={18} className="testimonial-quote-icon" />
              </div>

              <p className="testimonial-quote">&ldquo;{item.quote}&rdquo;</p>

              <div className="testimonial-footer">
                <img
                  src={item.avatar}
                  alt={item.name}
                  className="testimonial-avatar"
                  loading="lazy"
                />
                <div className="testimonial-author">
                  <div className="testimonial-author-row">
                    <h3 className="testimonial-name">{item.name}</h3>
                    <span className="testimonial-verified">
                      <ShieldCheck size={11} />
                      <span>Verified</span>
                    </span>
                  </div>
                  <p className="testimonial-meta">
                    {item.location} · <span className="testimonial-piece">{item.piece}</span>
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="testimonial-dots" role="tablist" aria-label="Testimonial slides">
          {TESTIMONIALS.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              aria-label={`View testimonial from ${t.name}`}
              onClick={() => scrollToSlide(idx)}
              className={`testimonial-dot ${activeIndex === idx ? "active" : ""}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
