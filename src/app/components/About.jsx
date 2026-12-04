
"use client";

import Link from "next/link";
import DOMPurify from "isomorphic-dompurify";
import { siteAsset } from "../site";
import "./About.scss";

export default function About({ title = "About Us", content = "" }) {
  const safeContent = DOMPurify.sanitize(content || "");

  return (
    <section className="about-section">
      <div className="about-overlay" />

      <div className="about-content">

        {/* LEFT CONTENT */}
        <div className="about-text">

          <div className="about-eyebrow">
            <span className="eyebrow-line" />
            <span>THE NEOS7 SIGNATURE</span>
          </div>

          <h2>
            ABOUT
            <span>{title}</span>

            <div className="story-text">
              <span className="story-star star-1">✦</span>
              <span className="story-star star-2">✧</span>
              <span className="story-star star-3">✦</span>
            </div>
          </h2>

          <div className="about-divider" />

          {safeContent ? (
            <div
              className="about-description cms-content"
              dangerouslySetInnerHTML={{
                __html: safeContent,
              }}
            />
          ) : (
            <p className="about-description">
              Discover the story and identity of NEOS7 GOLD.
            </p>
          )}

          <div className="about-actions">
            <Link href="/shop" className="about-button">
              <span>Explore Collection</span>
              <span className="button-arrow">→</span>
            </Link>

            <div className="about-caption">
              <span className="caption-dot" />
              NEOS7 GOLD
            </div>
          </div>

        </div>

        {/* RIGHT IMAGE */}
        <div className="about-visual">

          <div className="visual-aura" />

          <div className="visual-frame">

            <div className="visual-corner corner-tl" />
            <div className="visual-corner corner-tr" />
            <div className="visual-corner corner-bl" />
            <div className="visual-corner corner-br" />

            <img
              src={siteAsset("photo1.avif")}
              alt="NEOS7 Gold jewellery"
              className="about-image"
            />

            <div className="image-shine" />

            <div className="visual-label">
              <span>NEOS7 GOLD</span>
              <small>TIMELESS CRAFTSMANSHIP</small>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
