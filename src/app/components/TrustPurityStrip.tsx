"use client";

import { ShieldCheck, Scale, RefreshCw, Lock } from "lucide-react";
import "./TrustPurityStrip.css";

const TRUST_PILLARS = [
  {
    Icon: ShieldCheck,
    title: "Digital Product Passport",
    desc: "Every creation carries an immutable cryptographic passport verifying diamond grading & provenance.",
  },
  {
    Icon: Scale,
    title: "100% Certified Hallmarked",
    desc: "Every sovereign gold gram is strictly assay-verified and hallmarked for absolute purity.",
  },
  {
    Icon: RefreshCw,
    title: "Guaranteed Lifetime Buyback",
    desc: "Transparent spot valuation liquidity backed by our institutional bullion reserve engine.",
  },
  {
    Icon: Lock,
    title: "Insured Armored Delivery",
    desc: "100% vault-to-door transit protection in tamper-evident security parcels.",
  },
];

export default function TrustPurityStrip() {
  return (
    <section className="trust-purity-section" aria-label="Haute Joaillerie Trust Guarantee">
      <div className="trust-purity-container">
        {TRUST_PILLARS.map((pillar, idx) => {
          const IconComponent = pillar.Icon;
          return (
            <div key={idx} className="trust-feature-card">
              <div className="trust-icon-box">
                <IconComponent size={22} strokeWidth={1.8} />
              </div>
              <div className="trust-text-box">
                <h3 className="trust-title">{pillar.title}</h3>
                <p className="trust-desc">{pillar.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
