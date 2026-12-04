"use client";

import { useEffect, useState } from "react";
import type { CookiePreferences } from "./CookieConsent";

export default function AnalyticsLoader() {
    const [allowAnalytics, setAllowAnalytics] = useState(false);

    useEffect(() => {
        const syncConsent = () => {
            try {
                const raw = localStorage.getItem("ns7_cookie_consent");
                if (!raw) return;
                const parsed: CookiePreferences = JSON.parse(raw);
                setAllowAnalytics(Boolean(parsed.analytics));
            } catch {
                setAllowAnalytics(false);
            }
        };

        syncConsent();
        window.addEventListener("ns7-cookie-consent-updated", syncConsent);
        return () => window.removeEventListener("ns7-cookie-consent-updated", syncConsent);
    }, []);

    if (!allowAnalytics) return null;

    // Render your GA4 / analytics script tags here once user opts in
    return null;
}