import type { Metadata } from "next";
import { fetchApiProducts } from "../shop/data/api";
import { isTryOnSupported } from "../shop/data/tryon";
import TryOnLandingClient from "./TryOnLandingClient";

export const metadata: Metadata = {
  title: "Virtual AR Try-On Studio | NEOS7 Fine Jewellery Atelier",
  description:
    "Experience real-time interactive jewellery fitting on your hand, neck, and wrist with precision AI tracking and luxury digital reflections.",
};

export default async function DedicatedTryOnPage() {
  const allProducts = await fetchApiProducts();
  const tryOnCatalog = allProducts.filter((p) => isTryOnSupported(p));
  const initialProduct = tryOnCatalog[0] || allProducts[0];

  return (
    <main className="min-h-screen bg-[#07090E] text-white">
      <TryOnLandingClient
        initialCatalog={tryOnCatalog.length > 0 ? tryOnCatalog : allProducts}
        initialProduct={initialProduct}
      />
    </main>
  );
}
