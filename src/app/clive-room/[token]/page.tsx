import CliveRoomClient from './CliveRoomClient';

export const dynamicParams = false;

export async function generateStaticParams() {
  const tokens = new Set<string>([
    'preview',
    'demo',
    'concierge-cascade-royal-pear-d-czkMF1QT',
    'concierge-cascade-royal-pear-d-o0gfH2SR',
    'concierge-aura-ceylon-sapphire-jRMUPGnw',
    'concierge-classic-gold-tennis-bracelet',
    'concierge-empress-emerald-ring',
    'concierge-solitaire-diamond-pendant',
    'concierge-swiss-gold-bar-100g',
  ]);

  try {
    const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
    const res = await fetch(`${apiBase}/api/live/consultations`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      const list = json?.data?.data || json?.data || [];
      if (Array.isArray(list)) {
        list.forEach((c: any) => {
          if (c.room_token) tokens.add(String(c.room_token));
          if (c.meeting_room_id) tokens.add(String(c.meeting_room_id));
        });
      }
    }
  } catch (e) {
    // Fallback gracefully if API is offline during build
  }

  for (let i = 1; i <= 50; i++) {
    tokens.add(`room-${i}`);
    tokens.add(`consultation-${i}`);
  }

  return Array.from(tokens).map((token) => ({ token }));
}

export default function CliveRoomPage() {
  return <CliveRoomClient />;
}
