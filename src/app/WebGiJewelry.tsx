"use client";
import "./styles.scss";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { siteAsset } from "./site";

const markup = `
    <!-- Top-level Slider Loader confined to hero area -->
    <div class="loader">
        <svg
            width="48"
            height="48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <mask
                id="a"
                style="mask-type:alpha"
                maskUnits="userSpaceOnUse"
                x="9"
                y="3"
                width="32"
                height="42"
            >
                <path
                    d="M25 44a15 15 0 1 0 0-30 15 15 0 0 0 0 30Z"
                    stroke="#d4af37"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                />
                <path
                    d="m18 8 3-4h8l3 4-7 6-7-6Z"
                    fill="#d4af37"
                    stroke="#d4af37"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                />
            </mask>

            <g mask="url(#a)">
                <path d="M0 0h48v48H0V0Z" fill="#d4af37" />
            </g>
        </svg>

        <p class="loader-text">Loading Neos7 3D Experience...</p>
        <div class="progress"></div>
    </div>

    <!-- Side Navigation Indicators -->
    <div class="side-bar">
        <nav class="navigation">
            <ul>
                <li class="unique active" title="Atelier Collection" data-slide="0"></li>
                <li class="forever" title="Sovereign Purity" data-slide="1"></li>
                <li class="emotions" title="Certified Brilliance" data-slide="2"></li>
            </ul>
        </nav>
    </div>

    <!-- Interactive Slider Arrow Controls -->
    <button type="button" class="slider-arrow slider-arrow-prev" aria-label="Previous Slide">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
    </button>
    <button type="button" class="slider-arrow slider-arrow-next" aria-label="Next Slide">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
    </button>

    <!-- Bottom Slider Dots -->
    <div class="slider-dots">
        <button type="button" class="slider-dot active" data-slide="0" aria-label="Slide 1"></button>
        <button type="button" class="slider-dot" data-slide="1" aria-label="Slide 2"></button>
        <button type="button" class="slider-dot" data-slide="2" aria-label="Slide 3"></button>
    </div>

    <!-- Slide 1: Unique (Atelier Collection) -->
    <section class="section cam-view-1 active-slide">
        <div class="hero--container">
            <div class="hero--content">
                <span class="slide-subtitle">ATELIER COLLECTION</span>
                <h1 class="webtitle">
                    Neos7 Gold 
                </h1>

                <div class="hero--text">
                    <p>
                       Explore refined gold jewelry, thoughtfully shaped with elegant
                       lines and sophisticated details to create timeless pieces that endure beyond trends.
                    </p>
                    <div class="hero-actions">
                        <a href="#catalog" class="hero-cta-btn primary">Explore Collection</a>
                        <button type="button" class="hero-cta-btn secondary button-scroll">Discover Sovereigns &rarr;</button>
                    </div>
                </div>
            </div>
        </div>

        <div class="hero--scroller--container">
            <div class="hero--scroller">
                <p class="hero--scroller--text">
                    Scroll or click to explore
                </p>

                <svg
                    class="bounce"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <path
                        d="M8 12L12 16L16 12"
                        stroke="#d4af37"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                    <path
                        d="M12 8V16"
                        stroke="#d4af37"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                </svg>
            </div>
        </div>
    </section>

    <!-- Slide 2: Forever (Sovereign Purity) -->
    <section class="section cam-view-2">
        <div class="forever--container">
            <div class="forever--text-bg">
                Neos7
            </div>

            <div class="forever--content">
                <span class="slide-subtitle">HAUTE JOAILLERIE</span>
                <div class="forever--title">
                    <h2>Sovereign Purity</h2>
                    <h1>22K Bullion</h1>
                </div>

                <p>
                    Discover exquisite 22K 916 BIS hallmarked bullion jewelry, masterfully 
                    crafted with heritage filigree and refined details to create a timeless expression of luxury.
                </p>
                <div class="hero-actions">
                    <a href="#catalog" class="hero-cta-btn primary">View 22K Gold</a>
                    <button type="button" class="hero-cta-btn secondary button-scroll-solitaire">Atelier Solitaires &rarr;</button>
                </div>
            </div>
        </div>
    </section>

    <!-- Slide 3: Emotions (Certified Brilliance) -->
    <section class="section cam-view-3">
        <div class="emotions--container">
            <div class="emotions--text-bg">
                Solitaire
            </div>

            <div class="emotions--content">
                <span class="slide-subtitle">ATELIER SOLITAIRE ARCHIVE</span>
                <div class="emotions--text">
                    <h2>Certified Brilliance</h2>
                    <h1>Solitaire Archive</h1>

                    <p>
                        Hand-selected certified diamonds and fine gemstones set with architectural 
                        precision in luminous yellow and rose gold, radiating unmatched clarity.
                    </p>
                </div>

                <div class="hero-actions">
                    <button type="button" class="button btn-customize">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 20h9"/>
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                        </svg>
                        <span>Customize Ring</span>
                    </button>
                    <a href="#catalog" class="hero-cta-btn primary">Explore Solitaires</a>
                </div>
            </div>
        </div>
    </section>

    <!-- Material Customizer UI (Preserved from original WebGi) -->
    <div class="footer--container">
        <div class="footer--menu"></div>
        <div class="gem--menu"></div>
        <div class="materials--menu">
            <ul class="materials--list">
                <li class="default active">
                    <img alt="default color" width="60" src="${siteAsset("images/default.png")}">
                </li>
                <li class="silver-gold">
                    <img alt="silver-gold" width="60" src="${siteAsset("images/silver_gold.png")}">
                </li>
                <li class="silver-silver">
                    <img alt="Fancy color" width="60" src="${siteAsset("images/silver_silver.png")}">
                </li>
                <li class="gold-gold">
                    <img alt="Fancy color" width="60" src="${siteAsset("images/gold_gold.png")}">
                </li>
                <li class="rose-silver">
                    <img alt="Fancy color" width="60" src="${siteAsset("images/rose_silver.png")}">
                </li>
                <li class="gold-rose">
                    <img alt="Fancy color" width="60" src="${siteAsset("images/gold_rose.png")}">
                </li>
                <li class="rose-rose">
                    <img alt="Fancy color" width="60" src="${siteAsset("images/rose_rose.png")}">
                </li>
                <li class="close-materials">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#d4af37" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </li>
            </ul>
        </div>
    </div>

    <!-- Exit Customizer Container -->
    <div class="exit--container">
        <h3 class="customize--title">
            Customize your ring
        </h3>

        <p class="copyright">
            Neos7 Gold Atelier. All rights reserved.
        </p>

        <button tabindex="-1" type="button" class="button--secondary button--exit">
            Exit
        </button>
    </div>

    <!-- WebGi Canvas Container: strictly confined to the hero area -->
    <div id="webgi-canvas-container">
        <canvas id="webgi-canvas"></canvas>
    </div>
`;

export default function WebGiJewelry() {
  const rootRef = useRef<HTMLDivElement>(null);
  const segment = useSelectedLayoutSegment();
  const isHome = segment === null;
  const [booted, setBooted] = useState(false);

  const innerHtml = useMemo(() => ({ __html: markup }), []);

  useEffect(() => {
    if (!booted && isHome) setBooted(true);
  }, [booted, isHome]);

  useEffect(() => {
    if (!booted) return;

    const root = rootRef.current;

    const showFallback = () => {
      window.clearTimeout(fallbackTimer);
      root?.classList.add("webgi-fallback");
      document.body.style.overflowY = "auto";
    };

    const showLoadedScene = () => {
      window.clearTimeout(fallbackTimer);
      root?.classList.remove("webgi-fallback");
      root?.classList.add("webgi-loaded");
      document.body.style.overflowY = "auto";
    };

    const fallbackTimer = window.setTimeout(showFallback, 3000);
    window.addEventListener("webgi:loaded", showLoadedScene);
    window.addEventListener("webgi:failed", showFallback);

    document.body.style.overflowY = "auto";

    const startWebGi = () => {
      import("./webgi-client")
        .then((m) => m.initWebGi())
        .catch((error) => {
          console.error(error);
          showFallback();
        });
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      (window as any).requestIdleCallback(startWebGi, { timeout: 1200 });
    } else {
      setTimeout(startWebGi, 30);
    }

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener("webgi:loaded", showLoadedScene);
      window.removeEventListener("webgi:failed", showFallback);
    };
  }, [booted]);

  useEffect(() => {
    if (!booted) return;

    let cancelled = false;

    import("./webgi-client").then((m) => {
      if (cancelled) return;
      if (isHome) m.resumeWebGi();
      else m.pauseWebGi();
    });

    return () => {
      cancelled = true;
    };
  }, [booted, isHome]);

  return (
    <div
      ref={rootRef}
      className={isHome ? "webgi-root" : "webgi-root webgi-parked"}
      dangerouslySetInnerHTML={innerHtml}
    />
  );
}
