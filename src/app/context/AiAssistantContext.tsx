"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { API_BASE_URL } from "../shop/data/api";

export interface VerifiedProduct {
  id: number;
  title: string;
  slug?: string;
  sku?: string | null;
  price: number | string;
  image_url?: string | null;
  images?: string[];
  stock_quantity?: number;
  category?: { id?: number; name?: string; slug?: string } | null;
  seller?: { id?: number; name?: string; shop_name?: string } | null;
  jewelry_attribute?: {
    metal_type?: string | null;
    purity?: string | null;
    weight_grams?: number | string | null;
    stone_type?: string | null;
    carat?: number | string | null;
    certification?: string | null;
    hallmark?: string | null;
  } | null;
  jewelryAttribute?: VerifiedProduct["jewelry_attribute"];
}

export interface ComparisonMatrix {
  attributes: Array<{ key: string; label: string }>;
  items: Array<Record<string, any>>;
}

export interface AiChatMessageItem {
  id: string | number;
  role: "user" | "assistant";
  content: string;
  intent?: string | null;
  verified_products?: VerifiedProduct[];
  comparison_matrix?: ComparisonMatrix | null;
  created_at?: string;
}

interface SendOptions {
  contextProductId?: number | null;
  compareProductIds?: number[];
}

interface AiAssistantContextType {
  isOpen: boolean;
  isLoading: boolean;
  locale: "en" | "de";
  sessionToken: string | null;
  contextProductId: number | null;
  messages: AiChatMessageItem[];
  suggestedFollowups: string[];
  error: string | null;
  setLocale: (locale: "en" | "de") => void;
  openDrawer: (contextProductId?: number | null) => void;
  closeDrawer: () => void;
  setContextProductId: (id: number | null) => void;
  sendMessage: (prompt: string, opts?: SendOptions) => Promise<void>;
  openWithPrompt: (prompt: string, contextProductId?: number | null) => Promise<void>;
  openCompare: (productIds: number[], prompt?: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const STORAGE_KEY = "neos7_ai_session_token";

const AiAssistantContext = createContext<AiAssistantContextType | undefined>(
  undefined
);

export function AiAssistantProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [locale, setLocale] = useState<"en" | "de">("en");
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [contextProductId, setContextProductId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiChatMessageItem[]>([]);
  const [suggestedFollowups, setSuggestedFollowups] = useState<string[]>([
    "Find me a 585 gold ring under €1,000 with diamonds.",
    "Show me luxury necklaces.",
    "Find a wedding ring.",
  ]);
  const [error, setError] = useState<string | null>(null);

  // Restore persisted session history on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedToken = localStorage.getItem(STORAGE_KEY);
    if (!savedToken) return;

    setSessionToken(savedToken);
    fetch(`${API_BASE_URL}/ai/sessions/${encodeURIComponent(savedToken)}`, {
      headers: { Accept: "application/json" },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data?.messages)) {
          setMessages(json.data.messages);
          if (json.data.context_product_id) {
            setContextProductId(Number(json.data.context_product_id));
          }
        }
      })
      .catch(() => {
        // Ignore network errors on background restore
      });
  }, []);

  const openDrawer = useCallback((ctxProductId?: number | null) => {
    if (ctxProductId !== undefined) {
      setContextProductId(ctxProductId);
    }
    setIsOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsOpen(false);
  }, []);

  const sendMessage = useCallback(
    async (prompt: string, opts?: SendOptions) => {
      const trimmed = prompt.trim();
      if (!trimmed || isLoading) return;

      const effectiveContextId =
        opts?.contextProductId !== undefined
          ? opts.contextProductId
          : contextProductId;

      setError(null);
      setIsLoading(true);

      const tempUserMsg: AiChatMessageItem = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, tempUserMsg]);

      try {
        const res = await fetch(`${API_BASE_URL}/ai/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            prompt: trimmed,
            session_token: sessionToken || undefined,
            context_product_id: effectiveContextId || undefined,
            compare_product_ids: opts?.compareProductIds?.length
              ? opts.compareProductIds
              : undefined,
            locale,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json?.success) {
          throw new Error(
            json?.message || "Unable to reach the AI Shopping Concierge."
          );
        }

        const data = json.data;
        if (data.session_token) {
          setSessionToken(data.session_token);
          if (typeof window !== "undefined") {
            localStorage.setItem(STORAGE_KEY, data.session_token);
          }
        }

        const assistantMsg: AiChatMessageItem = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.ai_advice || data.message || "",
          intent: data.intent,
          verified_products: Array.isArray(data.verified_products)
            ? data.verified_products
            : [],
          comparison_matrix: data.comparison_matrix || null,
          created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMsg]);
        if (Array.isArray(data.suggested_followups) && data.suggested_followups.length > 0) {
          setSuggestedFollowups(data.suggested_followups);
        }
      } catch (err: any) {
        setError(err?.message || "Something went wrong. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [contextProductId, isLoading, locale, sessionToken]
  );

  const openWithPrompt = useCallback(
    async (prompt: string, ctxProductId?: number | null) => {
      if (ctxProductId !== undefined) {
        setContextProductId(ctxProductId);
      }
      setIsOpen(true);
      await sendMessage(prompt, { contextProductId: ctxProductId });
    },
    [sendMessage]
  );

  const openCompare = useCallback(
    async (productIds: number[], prompt = "Compare these products") => {
      setIsOpen(true);
      await sendMessage(prompt, { compareProductIds: productIds });
    },
    [sendMessage]
  );

  const clearHistory = useCallback(async () => {
    const tokenToClear = sessionToken;
    setMessages([]);
    setError(null);
    setSessionToken(null);
    setSuggestedFollowups([
      "Find me a 585 gold ring under €1,000 with diamonds.",
      "Show me luxury necklaces.",
      "Find a wedding ring.",
    ]);
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
    }
    if (tokenToClear) {
      fetch(`${API_BASE_URL}/ai/sessions/${encodeURIComponent(tokenToClear)}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      }).catch(() => {});
    }
  }, [sessionToken]);

  return (
    <AiAssistantContext.Provider
      value={{
        isOpen,
        isLoading,
        locale,
        sessionToken,
        contextProductId,
        messages,
        suggestedFollowups,
        error,
        setLocale,
        openDrawer,
        closeDrawer,
        setContextProductId,
        sendMessage,
        openWithPrompt,
        openCompare,
        clearHistory,
      }}
    >
      {children}
    </AiAssistantContext.Provider>
  );
}

export function useAiAssistant() {
  const ctx = useContext(AiAssistantContext);
  if (!ctx) {
    throw new Error("useAiAssistant must be used within AiAssistantProvider");
  }
  return ctx;
}
