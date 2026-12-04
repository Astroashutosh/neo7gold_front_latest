import { notFound } from "next/navigation";
import type { Metadata } from "next";
import StorefrontClient from "./StorefrontClient";
import { fetchStorefront } from "../../shop/data/api";

export async function generateStaticParams() {
  const set = new Set<string>([
    "1",
    "2",
    "3",
    "4",
    "5",
    "pforzheim-fine-goldsmiths",
    "fine-gold",
    "neos7-gold-joaillerie",
    "atelier",
  ]);

  for (let i = 1; i <= 20; i++) {
    set.add(String(i));
  }

  return Array.from(set).map((id) => ({ id }));
}

type StorePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateMetadata({
  params,
}: StorePageProps): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const data = await fetchStorefront(decodedId);

  if (!data?.seller) {
    return {
      title: "Atelier Boutique Store | NEOS7 Fine Jewellery",
    };
  }

  return {
    title: `${data.seller.company_name} | Verified Goldsmith Atelier | NEOS7 Gold`,
    description:
      data.seller.description ||
      data.seller.tagline ||
      `Explore high-purity gold and certified diamonds handcrafted by ${data.seller.company_name}.`,
    openGraph: {
      title: `${data.seller.company_name} | NEOS7 Store`,
      description: data.seller.description,
      images: data.seller.banner ? [{ url: data.seller.banner }] : [],
    },
  };
}

export default async function StorePage({ params }: StorePageProps) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const data = await fetchStorefront(decodedId);

  if (!data || !data.seller) {
    notFound();
  }

  return <StorefrontClient data={data} />;
}
