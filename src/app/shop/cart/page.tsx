"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Tag,
  ShieldCheck,
  Truck,
  Lock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  X,
  Heart,
  AlertCircle,
} from "lucide-react";
import { useCart, calculateCartVatSummary } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useSettings } from "@/context/SettingsContext";

type CouponRule = {
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder?: number;
  description: string;
};

const AVAILABLE_COUPONS: CouponRule[] = [
  {
    code: "NEOS7GOLD",
    type: "percent",
    value: 10,
    description: "10% Fine Atelier Privilege",
  },
  {
    code: "ROYAL15",
    type: "percent",
    value: 15,
    description: "15% Royal Collection Savings",
  },
  {
    code: "LUXURY500",
    type: "fixed",
    value: 500,
    minOrder: 2500,
    description: "$500 Luxury Allowance on orders above $2,500",
  },
  {
    code: "FIRSTBUY",
    type: "percent",
    value: 5,
    description: "5% Welcome Atelier Gift",
  },
];

export default function CartPage() {
  const router = useRouter();
  const { cartItems, cartCount, cartTotal, removeFromCart, updateQuantity, clearCart } =
    useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { formatPrice, settings } = useSettings();

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRule | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Restore coupon from localStorage on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("neos7_applied_coupon");
      if (saved) {
        const parsed: CouponRule = JSON.parse(saved);
        if (parsed && parsed.code) {
          setAppliedCoupon(parsed);
          setCouponSuccess(`Coupon ${parsed.code} is active (${parsed.description})`);
        }
      }
    } catch {}
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Calculate discount
  let discountAmount = 0;
  if (appliedCoupon && cartTotal > 0) {
    if (appliedCoupon.minOrder && cartTotal < appliedCoupon.minOrder) {
      // Order amount dropped below threshold
      discountAmount = 0;
    } else if (appliedCoupon.type === "percent") {
      discountAmount = Math.round((cartTotal * appliedCoupon.value) / 100);
    } else {
      discountAmount = appliedCoupon.value;
    }
    // Cap discount to not exceed cart total
    discountAmount = Math.min(discountAmount, cartTotal);
  }

  // Per-product VAT is already included in product price (extracted for display)
  const { netTotal, vatAmount, finalTotal: grossAfterDiscount } = calculateCartVatSummary(
    cartItems,
    discountAmount
  );
  const shippingCost = 0; // Complimentary Insured Vault Dispatch
  const finalTotal = Math.max(0, grossAfterDiscount + shippingCost);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setCouponSuccess(null);

    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setCouponError("Please enter a promotion code.");
      return;
    }

    const match = AVAILABLE_COUPONS.find((c) => c.code === clean);
    if (!match) {
      setCouponError(`Coupon code "${clean}" is invalid or expired.`);
      return;
    }

    if (match.minOrder && cartTotal < match.minOrder) {
      setCouponError(
        `Code "${clean}" requires a minimum order of ${formatPrice(match.minOrder)}.`
      );
      return;
    }

    setAppliedCoupon(match);
    setCouponSuccess(`Code ${match.code} applied! ${match.description}`);
    setCouponInput("");

    try {
      localStorage.setItem("neos7_applied_coupon", JSON.stringify(match));
    } catch {}
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponSuccess(null);
    setCouponError(null);
    try {
      localStorage.removeItem("neos7_applied_coupon");
    } catch {}
  };

  const handleMoveToWishlist = (item: (typeof cartItems)[0]) => {
    toggleWishlist({
      id: item.id,
      name: item.name,
      slug: item.slug,
      sku: item.sku,
      price: item.price,
      image: item.image,
      goldWeight: item.goldWeight,
      purity: item.purity,
      seller: item.seller,
      category: item.category,
    });
    removeFromCart(item.id);
    showToast(`"${item.name}" moved to your Wishlist`);
  };

  const handleProceedToCheckout = () => {
    // Save current active coupon to pass to checkout
    if (appliedCoupon) {
      try {
        localStorage.setItem("neos7_applied_coupon", JSON.stringify(appliedCoupon));
      } catch {}
    }
    router.push("/shop/checkout/");
  };

  return (
    <main className="luxury-cart-page">
      {/* TOAST MESSAGE */}
      {toastMessage && (
        <div className="cart-toast-banner">
          <Sparkles size={15} className="toast-sparkle" />
          <span>{toastMessage}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToastMessage(null)}
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* BREADCRUMB */}
      <div className="cart-breadcrumb-wrap">
        <nav className="cart-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span className="sep">/</span>
          <Link href="/shop/">Shop</Link>
          <span className="sep">/</span>
          <span className="current">Shopping Bag</span>
        </nav>
      </div>

      <div className="cart-container">
        {/* HEADER ROW */}
        <div className="cart-header-row">
          <div>
            <span className="cart-eyebrow">YOUR ATELIER SELECTION</span>
            <h1 className="cart-page-title">
              Shopping <em>Bag</em>
            </h1>
          </div>

          <div className="cart-header-badges">
            <span className="cart-items-count-pill">
              {cartCount} {cartCount === 1 ? "Item" : "Items"}
            </span>
            <div className="cart-security-pill">
              <Lock size={12} />
              <span>256-bit Vault Encryption</span>
            </div>
          </div>
        </div>

        {/* EMPTY STATE */}
        {cartItems.length === 0 ? (
          <div className="cart-empty-panel">
            <div className="cart-empty-emblem">◇</div>
            <h2 className="cart-empty-title">Your Shopping Bag is Empty</h2>
            <p className="cart-empty-desc">
              Discover masterfully crafted jewellery pieces and high-purity bullion
              selections created by European goldsmiths.
            </p>
            <Link href="/shop/" className="cart-empty-btn">
              <ShoppingBag size={16} />
              <span>Explore The Collection</span>
            </Link>
          </div>
        ) : (
          /* 2-COLUMN LUXURY CART LAYOUT */
          <div className="cart-layout-grid">
            {/* LEFT COLUMN: ITEMS LIST */}
            <div className="cart-items-column">
              <div className="cart-items-card">
                <div className="cart-card-header">
                  <span>ITEM DETAILS</span>
                  <div className="cart-card-header-right">
                    <span>QUANTITY</span>
                    <span>TOTAL</span>
                  </div>
                </div>

                <div className="cart-items-list">
                  {cartItems.map((item) => {
                    const lineTotal = (item.price || 0) * (item.quantity || 1);
                    const itemSlug = item.slug || (item.name ? item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : item.id);
                    const inWish = isInWishlist(itemSlug);

                    return (
                      <article key={item.id} className="cart-item-row">
                        {/* PRODUCT IMAGE */}
                        <Link
                          href={`/shop/${encodeURIComponent(itemSlug)}/`}
                          className="cart-item-img-link"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                          />
                        </Link>

                        {/* PRODUCT INFO */}
                        <div className="cart-item-details">
                          <div className="cart-item-meta-top">
                            <span className="cart-item-seller">
                              {item.seller?.toUpperCase() || "NEOS7 GOLD ATELIER"}
                            </span>
                            <span className="cart-item-sku">SKU: {item.sku}</span>
                          </div>

                          <h3 className="cart-item-title">
                            <Link href={`/shop/${encodeURIComponent(itemSlug)}/`}>
                              {item.name}
                            </Link>
                          </h3>

                          {/* SPECIFICATIONS CHIPS */}
                          <div className="cart-item-spec-chips">
                            {item.purity && (
                              <span className="cart-spec-chip">
                                Purity: <strong>{item.purity}</strong>
                              </span>
                            )}
                            {item.goldWeight && (
                              <span className="cart-spec-chip">
                                Weight: <strong>{item.goldWeight}</strong>
                              </span>
                            )}
                            {item.category && (
                              <span className="cart-spec-chip is-muted">
                                {item.category}
                              </span>
                            )}
                          </div>

                          <div className="cart-item-unit-price">
                            {formatPrice(item.price)} <small>/ unit</small>
                          </div>

                          {/* ROW ACTIONS */}
                          <div className="cart-item-actions-row">
                            <button
                              type="button"
                              className="cart-action-link"
                              onClick={() => handleMoveToWishlist(item)}
                              title="Save for later"
                            >
                              <Heart
                                size={13}
                                fill={inWish ? "#d4af37" : "none"}
                                className={inWish ? "heart-active" : ""}
                              />
                              <span>Move to Wishlist</span>
                            </button>

                            <span className="cart-action-sep">•</span>

                            <button
                              type="button"
                              className="cart-action-link is-danger"
                              onClick={() => removeFromCart(item.id)}
                              title="Remove item"
                            >
                              <Trash2 size={13} />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>

                        {/* QUANTITY CONTROLS */}
                        <div className="cart-item-qty-cell">
                          <div className="cart-qty-spinner">
                            <button
                              type="button"
                              className="qty-spin-btn"
                              onClick={() =>
                                updateQuantity(item.id, (item.quantity || 1) - 1)
                              }
                              aria-label="Decrease quantity"
                              disabled={item.quantity <= 1}
                            >
                              <Minus size={13} />
                            </button>
                            <span className="qty-spin-val">
                              {item.quantity || 1}
                            </span>
                            <button
                              type="button"
                              className="qty-spin-btn"
                              onClick={() =>
                                updateQuantity(item.id, (item.quantity || 1) + 1)
                              }
                              aria-label="Increase quantity"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>

                        {/* ITEM LINE TOTAL */}
                        <div className="cart-item-total-cell">
                          <strong>{formatPrice(lineTotal)}</strong>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* BOTTOM ACTIONS */}
                <div className="cart-card-footer">
                  <Link href="/shop/" className="cart-continue-link">
                    <ArrowLeft size={14} />
                    <span>Continue Shopping</span>
                  </Link>

                  <button
                    type="button"
                    className="cart-clear-btn"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Are you sure you want to empty your entire shopping bag?"
                        )
                      ) {
                        clearCart();
                        handleRemoveCoupon();
                      }
                    }}
                  >
                    Clear All Items
                  </button>
                </div>
              </div>

              {/* COURIER & ASSURANCE ACCORDION BANNER */}
              <div className="cart-assurance-banner">
                <div className="assurance-card">
                  <Truck size={22} className="assurance-icon" />
                  <div>
                    <strong>Insured Armored Vault Courier</strong>
                    <p>
                      Complimentary tamper-proof door-to-door delivery with live
                      satellite tracking and signature verification.
                    </p>
                  </div>
                </div>

                <div className="assurance-card">
                  <ShieldCheck size={22} className="assurance-icon" />
                  <div>
                    <strong>100% Certified Assay &amp; DPP Token</strong>
                    <p>
                      Each piece arrives with certified assay hallmarks and an
                      on-chain Digital Product Passport.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: ORDER SUMMARY & COUPON BOX */}
            <div className="cart-summary-column">
              <div className="cart-summary-sticky-card">
                <h2 className="summary-title">Order Summary</h2>

                {/* COUPON INPUT BOX */}
                <div className="cart-coupon-section">
                  <span className="coupon-label">
                    <Tag size={13} className="coupon-icon" />
                    PROMOTIONAL / PRIVILEGE CODE
                  </span>

                  {appliedCoupon ? (
                    <div className="applied-coupon-pill">
                      <div className="coupon-pill-left">
                        <CheckCircle2 size={16} className="coupon-check" />
                        <div>
                          <strong>{appliedCoupon.code}</strong>
                          <span>{appliedCoupon.description}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="coupon-remove-btn"
                        onClick={handleRemoveCoupon}
                        title="Remove coupon"
                        aria-label="Remove coupon"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="coupon-form">
                      <input
                        type="text"
                        placeholder="e.g. NEOS7GOLD, ROYAL15"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="coupon-input"
                      />
                      <button type="submit" className="coupon-apply-btn">
                        Apply
                      </button>
                    </form>
                  )}

                  {couponError && (
                    <div className="coupon-msg is-error">
                      <AlertCircle size={13} />
                      <span>{couponError}</span>
                    </div>
                  )}

                  {couponSuccess && !appliedCoupon && (
                    <div className="coupon-msg is-success">
                      <CheckCircle2 size={13} />
                      <span>{couponSuccess}</span>
                    </div>
                  )}

                  {/* QUICK SUGGESTIONS PILLS */}
                  {!appliedCoupon && (
                    <div className="coupon-suggestions">
                      <span className="suggestions-label">Try code:</span>
                      <button
                        type="button"
                        className="suggestion-tag"
                        onClick={() => setCouponInput("NEOS7GOLD")}
                      >
                        NEOS7GOLD (10% OFF)
                      </button>
                      <button
                        type="button"
                        className="suggestion-tag"
                        onClick={() => setCouponInput("ROYAL15")}
                      >
                        ROYAL15 (15% OFF)
                      </button>
                    </div>
                  )}
                </div>

                <div className="summary-gold-divider" />

                {/* PRICE BREAKDOWN */}
                <div className="summary-breakdown-rows">
                  <div className="summary-row">
                    <span>Subtotal (Excl. VAT)</span>
                    <strong>{formatPrice(netTotal)}</strong>
                  </div>

                  <div className="summary-row">
                    <span>Included VAT</span>
                    <strong className="vat-amount">
                      {formatPrice(vatAmount)}
                    </strong>
                  </div>

                  {discountAmount > 0 && (
                    <div className="summary-row is-discount">
                      <span>
                        Atelier Discount ({appliedCoupon?.code})
                      </span>
                      <strong className="discount-val">
                        -{formatPrice(discountAmount)}
                      </strong>
                    </div>
                  )}

                  <div className="summary-row">
                    <span>Armored Vault Transit</span>
                    <strong className="is-free">COMPLIMENTARY</strong>
                  </div>
                </div>

                <div className="summary-gold-divider" />

                {/* FINAL TOTAL */}
                <div className="summary-total-row">
                  <div>
                    <span className="total-label">Estimated Total</span>
                    <small className="total-subtext">
                      VAT included in product prices &amp; insured vault delivery
                    </small>
                  </div>
                  <strong className="total-amount">
                    {formatPrice(finalTotal)}
                  </strong>
                </div>

                {/* CHECKOUT ACTION */}
                <button
                  type="button"
                  className="cart-checkout-cta"
                  onClick={handleProceedToCheckout}
                >
                  <span>PROCEED TO SECURE CHECKOUT</span>
                  <ArrowRight size={17} />
                </button>

                <p className="checkout-guarantee-note">
                  <Lock size={12} />
                  Safe 256-bit SSL encrypted checkout. No card details stored.
                </p>

                {/* PAYMENT ACCEPTANCE ICONS */}
                <div className="payment-methods-strip">
                  <span>WE ACCEPT</span>
                  <div className="method-badges">
                    <span className="badge-tag">VISA</span>
                    <span className="badge-tag">MASTERCARD</span>
                    <span className="badge-tag">CRYPTO / NB7</span>
                    <span className="badge-tag">BANK WIRE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

