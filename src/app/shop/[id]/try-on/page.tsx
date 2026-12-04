import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { fetchApiProducts, getProductById } from "../../data/api";
import { slugify } from "../../data/products";
import TryOnClient from "./TryOnClient";

type TryOnPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateStaticParams() {
  const catalogue = await fetchApiProducts();
  const set = new Set<string>();
  catalogue.forEach((p) => {
    if (p.id) set.add(String(p.id));
    if (p.slug) set.add(String(p.slug));
    if (p.apiSlug) set.add(String(p.apiSlug));
    if (p.name) set.add(slugify(p.name));
  });
  set.add("cascade-royal-pear-drop-emerald-earrings");
  set.add("aura-ceylon-sapphire-diamond-pendant");
  set.add("21");
  set.add("23");
  for (let i = 1; i <= 60; i++) {
    set.add(String(i));
  }
  return Array.from(set).map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: TryOnPageProps): Promise<Metadata> {
  const { id } = await params;
  const slug = decodeURIComponent(id);
  const product = await getProductById(slug);

  if (!product) {
    return {
      title: "Virtual Try-On | Neos7",
    };
  }

  return {
    title: `Try On ${product.name} | Neos7 Virtual Atelier`,
    description: `Preview ${product.name} on the Neos7 studio model or with live camera tracking.`,
  };
}

export default async function TryOnPage({ params }: TryOnPageProps) {
  const { id } = await params;
  const slug = decodeURIComponent(id);
  const product = await getProductById(slug);

  if (!product) {
    notFound();
  }

  const catalogue = await fetchApiProducts();
  const products = catalogue.some((item) => item.id === product.id)
    ? catalogue
    : [product, ...catalogue];

  return <TryOnClient product={product} catalog={products} />;
}
