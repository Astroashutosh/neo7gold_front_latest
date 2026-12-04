"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type WishlistProduct = {
  id: string;
  name: string;
  slug?: string;
  sku: string;
  price: number;
  image: string;
  goldWeight?: string;
  purity?: string;
  seller?: string;
  category?: string;
  availability?: string;
};

type WishlistContextType = {
  wishlistItems: WishlistProduct[];
  wishlistCount: number;
  isInWishlist: (idOrSlug: string) => boolean;
  addToWishlist: (product: WishlistProduct) => void;
  removeFromWishlist: (id: string) => void;
  toggleWishlist: (product: WishlistProduct) => void;
  clearWishlist: () => void;
};

const WishlistContext = createContext<WishlistContextType | undefined>(
  undefined
);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wishlistItems, setWishlistItems] = useState<WishlistProduct[]>([]);
  const [loaded, setLoaded] = useState(false);

  // LOAD WISHLIST
  useEffect(() => {
    try {
      const savedWishlist = localStorage.getItem("neos7_wishlist");
      if (savedWishlist) {
        const parsed = JSON.parse(savedWishlist);
        if (Array.isArray(parsed)) {
          setWishlistItems(parsed);
        }
      }
    } catch (error) {
      console.error("Error loading wishlist:", error);
    }
    setLoaded(true);
  }, []);

  // SAVE WISHLIST
  useEffect(() => {
    if (loaded && typeof window !== "undefined") {
      try {
        localStorage.setItem("neos7_wishlist", JSON.stringify(wishlistItems));
        window.dispatchEvent(
          new CustomEvent("neos:wishlist-synced", {
            detail: { count: wishlistItems.length },
          })
        );
      } catch (err) {
        console.error("Error saving wishlist:", err);
      }
    }
  }, [wishlistItems, loaded]);

  const isInWishlist = (idOrSlug: string): boolean => {
    if (!idOrSlug) return false;
    const key = String(idOrSlug).toLowerCase().trim();
    return wishlistItems.some(
      (item) =>
        String(item.id).toLowerCase() === key ||
        (item.slug && item.slug.toLowerCase() === key)
    );
  };

  const addToWishlist = (product: WishlistProduct) => {
    setWishlistItems((previousItems) => {
      const exists = previousItems.some(
        (item) =>
          String(item.id) === String(product.id) ||
          (product.slug && item.slug && item.slug === product.slug)
      );

      if (exists) {
        return previousItems;
      }

      return [...previousItems, product];
    });
  };

  const removeFromWishlist = (id: string) => {
    setWishlistItems((previousItems) =>
      previousItems.filter(
        (item) =>
          String(item.id) !== String(id) &&
          (!item.slug || item.slug !== String(id))
      )
    );
  };

  const toggleWishlist = (product: WishlistProduct) => {
    if (isInWishlist(product.slug || product.id)) {
      removeFromWishlist(product.slug || product.id);
    } else {
      addToWishlist(product);
    }
  };

  const clearWishlist = () => {
    setWishlistItems([]);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("neos7_wishlist");
      } catch {}
    }
  };

  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistCount,
        isInWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }
  return context;
}
