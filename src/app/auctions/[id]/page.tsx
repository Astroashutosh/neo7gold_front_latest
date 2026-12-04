import React from 'react';
import PublicAuctionDetailPage from './AuctionDetailClient';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NEXT_PUBLIC_API_BASE_URL
    ? process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/api\/?$/, '')
    : 'https://demo.worldofsoftware.in/neos7gold_api/public');

export async function generateStaticParams() {
  const set = new Set<string>();

  // Add standard numeric IDs
  for (let i = 1; i <= 60; i++) {
    set.add(String(i));
  }

  // Add known auction codes
  const knownCodes = [
    'AUC-1',
    'AUC-2',
    'AUC-3',
    'AUC-P1JXQ1',
    'AUC-P1KW13',
    'AUC-P1HYSE',
    'AUC-P1GYOG',
    'AUC-RAPFIHMH',
    'AUC-KRYPQURU',
    'AUC-R8YZ5ILD',
  ];
  knownCodes.forEach((c) => set.add(c));

  // Query live API to include all existing database auction lots
  try {
    const urls = [
      `${API_BASE}/api/auctions`,
      `${API_BASE}/api/frontend/auctions`,
      'https://demo.worldofsoftware.in/neos7gold_api/public/api/auctions',
      'http://127.0.0.1:8000/api/auctions',
    ];

    for (const url of urls) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          const items = Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json?.data?.data)
            ? json.data.data
            : [];

          items.forEach((item: any) => {
            if (item.id) set.add(String(item.id));
            if (item.lot_token) set.add(String(item.lot_token));
            if (item.auction_number) set.add(String(item.auction_number));
          });
          if (items.length > 0) break;
        }
      } catch {
        // try next endpoint
      }
    }
  } catch (e) {
    console.warn('[Auctions generateStaticParams] Error fetching auctions:', e);
  }

  return Array.from(set).map((id) => ({ id }));
}

export default async function AuctionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await params;
  return <PublicAuctionDetailPage />;
}
