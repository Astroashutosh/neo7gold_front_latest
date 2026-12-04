"use client";

import dynamic from "next/dynamic";
import type { Product } from "../../data/products";
import { Loader2 } from "lucide-react";

const TryOnStudio = dynamic(() => import("./TryOnStudio"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "420px",
        gap: "14px",
        color: "#d4af37",
        background: "#08090b",
      }}
    >
      <Loader2 size={36} className="animate-spin" />
      <span
        style={{
          fontFamily: "Georgia, serif",
          fontSize: "14px",
          letterSpacing: "0.1em",
          color: "#e8cf8d",
        }}
      >
        Initializing Neos7 Virtual Atelier...
      </span>
    </div>
  ),
});

export default function TryOnClient({
  product,
  catalog,
  onClose,
  isModal,
}: {
  product: Product;
  catalog?: Product[];
  onClose?: () => void;
  isModal?: boolean;
}) {
  return (
    <TryOnStudio
      product={product}
      catalog={catalog}
      onClose={onClose}
      isModal={isModal}
    />
  );
}
