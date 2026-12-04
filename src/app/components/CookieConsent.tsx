"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

export type CookiePreferences = {
    necessary: boolean;
    functional: boolean;
    analytics: boolean;
    marketing: boolean;
    updatedAt: string;
};

const STORAGE_KEY = "ns7_cookie_consent";

const DEFAULT_PREFS: CookiePreferences = {
    necessary: true,
    functional: false,
    analytics: false,
    marketing: false,
    updatedAt: "",
};

export default function CookieConsent() {
    const [isMounted, setIsMounted] = useState(false);
    const [showBanner, setShowBanner] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [prefs, setPrefs] = useState<CookiePreferences>(DEFAULT_PREFS);

    useEffect(() => {
        setIsMounted(true);
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) {
                setShowBanner(true);
            } else {
                const parsed: CookiePreferences = JSON.parse(saved);
                setPrefs(parsed);
            }
        } catch {
            setShowBanner(true);
        }

        // Allow footer "Cookie Settings" button to reopen modal anytime
        const handleOpenSettings = () => setShowModal(true);
        window.addEventListener("open-cookie-settings", handleOpenSettings);
        return () => window.removeEventListener("open-cookie-settings", handleOpenSettings);
    }, []);

    useEffect(() => {
        if (!showModal) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setShowModal(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [showModal]);

    const saveConsent = (newPrefs: Omit<CookiePreferences, "updatedAt">) => {
        const payload: CookiePreferences = {
            ...newPrefs,
            necessary: true, // Always locked to true
            updatedAt: new Date().toISOString(),
        };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch (err) {
            console.error("Failed to save cookie preferences:", err);
        }

        setPrefs(payload);
        setShowBanner(false);
        setShowModal(false);

        // Notify analytics/marketing loaders in your app
        window.dispatchEvent(
            new CustomEvent("ns7-cookie-consent-updated", { detail: payload })
        );
    };

    const handleAcceptAll = () => {
        saveConsent({
            necessary: true,
            functional: true,
            analytics: true,
            marketing: true,
        });
    };

    const handleDeclineOptional = () => {
        saveConsent({
            necessary: true,
            functional: false,
            analytics: false,
            marketing: false,
        });
    };

    const handleSaveCustom = () => {
        saveConsent(prefs);
    };

    if (!isMounted) return null;

    return (
        <>
            {/* Bottom Banner */}
            {showBanner && !showModal && (
                <div
                    role="region"
                    aria-label="Cookie consent"
                    className="fixed bottom-0 inset-x-0 z-[10000] border-t border-amber-500/30 bg-neutral-950/95 backdrop-blur-md text-neutral-100 shadow-2xl"
                >
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="text-sm text-neutral-300 leading-relaxed max-w-3xl">
                            <p className="font-medium text-amber-400 mb-0.5">
                                We value your privacy &amp; security
                            </p>
                            <p>
                                Neos7Gold uses essential cookies to secure your account, auctions, and escrow
                                transactions, as well as optional cookies to enhance your 3D showcase experience
                                and analyze site performance. Read our{" "}
                                <Link
                                    href="/cookie-policy"
                                    className="underline text-amber-400 hover:text-amber-300 transition-colors"
                                >
                                    Cookie Policy
                                </Link>
                                .
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setShowModal(true)}
                                className="px-4 py-2 text-xs sm:text-sm font-medium rounded-md border border-neutral-700 text-neutral-300 hover:border-amber-500/50 hover:text-white transition-colors cursor-pointer"
                            >
                                Customize
                            </button>
                            <button
                                type="button"
                                onClick={handleDeclineOptional}
                                className="px-4 py-2 text-xs sm:text-sm font-medium rounded-md border border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800 transition-colors cursor-pointer"
                            >
                                Decline Optional
                            </button>
                            <button
                                type="button"
                                onClick={handleAcceptAll}
                                className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-md bg-gradient-to-r from-amber-500 to-yellow-600 text-neutral-950 hover:from-amber-400 hover:to-yellow-500 transition-all shadow-md cursor-pointer"
                            >
                                Accept All
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Customize Preferences Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cookie-modal-title"
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                >
                    <div className="w-full max-w-lg rounded-xl border border-amber-500/30 bg-neutral-950 text-neutral-100 shadow-2xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
                            <h2 id="cookie-modal-title" className="text-lg font-semibold text-amber-400">
                                Cookie Preferences
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                className="text-neutral-400 hover:text-white text-sm cursor-pointer"
                                aria-label="Close modal"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto text-sm">
                            {/* Strictly Necessary */}
                            <div className="flex items-start justify-between gap-4 pb-3 border-b border-neutral-800/80">
                                <div>
                                    <p className="font-medium text-white">Strictly Necessary Cookies</p>
                                    <p className="text-xs text-neutral-400 mt-0.5">
                                        Required for login sessions, auction bidding, escrow security, payment
                                        processing, and fraud prevention. Cannot be disabled.
                                    </p>
                                </div>
                                <span className="text-xs font-medium text-amber-400 shrink-0 pt-0.5">
                                    Always Active
                                </span>
                            </div>

                            {/* Functional */}
                            <label className="flex items-start justify-between gap-4 pb-3 border-b border-neutral-800/80 cursor-pointer">
                                <div>
                                    <p className="font-medium text-white">Functional &amp; 3D Preferences</p>
                                    <p className="text-xs text-neutral-400 mt-0.5">
                                        Remembers currency selection, language, 3D jewelry viewer quality settings,
                                        and virtual try-on preferences.
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={prefs.functional}
                                    onChange={(e) => setPrefs({ ...prefs, functional: e.target.checked })}
                                    className="mt-1 h-4 w-4 accent-amber-500 rounded cursor-pointer"
                                />
                            </label>

                            {/* Analytics */}
                            <label className="flex items-start justify-between gap-4 pb-3 border-b border-neutral-800/80 cursor-pointer">
                                <div>
                                    <p className="font-medium text-white">Analytics &amp; Performance</p>
                                    <p className="text-xs text-neutral-400 mt-0.5">
                                        Helps us understand marketplace traffic, page load speed, and which bullion or
                                        jewelry collections users explore most.
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={prefs.analytics}
                                    onChange={(e) => setPrefs({ ...prefs, analytics: e.target.checked })}
                                    className="mt-1 h-4 w-4 accent-amber-500 rounded cursor-pointer"
                                />
                            </label>

                            {/* Marketing */}
                            <label className="flex items-start justify-between gap-4 cursor-pointer">
                                <div>
                                    <p className="font-medium text-white">Marketing &amp; Promotions</p>
                                    <p className="text-xs text-neutral-400 mt-0.5">
                                        Used to deliver relevant notifications on live gold auctions, exclusive drops,
                                        and measure campaign effectiveness.
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={prefs.marketing}
                                    onChange={(e) => setPrefs({ ...prefs, marketing: e.target.checked })}
                                    className="mt-1 h-4 w-4 accent-amber-500 rounded cursor-pointer"
                                />
                            </label>
                        </div>

                        <div className="px-6 py-4 bg-neutral-900/80 border-t border-neutral-800 flex flex-wrap justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={handleDeclineOptional}
                                className="px-4 py-2 text-xs font-medium rounded-md border border-neutral-700 text-neutral-300 hover:bg-neutral-800 cursor-pointer"
                            >
                                Decline Optional
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveCustom}
                                className="px-5 py-2 text-xs font-semibold rounded-md bg-amber-500 text-neutral-950 hover:bg-amber-400 cursor-pointer"
                            >
                                Save Preferences
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}