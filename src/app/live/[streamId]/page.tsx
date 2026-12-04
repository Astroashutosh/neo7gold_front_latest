import LiveStreamClient from './LiveStreamClient';

export function generateStaticParams() {
  const ids = [
    'stream-spring-solitaire-2026',
    'demo',
    'spring-showcase-2026',
    'empress-emerald-collection',
    'swiss-bullion-haute-horlogerie',
  ];
  for (let i = 1; i <= 30; i++) {
    ids.push(String(i));
  }
  return ids.map((streamId) => ({ streamId }));
}

export default function LiveStreamPage({
  params,
}: {
  params: Promise<{ streamId: string }>;
}) {
  return <LiveStreamClient params={params} />;
}
