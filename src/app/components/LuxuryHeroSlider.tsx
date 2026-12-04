'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { API_BASE_URL } from '../shop/data/api';
import './LuxuryHeroSlider.css';

const ThreeBackground = dynamic(() => import('./slider/ThreeBackground'), {
  ssr: false,
});

export interface SliderItem {
  id: number;
  title: string;
  desktop_image: string;
  mobile_image?: string | null;
  eyebrow_text?: string | null;
  heading?: string | null;
  subtitle?: string | null;
  text_position: 'left' | 'center' | 'right';
  button_text?: string | null;
  button_link?: string | null;
  sort_order: number;
  is_active: boolean | number;
}

const DEFAULT_SLIDERS: SliderItem[] = [
  {
    id: 1,
    title: 'Adhyantara Cosmic Wonder',
    desktop_image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=2000&auto=format&fit=crop',
    mobile_image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=900&auto=format&fit=crop',
    eyebrow_text: 'NEOS7 GOLD',
    heading: 'Adhyantara',
    subtitle: 'A cosmic wonder',
    text_position: 'right',
    button_text: 'EXPLORE NOW',
    button_link: '/shop',
    sort_order: 1,
    is_active: true,
  },

];

export default function LuxuryHeroSlider({ initialSliders }: { initialSliders?: SliderItem[] } = {}) {
  const [sliders, setSliders] = useState<SliderItem[]>(
    initialSliders && initialSliders.length > 0 ? initialSliders : DEFAULT_SLIDERS
  );
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const sectionRef = useRef<HTMLElement>(null);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastMouseMoveRef = useRef<number>(0);
  const imageHoveredRef = useRef<boolean>(false);
  const imageMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);

  // Fetch active sliders from backend API
  useEffect(() => {
    let isMounted = true;

    async function loadHomepageSliders() {
      try {
        const res = await fetch(`${API_BASE_URL}/homepage/sliders`, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) return;

        const data = await res.json();
        if (isMounted && data.success && Array.isArray(data.data) && data.data.length > 0) {
          setSliders(data.data);
        }
      } catch (err) {
        // Fallback gracefully to default slides
      }
    }

    loadHomepageSliders();

    return () => {
      isMounted = false;
    };
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % sliders.length);
  }, [sliders.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + sliders.length) % sliders.length);
  }, [sliders.length]);

  const goToSlide = (idx: number) => {
    setCurrentIndex(idx);
  };

  // Autoplay timer (every 6.5s)
  useEffect(() => {
    if (isPaused || sliders.length <= 1) return;

    const interval = setInterval(() => {
      nextSlide();
    }, 6500);

    return () => clearInterval(interval);
  }, [isPaused, nextSlide, sliders.length]);

  // Touch Swipe Handling for Mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > 50) {
      nextSlide();
    } else if (distance < -50) {
      prevSlide();
    }
    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  // Ensure image URL handles relative storage paths from backend
  const resolveImageUrl = (url?: string | null) => {
    if (!url) return '';
    const trimmed = url.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
    const backendOrigin = (API_BASE_URL || 'http://localhost:8000/api').replace(/\/api\/?$/, '');
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${backendOrigin}${cleanPath}`;
  };

  // Continuous 360-degree default + mouse-over rotation for the active jewellery image
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      el.style.setProperty('--img-rot-y', '0deg');
      el.style.setProperty('--img-rot-x', '0deg');
      return;
    }

    let animId = 0;
    let lastTime = performance.now();
    let autoAngleY = 0;
    let hoverAngleOffset = 0;
    let tiltX = 0;

    const tick = (now: number) => {
      animId = requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const isHovered = imageHoveredRef.current;
      // Default continuous 360° rotation (18 deg/sec) + faster spin when hovering
      const baseSpeed = isHovered ? 55 : 18;
      autoAngleY += dt * baseSpeed;

      // Smoothly blend cursor-driven 360° angle & vertical tilt on hover
      const targetHoverOffset = isHovered ? imageMouseRef.current.x * 180 : 0;
      const targetTiltX = isHovered ? -imageMouseRef.current.y * 12 : 0;
      const alpha = Math.min(1, dt * 5);

      hoverAngleOffset += (targetHoverOffset - hoverAngleOffset) * alpha;
      tiltX += (targetTiltX - tiltX) * alpha;

      const finalY = autoAngleY + hoverAngleOffset;
      el.style.setProperty('--img-rot-y', `${finalY.toFixed(2)}deg`);
      el.style.setProperty('--img-rot-x', `${tiltX.toFixed(2)}deg`);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Mouse Move Parallax Handler for Three.js Background (does not rotate slider UI or jewellery)
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseRef.current = { x: nx, y: ny };
    lastMouseMoveRef.current = performance.now();
  };

  const handleMouseLeave = () => {
    setIsPaused(false);
    mouseRef.current = { x: 0, y: 0 };
  };

  const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    imageMouseRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
    };
  };

  return (
    <section
      ref={sectionRef}
      className="luxury-hero-slider-section"
      onMouseEnter={() => setIsPaused(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-label="Homepage Hero Carousel"
    >
      {/* Three.js Background Layer (Particles, 30 Floating 360° Icosahedrons, Raycaster) */}
      <ThreeBackground
        sectionRef={sectionRef}
        mouseRef={mouseRef}
        lastMouseMoveRef={lastMouseMoveRef}
      />

      {/* Background Slides */}
      <div className="luxury-slider-viewport">
        {sliders.map((slide, idx) => {
          const isActive = idx === currentIndex;
          const desktopSrc = resolveImageUrl(slide.desktop_image);
          const mobileSrc = resolveImageUrl(slide.mobile_image) || desktopSrc;
          const posClass = `align-${slide.text_position || 'right'}`;

          return (
            <div
              key={slide.id || idx}
              className={`luxury-slide ${isActive ? 'active' : ''} luxury-split-slide ${posClass}`}
              aria-hidden={!isActive}
            >
              {/* Part 1: Visual Showcase Half (Dedicated to the Marked Area on Left) */}
              <div className="luxury-split-image-half">
                <div
                  className="luxury-image-viewport"
                  onMouseEnter={() => {
                    imageHoveredRef.current = true;
                  }}
                  onMouseMove={handleImageMouseMove}
                  onMouseLeave={() => {
                    imageHoveredRef.current = false;
                    imageMouseRef.current = { x: 0, y: 0 };
                  }}
                >
                  <picture className="luxury-slide-picture">
                    {mobileSrc && <source media="(max-width: 768px)" srcSet={mobileSrc} />}
                    <img
                      src={desktopSrc}
                      alt={slide.heading || slide.title || 'Neos7 Gold Haute Joaillerie'}
                      className="luxury-slide-img"
                      loading={idx === 0 ? 'eager' : 'lazy'}
                    />
                  </picture>
                  {/* Subtle right-edge blend into dark content half */}
                  <div className="luxury-image-edge-blend" />
                </div>
              </div>

              {/* Part 2: Couture Typography Half (Right Side) */}
              <div className="luxury-split-content-half">
                <div className="luxury-screen2-cluster">
                  {/* Royal Crown Crest Emblem matching Screen 2 */}
                  <div className="luxury-crown-wrapper">
                    <svg
                      className="luxury-crown-svg"
                      width="88"
                      height="66"
                      viewBox="0 0 120 90"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-label="NEOS7 Royal Crown"
                    >
                      <defs>
                        <linearGradient id="n7CrownGold" x1="15%" y1="0%" x2="85%" y2="100%">
                          <stop offset="0%" stopColor="#FFF7D6" />
                          <stop offset="25%" stopColor="#E5BD56" />
                          <stop offset="55%" stopColor="#D4AF37" />
                          <stop offset="80%" stopColor="#A8791C" />
                          <stop offset="100%" stopColor="#6E4C0C" />
                        </linearGradient>
                        <filter id="n7CrownGlow" x="-20%" y="-20%" width="140%" height="140%">
                          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#D4AF37" floodOpacity="0.6" />
                        </filter>
                      </defs>

                      {/* Outer Crown Silhouette */}
                      <path
                        d="M14 40 L26 14 L46 48 L60 8 L74 48 L94 14 L106 40 L98 74 L22 74 Z"
                        stroke="url(#n7CrownGold)"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="rgba(20, 16, 10, 0.25)"
                        filter="url(#n7CrownGlow)"
                      />

                      {/* Stylized N Monogram */}
                      <path
                        d="M36 44 L36 64 M36 44 L48 64 M48 44 L48 64"
                        stroke="url(#n7CrownGold)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {/* Stylized 7 Monogram */}
                      <path
                        d="M58 44 L74 44 L63 64"
                        stroke="url(#n7CrownGold)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  {/* Brand Line */}
                  <div className="luxury-brand-title">
                    {slide.eyebrow_text || 'NEOS7 GOLD'}
                  </div>

                  {/* Collection Heading with Sparkle */}
                  {slide.heading && (
                    <h1 className="luxury-adhyantara-heading">
                      <span className="heading-sparkle">&#10022;</span>
                      <span className="heading-text">{slide.heading}</span>
                    </h1>
                  )}

                  {/* Poetic Subtitle */}
                  {slide.subtitle && (
                    <p className="luxury-cosmic-subtitle">
                      {slide.subtitle}
                    </p>
                  )}

                  {/* Capsule Glowing Button */}
                  {slide.button_text && (
                    <div className="luxury-cta-container">
                      <Link
                        href={slide.button_link || '/shop'}
                        className="luxury-capsule-btn"
                      >
                        <span className="btn-text">{slide.button_text}</span>
                        <span className="btn-ambient-glow" />
                      </Link>
                      <span className="btn-star-sparkle">&#10022;</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sleek Minimal Floating Arrow Controls */}
      {sliders.length > 1 && (
        <>
          <button
            type="button"
            className="luxury-slider-arrow prev"
            onClick={prevSlide}
            aria-label="Previous Slide"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <button
            type="button"
            className="luxury-slider-arrow next"
            onClick={nextSlide}
            aria-label="Next Slide"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </>
      )}

      {/* Minimal Bottom Pagination Progress Bar */}
      {sliders.length > 1 && (
        <div className="luxury-slider-pagination">
          {sliders.map((s, idx) => (
            <button
              key={s.id || idx}
              type="button"
              className={`luxury-pagination-pill ${idx === currentIndex ? 'active' : ''}`}
              onClick={() => goToSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
            >
              <span className="pill-fill" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
