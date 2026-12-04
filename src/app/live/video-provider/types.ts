/**
 * NEOS7 Gold Live Commerce — Video Adapter Abstraction Layer
 * Decoupled type definitions for swappable WebRTC engines (LiveKit / Agora).
 */

export type VideoRole = 'host' | 'customer_concierge' | 'customer_broadcast';

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'failed';

export interface StreamCredentials {
  wsUrl: string;
  token: string;
  roomName: string;
  identity?: string;
  role?: VideoRole;
}

export interface StreamHealthStats {
  resolution?: string;
  fps?: number;
  bitrateKbps?: number;
  packetLossPercent?: number;
  latencyMs?: number;
}

export interface LivePlayerProps {
  credentials?: StreamCredentials | null;
  /** Direct live WebRTC media stream from peer */
  remoteStream?: MediaStream | null;
  /** When credentials are not available, or in mock preview mode */
  fallbackVideoUrl?: string;
  poster?: string;
  productImage?: string;
  inspectionMode?: 'normal' | 'zoom' | 'rotate' | 'spotlight' | 'clasp';
  autoPlay?: boolean;
  muted?: boolean;
  showControls?: boolean;
  aspectRatio?: '16:9' | '9:16' | 'full';
  className?: string;
  onConnectionChange?: (status: ConnectionStatus) => void;
  onError?: (error: Error) => void;
  title?: string;
  hostName?: string;
  viewerCount?: number;
  isLive?: boolean;
}

export interface LiveBroadcasterProps {
  credentials?: StreamCredentials | null;
  className?: string;
  initialAudio?: boolean;
  initialVideo?: boolean;
  facingMode?: 'user' | 'environment';
  onConnectionChange?: (status: ConnectionStatus) => void;
  onError?: (error: Error) => void;
  onStatsUpdate?: (stats: StreamHealthStats) => void;
  onAudioLevelChange?: (level: number) => void;
}
