import { products as fallbackProducts, type Product, slugify } from "./products";
import { siteAsset } from "../../site";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NEXT_PUBLIC_API_BASE_URL
    ? process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/api\/?$/, "")
    : "http://localhost:8000")
).replace(/\/+$/, "");

export const API_BASE_URL = `${API_BASE}/api`;
export const PRODUCTS_API_URL = `${API_BASE}/api/frontend/products`;
export const CATEGORIES_API_URL = `${API_BASE}/api/frontend/categories`;

export function getProductSlug(product: {
  slug?: string;
  apiSlug?: string;
  name?: string;
  title?: string;
  id?: string | number;
}): string {
  if (product.slug && String(product.slug).trim()) return String(product.slug).trim();
  if (product.apiSlug && String(product.apiSlug).trim()) return String(product.apiSlug).trim();
  const title = product.name || product.title;
  if (title && String(title).trim()) return slugify(title);
  return String(product.id || "");
}

type ApiCategory = {
  id?: number;
  name?: string;
  slug?: string;
};

type ApiProduct = {
  id?: number | string;
  title?: string;
  slug?: string;
  sku?: string | null;
  price?: string | number | null;
  compare_at_price?: string | number | null;
  condition?: string | null;
  in_stock?: boolean;
  stock_quantity?: number | null;
  image?: string | null;
  images?: string[] | null;
  category?: ApiCategory | null;
  description?: string | null;
  short_description?: string | null;
  tags?: string[] | null;
  sale_type?: string | null;
  product_type?: string | null;
};

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function normalizeCategory(input?: string | null): string {
  const value = String(input || "").toLowerCase();

  if (value.includes("ring") || value.includes("solitaire")) return "Rings";
  if (
    value.includes("necklace") ||
    value.includes("chain") ||
    value.includes("pendant") ||
    value.includes("choker")
  ) {
    return "Necklaces";
  }
  if (
    value.includes("bracelet") ||
    value.includes("bangle") ||
    value.includes("tennis")
  ) {
    return "Bracelets";
  }
  if (value.includes("earring") || value.includes("jhumka") || value.includes("stud")) {
    return "Earrings";
  }

  return input ? titleCase(input) : "Jewellery";
}

function normalizeImageUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("//")) {
    return url;
  }
  if (url.startsWith("/storage/") || url.startsWith("storage/")) {
    const clean = url.replace(/^\/+/, "");
    return `${API_BASE}/${clean}`;
  }
  return siteAsset(url);
}

function fallbackImageFor(product: ApiProduct): string {
  const text = `${product.title || ""} ${product.category?.name || ""} ${
    product.category?.slug || ""
  }`.toLowerCase();

  if (text.includes("ring") || text.includes("solitaire")) {
    return siteAsset("ring23.jpg");
  }
  if (
    text.includes("necklace") ||
    text.includes("chain") ||
    text.includes("pendant")
  ) {
    return siteAsset("necklace.jpg");
  }
  if (text.includes("earring") || text.includes("jhumka") || text.includes("stud")) {
    return siteAsset("earing.jpg");
  }
  if (text.includes("bracelet") || text.includes("bangle") || text.includes("tennis")) {
    return siteAsset("jewelary1.jpg");
  }

  return siteAsset("jew.png");
}

function imageList(product: ApiProduct): string[] {
  const images = Array.isArray(product.images)
    ? product.images.filter((img): img is string => Boolean(img)).map(normalizeImageUrl)
    : [];
  if (images.length) return images;
  if (product.image) return [normalizeImageUrl(product.image)];
  return [fallbackImageFor(product)];
}

function specificationsFor(product: ApiProduct): Product["specifications"] {
  const tags = Array.isArray(product.tags) ? product.tags.filter(Boolean) : [];
  const text = [
    product.title,
    product.description,
    product.short_description,
    ...tags,
  ]
    .filter(Boolean)
    .join(" ");

  const specifications: NonNullable<Product["specifications"]> = {};

  if (product.condition) {
    specifications.condition = titleCase(product.condition);
  }

  const weight =
    tags.find((tag) => /\b(grams?|gm)\b/i.test(tag)) ||
    text.match(/[\d.]+\s*(?:grams?|gm)\b/i)?.[0];
  if (weight) specifications.weight = weight;

  const carat = text.match(/(\d+(?:\.\d+)?)\s*ct\b/i);
  if (carat) specifications.carat = `${carat[1]} ct`;

  if (/diamond/i.test(text)) specifications.gemstone = "Diamond";
  else if (/pearl/i.test(text)) specifications.gemstone = "Pearl";
  else if (/ruby/i.test(text)) specifications.gemstone = "Ruby";
  else if (/emerald/i.test(text)) specifications.gemstone = "Emerald";
  else if (/sapphire/i.test(text)) specifications.gemstone = "Sapphire";

  const purity =
    tags.find((tag) => /fine gold|karat|\b\d{2}k\b|999\.9/i.test(tag)) ||
    text.match(/\b(?:18|22|24)k\b|999\.9|fine gold/gi)?.[0];
  if (purity) specifications.purity = purity.toUpperCase();

  if (/white gold/i.test(text)) specifications.color = "White Gold";
  else if (/rose gold/i.test(text)) specifications.color = "Rose Gold";
  else if (/yellow gold|\bgold\b/i.test(text)) specifications.color = "Yellow Gold";

  if (/certif|assay|zurich|igi/i.test(text)) {
    specifications.certification = "Certified";
  }

  // Chain/bracelet lengths are used to calibrate try-on independently per
  // product. Store the first explicit centimetre measurement in the text.
  const size =
    tags.find((tag) => /\d+(?:\.\d+)?\s*cm\b/i.test(tag)) ||
    text.match(/\b(\d+(?:\.\d+)?)\s*cm\b/i)?.[0];
  if (size) specifications.size = size;

  return Object.keys(specifications).length ? specifications : undefined;
}

export function mapApiProduct(product: ApiProduct): Product {
  const id = String(product.id ?? product.slug ?? "");
  const slug = product.slug || (product.title ? slugify(product.title) : id);
  const inStock =
    product.in_stock ??
    (typeof product.stock_quantity === "number"
      ? product.stock_quantity > 0
      : true);
  const apiImages = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];
  const apiImage = apiImages[0] || product.image || undefined;

  const rawSeller = (product as any).seller;
  const sellerName =
    rawSeller?.company_name ||
    rawSeller?.legal_name ||
    (typeof (product as any).seller === "string" && (product as any).seller.trim()
      ? (product as any).seller
      : "Neos7 Gold Joaillerie");
  const sellerSlug = rawSeller?.slug || (rawSeller?.id ? String(rawSeller.id) : undefined);
  const sellerId = rawSeller?.id || (product as any).seller_id || undefined;

  return {
    id,
    slug,
    name: product.title || "Neos7 Jewellery",
    sku: product.sku || `NG-${id.padStart(3, "0")}`,
    price: Number(product.price) || 0,
    category:
      titleCase(product.category?.name || product.category?.slug || "") ||
      "Jewellery",
    availability: inStock ? "In Stock" : "Out of Stock",
    rating: 0,
    reviews: 0,
    seller: sellerName,
    sellerId,
    sellerSlug,
    sellerInfo: rawSeller,
    images: imageList(product),
    description:
      product.description || product.short_description || undefined,
    specifications: specificationsFor(product),
    source: "api",
    saleType: product.sale_type || undefined,
    productType: product.product_type || undefined,
    apiSlug: product.slug || slug,
    apiImage,
    hasVariations: Boolean((product as any).has_variations),
    variants: (product as any).variants || [],
    isTryOn: Boolean((product as any).is_try_on),
    tryOnType: (product as any).try_on_type,
    tryOn2dPng: (product as any).try_on_2d_png,
    model3dGlb: (product as any).model_3d_glb,
    model3dUsdz: (product as any).model_3d_usdz,
    arScaleFactor: Number((product as any).ar_scale_factor) || 1.0,
    tryOnModels: (product as any).try_on_models || [],
    cLiveEnabled: Boolean((product as any).c_live_enabled),
    conditionGrade: (product as any).condition_grade,
    conditionNotes: (product as any).condition_notes,
    certPdfUrl: (product as any).cert_pdf_url,
    hallmarkMacroUrl: (product as any).hallmark_macro_url,
    assayOffice: (product as any).assay_office,
    provenanceHistory: (product as any).provenance_history || [],
  };
}

function unwrap(payload: unknown): ApiProduct[] {
  if (Array.isArray(payload)) return payload as ApiProduct[];
  if (payload && typeof payload === "object") {
    const data = (payload as { data?: unknown }).data;
    if (Array.isArray(data)) return data as ApiProduct[];
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return [data as ApiProduct];
    }
  }
  return [];
}

let cachedProducts: Product[] | null = null;
let inFlightProductsPromise: Promise<Product[]> | null = null;

export async function fetchApiProducts(): Promise<Product[]> {
  if (cachedProducts && cachedProducts.length > 0) {
    return cachedProducts;
  }
  if (inFlightProductsPromise) {
    return inFlightProductsPromise;
  }

  inFlightProductsPromise = (async () => {
    const endpoints = [
      `${API_BASE}/api/frontend/products`,
      'https://demo.worldofsoftware.in/neos7gold_api/public/api/frontend/products',
      'http://127.0.0.1:8000/api/frontend/products',
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
        });
        if (response.ok) {
          const payload = await response.json();
          const mapped = unwrap(payload).map(mapApiProduct).filter(Boolean);
          if (mapped.length > 0) {
            cachedProducts = mapped;
            return mapped;
          }
        }
      } catch {
        // try next endpoint
      }
    }

    const fallbacks = fallbackProducts.map((p) => ({
      ...p,
      slug: p.slug || slugify(p.name),
    }));
    cachedProducts = fallbacks;
    return fallbacks;
  })();

  try {
    const result = await inFlightProductsPromise;
    return result;
  } finally {
    inFlightProductsPromise = null;
  }
}

// export async function getProductById(id: string): Promise<Product | null> {
//   const key = String(id || "").trim();
//   if (!key) return null;

//   // 1. Check in-memory cache first if already populated
//   if (cachedProducts && cachedProducts.length > 0) {
//     const match = cachedProducts.find(
//       (item) =>
//         String(item.id) === key ||
//         item.slug === key ||
//         String(item.slug) === key ||
//         item.apiSlug === key ||
//         slugify(item.name) === key
//     );
//     if (match) return match;
//   }

//   // 2. Direct API lookups across available endpoints
//   const endpoints = [
//     `${API_BASE}/api/frontend/products/${encodeURIComponent(key)}`,
//     `https://demo.worldofsoftware.in/neos7gold_api/public/api/frontend/products/${encodeURIComponent(key)}`,
//     `http://127.0.0.1:8000/api/frontend/products/${encodeURIComponent(key)}`,
//   ];

//   for (const url of endpoints) {
//     try {
//       const response = await fetch(url, { cache: "no-store" });
//       if (response.ok) {
//         const payload = await response.json();
//         if (payload?.data && !Array.isArray(payload.data) && (payload.data.id || payload.data.title)) {
//           return mapApiProduct(payload.data);
//         }
//         const list = unwrap(payload);
//         const product = list.find(
//           (item) =>
//             String(item.id) === key ||
//             item.slug === key ||
//             String(item.slug) === key ||
//             (item.title && slugify(item.title) === key)
//         );
//         if (product) return mapApiProduct(product);
//       }
//     } catch {
//       // try next
//     }
//   }

//   // 3. Fallback to catalogue search
//   const catalogue = await fetchApiProducts();
//   const match = catalogue.find(
//     (item) =>
//       String(item.id) === key ||
//       item.slug === key ||
//       String(item.slug) === key ||
//       item.apiSlug === key ||
//       slugify(item.name) === key
//   );
//   if (match) return match;

//   const fallbackMatch = fallbackProducts.find(
//     (item) =>
//       String(item.id) === key ||
//       item.slug === key ||
//       String(item.slug) === key ||
//       item.apiSlug === key ||
//       slugify(item.name) === key
//   );
//   if (fallbackMatch) {
//     return {
//       ...fallbackMatch,
//       slug: fallbackMatch.slug || slugify(fallbackMatch.name),
//     };
//   }

//   return null;
// }



export async function getProductById(id: string): Promise<Product | null> {
  const key = String(id || "").trim();
  if (!key) return null;

  const endpoints = [
    `${API_BASE}/api/frontend/products/${encodeURIComponent(key)}`,
    `https://demo.worldofsoftware.in/neos7gold_api/public/api/frontend/products/${encodeURIComponent(key)}`,
    `http://127.0.0.1:8000/api/frontend/products/${encodeURIComponent(key)}`,
  ];

  for (const url of endpoints) {
    try {
      const response = await fetch(url, { cache: "no-store" });

      if (!response.ok) continue;

      const payload = await response.json();

      if (
        payload?.data &&
        !Array.isArray(payload.data) &&
        (payload.data.id || payload.data.title)
      ) {
        const mappedProduct = mapApiProduct(payload.data);

        return {
          ...mappedProduct,
          customerReviews: Array.isArray(payload.reviews)
            ? payload.reviews
            : [],
          // ratingDistribution: payload.review_summary ?? {
          //   average_rating: 0,
          //   total_reviews: 0,
          //   distribution: {},
          // },
          ratingDistribution: payload.review_summary?.distribution ?? {},
          rating: Number(payload.review_summary?.average_rating ?? 0),
          reviews: Number(payload.review_summary?.total_reviews ?? 0),
        } as Product;
      }

      const list = unwrap(payload);

      const matchedProduct = list.find(
        (item) =>
          String(item.id) === key ||
          item.slug === key ||
          String(item.slug) === key ||
          (item.title && slugify(item.title) === key)
      );

      if (matchedProduct) {
        return mapApiProduct(matchedProduct);
      }
    } catch {
      // Try next endpoint
    }
  }

  const catalogue = await fetchApiProducts();

  const match = catalogue.find(
    (item) =>
      String(item.id) === key ||
      item.slug === key ||
      String(item.slug) === key ||
      item.apiSlug === key ||
      slugify(item.name) === key
  );

  if (match) return match;

  const fallbackMatch = fallbackProducts.find(
    (item) =>
      String(item.id) === key ||
      item.slug === key ||
      String(item.slug) === key ||
      item.apiSlug === key ||
      slugify(item.name) === key
  );

  if (fallbackMatch) {
    return {
      ...fallbackMatch,
      slug: fallbackMatch.slug || slugify(fallbackMatch.name),
    };
  }

  return null;
}





export type StorefrontData = {
  seller: {
    id: number | string;
    company_name: string;
    legal_name?: string;
    tagline?: string;
    username?: string;
    slug?: string;
    logo?: string;
    banner?: string;
    gallery?: string[];
    description?: string;
    verification_status?: string;
    trust_score?: number;
    rating?: number;
    review_count?: number;
    location?: string;
    head_master?: string;
    contact_email?: string;
    contact_phone?: string;
    website?: string;
    shipping_policy?: any;
    return_policy?: any;
  };
  products: Product[];
  categories: string[];
  metrics: {
    total_pieces: number;
    positive_rating_percent: string;
    established_year: string;
    active_auctions?: number;
    completed_commissions?: string;
  };
};

export async function fetchStorefront(slugOrId: string): Promise<StorefrontData | null> {
  const key = String(slugOrId || "").trim();
  if (!key) return null;

  const endpoints = [
    `${API_BASE}/api/frontend/store/${encodeURIComponent(key)}`,
    `${API_BASE}/api/store/${encodeURIComponent(key)}`,
    `http://127.0.0.1:8000/api/frontend/store/${encodeURIComponent(key)}`,
  ];

  for (const url of endpoints) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.ok) {
        const payload = await response.json();
        if (payload?.success && payload?.data?.seller) {
          const rawProducts = Array.isArray(payload.data.products) ? payload.data.products : [];
          return {
            seller: payload.data.seller,
            products: rawProducts.map(mapApiProduct),
            categories: payload.data.categories || [],
            metrics: payload.data.metrics || {
              total_pieces: rawProducts.length,
              positive_rating_percent: "99.4%",
              established_year: "1767",
              completed_commissions: "12.5k+",
            },
          };
        }
      }
    } catch {
      // try next
    }
  }

  // Fallback if backend API is temporarily offline: construct fallback storefront
  const allProds = await fetchApiProducts();
  return {
    seller: {
      id: 1,
      company_name: "Pforzheim Fine Goldsmiths",
      legal_name: "Pforzheim Fine Goldsmiths Atelier GmbH",
      tagline: "Master Gold Artisans & Certified Diamond Setters since 1892",
      slug: key,
      description:
        "Tradition of precision hand-crafted gold and diamond masterpieces since 1767. Specializing in high-carat bullion, natural untreated gemstone solitaires, and bespoke royal commissions.",
      location: "Pforzheim, Germany",
      verification_status: "verified",
      trust_score: 98.3,
      rating: 4.96,
      review_count: 312,
      head_master: "Johannes Becker",
      contact_email: "atelier@neos7.luxury",
      contact_phone: "+49 7231 984020",
    },
    products: allProds.slice(0, 12),
    categories: ["Rings", "Necklaces", "Earrings", "Bracelets"],
    metrics: {
      total_pieces: allProds.length,
      positive_rating_percent: "99.4%",
      established_year: "1767",
      completed_commissions: "12.5k+",
    },
  };
}
