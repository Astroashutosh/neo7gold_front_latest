"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { API_BASE_URL } from "../shop/data/api";

export type CartProduct = {
  id: string;
  name: string;
  slug?: string;
  sku: string;
  price: number;
  vatRate?: number;
  image: string;
  quantity: number;
  goldWeight?: string;
  purity?: string;
  seller?: string;
  category?: string;
};

type CartContextType = {
  cartItems: CartProduct[];
  cartCount: number;
  cartTotal: number;
  isInCart: (idOrSlug: string) => boolean;
  addToCart: (product: CartProduct, quantity?: number) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartProduct[]>([]);
  const [loaded, setLoaded] = useState(false);
  const syncedIdsRef = useRef<Set<string>>(new Set());

  // LOAD CART FROM LOCALSTORAGE
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("neos7_cart");
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          setCartItems(parsed);
        }
      }
    } catch (error) {
      console.error("Error loading cart:", error);
    }
    setLoaded(true);
  }, []);

  // SYNC MISSING VAT RATES FROM BACKEND PRODUCT API
  useEffect(() => {
    if (!loaded || cartItems.length === 0) return;
    const toSync = cartItems.filter((item) => {
      const key = String(item.id);
      if (syncedIdsRef.current.has(key)) return false;
      return true;
    });
    if (toSync.length === 0) return;

    toSync.forEach((item) => syncedIdsRef.current.add(String(item.id)));

    Promise.all(
      toSync.map(async (item) => {
        try {
          const target = item.slug || item.id;
          const res = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(String(target))}`, {
            headers: { Accept: "application/json" },
          });
          if (!res.ok) return null;
          const json = await res.json();
          const prod = json?.data?.product || json?.data || json?.product || json;
          if (prod && prod.vat_rate !== undefined && prod.vat_rate !== null) {
            return { id: String(item.id), vatRate: Number(prod.vat_rate) || 0 };
          }
        } catch {}
        return null;
      })
    ).then((updates) => {
      const map = new Map<string, number>();
      for (const u of updates) {
        if (u) map.set(u.id, u.vatRate);
      }
      if (map.size > 0) {
        setCartItems((prev) =>
          prev.map((it) => (map.has(String(it.id)) ? { ...it, vatRate: map.get(String(it.id)) } : it))
        );
      }
    });
  }, [loaded, cartItems]);

  // PERSIST CART
  useEffect(() => {
    if (loaded && typeof window !== "undefined") {
      try {
        localStorage.setItem("neos7_cart", JSON.stringify(cartItems));
        window.dispatchEvent(
          new CustomEvent("neos:cart-synced", {
            detail: { count: cartItems.reduce((s, i) => s + (i.quantity || 1), 0) },
          })
        );
      } catch (err) {
        console.error("Error saving cart:", err);
      }
    }
  }, [cartItems, loaded]);

  const isInCart = (idOrSlug: string): boolean => {
    if (!idOrSlug) return false;
    const key = String(idOrSlug).toLowerCase().trim();
    return cartItems.some(
      (item) =>
        String(item.id).toLowerCase() === key ||
        (item.slug && item.slug.toLowerCase() === key)
    );
  };

  const addToCart = (product: CartProduct, quantity: number = 1) => {
    const qtyToAdd = Math.max(1, Number(quantity) || Number(product.quantity) || 1);

    setCartItems((previousItems) => {
      const existingIndex = previousItems.findIndex(
        (item) =>
          String(item.id) === String(product.id) ||
          (product.slug && item.slug && item.slug === product.slug)
      );

      if (existingIndex > -1) {
        const updated = [...previousItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + qtyToAdd,
          vatRate:
            product.vatRate !== undefined
              ? product.vatRate
              : updated[existingIndex].vatRate,
        };
        return updated;
      }

      return [
        ...previousItems,
        {
          ...product,
          quantity: qtyToAdd,
        },
      ];
    });
  };

  const removeFromCart = (id: string) => {
    setCartItems((previousItems) =>
      previousItems.filter(
        (item) =>
          String(item.id) !== String(id) &&
          (!item.slug || item.slug !== String(id))
      )
    );
  };

  const updateQuantity = (id: string, quantity: number) => {
    const num = Math.floor(quantity);
    if (num < 1) {
      removeFromCart(id);
      return;
    }

    setCartItems((previousItems) =>
      previousItems.map((item) =>
        String(item.id) === String(id) || (item.slug && item.slug === String(id))
          ? { ...item, quantity: num }
          : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("neos7_cart");
      } catch {}
    }
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + (item.quantity || 1),
    0
  );

  const cartTotal = cartItems.reduce(
    (total, item) => total + (Number(item.price) || 0) * (item.quantity || 1),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartTotal,
        isInCart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function calculateCartVatSummary(items: CartProduct[], discountAmount = 0) {
  let grossTotal = 0;
  let netTotal = 0;
  let vatAmount = 0;

  for (const item of items) {
    const qty = item.quantity || 1;
    const lineGross = (Number(item.price) || 0) * qty;
    const rate = Number(item.vatRate ?? 0);
    const lineNet = rate > 0 ? Math.round((lineGross / (1 + rate / 100)) * 100) / 100 : lineGross;
    const lineVat = Math.round((lineGross - lineNet) * 100) / 100;
    grossTotal += lineGross;
    netTotal += lineNet;
    vatAmount += lineVat;
  }

  return {
    grossTotal: Math.round(grossTotal * 100) / 100,
    netTotal: Math.round(netTotal * 100) / 100,
    vatAmount: Math.round(vatAmount * 100) / 100,
    finalTotal: Math.max(0, Math.round((grossTotal - discountAmount) * 100) / 100),
  };
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}
