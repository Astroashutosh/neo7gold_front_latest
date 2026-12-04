"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Camera, Sparkles } from "lucide-react";
import type { Product } from "../data/products";
import { isTryOnSupported } from "../data/tryon";
import TryOnClient from "./try-on/TryOnClient";

type ProductTryOnModalProps = {
  product: Product;
  catalog?: Product[];
  hideTrigger?: boolean;
};

export default function ProductTryOnModal({
  product,
  catalog,
  hideTrigger = true,
}: ProductTryOnModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const supported = isTryOnSupported(product);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search);
      if (q.get("tryon") === "1" || q.get("tryon") === "true") {
        setIsOpen(true);
      }
    }

    const handleOpen = () => setIsOpen(true);
    window.addEventListener("neos:open-tryon", handleOpen);
    return () => window.removeEventListener("neos:open-tryon", handleOpen);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setIsOpen(false);
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen]);

  if (!supported) {
    return null;
  }

  return (
    <>
      {/* Trigger Button only if explicitly requested */}
      {!hideTrigger && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-full p-3 sm:p-3.5 rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-[#120F08] to-amber-500/10 hover:border-amber-400 hover:bg-amber-500/20 text-amber-300 font-bold transition-all shadow-lg flex items-center justify-between gap-3 text-left group cursor-pointer"
          aria-label={`Launch Virtual AR Try-On Studio for ${product.name}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-black flex items-center justify-center shrink-0 shadow-md">
              <Camera size={20} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1">
                <Sparkles size={10} className="text-amber-400" />
                Virtual Fitting Room
              </span>
              <h3 className="text-xs sm:text-sm font-bold text-white tracking-wide truncate">
                Try On Now (Virtual AR Studio)
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
            <span>TRY NOW →</span>
          </div>
        </button>
      )}

      {/* IN-PAGE LUXURY MODAL */}
      {mounted && isOpen && createPortal(
        <div
          className="tryon-modal-backdrop"
          onClick={() => setIsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tryon-modal-title"
        >
          <div
            className="tryon-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tryon-modal-viewport">
              <TryOnClient
                product={product}
                catalog={catalog}
                onClose={() => setIsOpen(false)}
                isModal={true}
              />
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
