import React from "react";

export default function CookiePolicyPage() {
    return (
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-neutral-200">
            <h1 className="text-3xl sm:text-4xl font-bold text-amber-400 mb-2">
                Cookie Policy
            </h1>
            <p className="text-sm text-neutral-400 mb-8">
                Last Updated: November 2026
            </p>

            <div className="space-y-8 text-sm sm:text-base leading-relaxed text-neutral-300">
                <section>
                    <h2 className="text-xl font-semibold text-white mb-2">
                        1. What Are Cookies?
                    </h2>
                    <p>
                        Cookies and similar browser storage technologies (such as{" "}
                        <code className="text-amber-300">localStorage</code> and{" "}
                        <code className="text-amber-300">sessionStorage</code>) are small data files
                        stored on your device when you visit <strong>Neos7Gold Marketplace</strong>.
                        They help keep our gold bullion and fine jewelry platform secure, maintain
                        active auction and escrow sessions, remember your preferences, and improve site
                        performance.
                    </p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-white mb-3">
                        2. Categories of Cookies We Use
                    </h2>
                    <div className="space-y-4">
                        <div className="p-4 rounded-lg border border-neutral-800 bg-neutral-900/50">
                            <h3 className="font-semibold text-amber-400">
                                A. Strictly Necessary Cookies (Always Active)
                            </h3>
                            <p className="mt-1 text-sm">
                                Essential for core marketplace operations and cannot be disabled. They
                                enable user authentication, shopping cart and live auction bid state,
                                escrow order protection, CSRF security tokens, payment gateway fraud
                                checks, and saving your cookie consent preferences.
                            </p>
                        </div>

                        <div className="p-4 rounded-lg border border-neutral-800 bg-neutral-900/50">
                            <h3 className="font-semibold text-amber-400">
                                B. Functional &amp; Experience Cookies
                            </h3>
                            <p className="mt-1 text-sm">
                                Remember your preferred display currency, language, 3D jewelry viewer
                                rendering preferences, and virtual try-on session settings so you receive
                                a seamless browsing experience across visits.
                            </p>
                        </div>

                        <div className="p-4 rounded-lg border border-neutral-800 bg-neutral-900/50">
                            <h3 className="font-semibold text-amber-400">
                                C. Analytics &amp; Performance Cookies
                            </h3>
                            <p className="mt-1 text-sm">
                                Help us measure traffic, monitor page load speeds, and understand how
                                visitors interact with product listings, bullion pricing, and auction
                                pages. These cookies only load if you opt in.
                            </p>
                        </div>

                        <div className="p-4 rounded-lg border border-neutral-800 bg-neutral-900/50">
                            <h3 className="font-semibold text-amber-400">
                                D. Marketing &amp; Communication Cookies
                            </h3>
                            <p className="mt-1 text-sm">
                                Used only with your consent to deliver relevant updates about upcoming
                                gold auctions, limited jewelry releases, and to measure the effectiveness
                                of our promotional campaigns.
                            </p>
                        </div>
                    </div>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-white mb-2">
                        3. Third-Party Services
                    </h2>
                    <p>
                        Certain features on Neos7Gold rely on trusted third-party infrastructure—such
                        as payment processors, blockchain wallet connectors, interactive 3D rendering
                        engines, and live video consultation providers. Where applicable, these
                        providers may set technical or security identifiers subject to their own
                        privacy policies.
                    </p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-white mb-2">
                        4. Managing Your Cookie Preferences
                    </h2>
                    <p>
                        You can update or withdraw your consent at any time by clicking{" "}
                        <strong>Cookie Settings</strong> in the website footer. You may also block
                        or delete cookies directly through your browser settings, though disabling
                        strictly necessary cookies may prevent you from signing in, placing bids, or
                        completing escrow orders.
                    </p>
                </section>

                <section>
                    <h2 className="text-xl font-semibold text-white mb-2">5. Contact Us</h2>
                    <p>
                        If you have questions about how Neos7Gold uses cookies or handles personal
                        data, please contact our compliance team at{" "}
                        <span className="text-amber-400">support@neos7gold.com</span> (replace with
                        your official support email).
                    </p>
                </section>
            </div>
        </main>
    );
}