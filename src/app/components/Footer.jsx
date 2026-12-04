"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Phone,
  Mail,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import "./footer.scss";

export default function Footer() {
  const pathname = usePathname();
  if (
    pathname?.includes("/dashboard") ||
    pathname?.includes("/experience") ||
    pathname?.includes("/try-on")
  ) {
    return null;
  }

  return (
    <footer className="gold-footer">
      {/* Luxury animated stars */}
      <div className="footer-stars" aria-hidden="true">
        <span className="star star-1"></span>
        <span className="star star-2"></span>
        <span className="star star-3"></span>
        <span className="star star-4"></span>
        <span className="star star-5"></span>
        <span className="star star-6"></span>
        <span className="star star-7"></span>
        <span className="star star-8"></span>
        <span className="star star-9"></span>
        <span className="star star-10"></span>
      </div>

      <div className="footer-container">
        {/* Brand */}
        <div className="footer-brand">
          <Link href="/" className="footer-logo">
            <span>NEOS7</span> GOLD
          </Link>

          <div className="footer-tagline">CRAFTED TO PERFECTION</div>

          <p className="footer-description">
            Experience the brilliance that lasts forever. Discover exquisite
            diamonds crafted for life&apos;s most unforgettable moments.
          </p>

          <div className="social-links">
            <a href="#" aria-label="Facebook">
              <span className="social-icon">f</span>
            </a>

            <a href="#" aria-label="Instagram">
              <span className="social-icon instagram-icon">◎</span>
            </a>

            <a
              href="https://wa.me/911234567890"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
            >
              <FaWhatsapp className="whatsapp-icon" />
            </a>

            <a href="#" aria-label="YouTube">
              <span className="social-icon youtube-icon">▶</span>
            </a>
          </div>
        </div>

        {/* QUICK LINKS */}
        <div className="footer-column">
          <h3>QUICK LINKS</h3>

          <nav>
            <Link href="/">Home</Link>
            <Link href="/shop">Collection</Link>
            <Link href="/about">About Us</Link>
            <Link href="/contact">Contact Us</Link>
            <Link href="/become-a-seller">Become a Seller</Link>
            <Link href="#">Become a Affiliate</Link>
            <Link href="/b2b-supplier">Become a B2B Supplier</Link>
          </nav>
        </div>

        {/* LEGAL & POLICIES */}
        <div className="footer-column footer-legal-column">
          <h3>LEGAL &amp; POLICIES</h3>

          <nav>
            <Link href="/policy/cookie-policy">Cookie Policy</Link>
            <Link href="/policy/seller-agreement">Seller Agreement</Link>
            <Link href="/policy/buyer-agreement">Buyer Agreement</Link>
            <Link href="/policy/marketplace-rules">Marketplace Rules</Link>
            <Link href="/policy/return-refund">Returns &amp; Refunds</Link>
            <Link href="/policy/shipping">Shipping &amp; Delivery</Link>
            <Link href="/policy/aml-kyc-policy">AML &amp; KYC Policy</Link>
            <Link href="/policy/prohibited-products">Prohibited Products</Link>
            <Link href="/policy/data-retention">Data Retention Policy</Link>
          </nav>
        </div>

        {/* CUSTOMER SERVICE */}
        <div className="footer-column">
          <h3>CUSTOMER SERVICE</h3>

          <nav>
            <Link href="/shipping">Shipping &amp; Delivery</Link>
            <Link href="/returns">Returns &amp; Refunds</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/track-order">Track Your Order</Link>
            <Link href="/size-guide">Size Guide</Link>
          </nav>
        </div>

        {/* CONTACT US */}
        <div className="footer-column contact-column">
          <h3>CONTACT US</h3>

          <div className="contact-item">
            <span className="contact-icon">
              <Phone size={15} />
            </span>
            <span>+91 12345 67890</span>
          </div>

          <div className="contact-item">
            <span className="contact-icon">
              <Mail size={15} />
            </span>
            <span>info@goldshop.com</span>
          </div>

          <div className="contact-item">
            <span className="contact-icon">
              <MapPin size={15} />
            </span>
            <span>
              123 Diamond Street,
              <br />
              Mumbai, India - 400001
            </span>
          </div>
        </div>

        {/* NEWSLETTER */}
        <div className="footer-column newsletter">
          <h3>NEWSLETTER</h3>

          <p>
            Subscribe to get special offers, free giveaways, and
            once-in-a-lifetime deals.
          </p>

          <form className="newsletter-form">
            <input
              type="email"
              placeholder="Enter your email"
              aria-label="Email address"
            />

            <button type="submit" aria-label="Subscribe">
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
      </div>

      {/* Bottom */}
      <div className="footer-bottom">
        <p>© 2026 NEOS7 Gold. All Rights Reserved.</p>

        <div className="bottom-links">
          <Link href="/privacy">Privacy Policy</Link>
          <span>•</span>
          <Link href="/terms">Terms &amp; Conditions</Link>
          <span>•</span>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("open-cookie-settings"))}
            className="cookie-settings-btn cursor-pointer"
          >
            Cookie Settings
          </button>
        </div>
      </div>
    </footer>
  );
}