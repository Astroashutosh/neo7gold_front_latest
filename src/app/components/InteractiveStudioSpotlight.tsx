"use client";

import Link from "next/link";
import "./InteractiveStudioSpotlight.css";

export default function InteractiveStudioSpotlight() {
  return (
    <section className="interactive-spotlight-section" aria-label="Interactive Jewelry Technology">
      <div className="spotlight-grid">
        {/* Card 1: Virtual AR Try-On */}
        <Link href="/try-on/" className="spotlight-card">
          <img
            src="https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=900&auto=format&fit=crop&q=80"
            alt="Virtual Try-On AR"
            className="spotlight-bg"
          />
          <div className="spotlight-overlay" />
          <span className="spotlight-badge">📷 Augmented Reality Studio</span>
          <div className="spotlight-content">
            <h3 className="spotlight-heading">Try Pieces Live On Camera</h3>
            <p className="spotlight-desc">
              Experience photorealistic 3D face, neck, and wrist tracking from the comfort of your home before making an acquisition.
            </p>
            <span className="spotlight-btn">
              <span>Launch AR Try-On Studio</span>
              <span>→</span>
            </span>
          </div>
        </Link>

        {/* Card 2: C-Live Video Salon Consultation */}
        <Link href="/try-on/" className="spotlight-card">
          <img
            src="https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=900&auto=format&fit=crop&q=80"
            alt="Live Video Salon"
            className="spotlight-bg"
          />
          <div className="spotlight-overlay" />
          <span className="spotlight-badge">📹 Private Concierge</span>
          <div className="spotlight-content">
            <h3 className="spotlight-heading">1-to-1 Live Video Salon</h3>
            <p className="spotlight-desc">
              Connect directly with our master goldsmiths and certified gemologists for bespoke styling and live diamond inspections.
            </p>
            <span className="spotlight-btn">
              <span>Book Private Video Salon</span>
              <span>→</span>
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
