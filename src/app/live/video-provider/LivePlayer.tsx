'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  PictureInPicture,
  RefreshCw,
  Sparkles,
  Wifi,
  WifiOff,
  AlertCircle,
  Play,
  RotateCw,
  ZoomIn,
  Sun,
  ShieldCheck,
  Eye,
} from 'lucide-react';
import { Room, RoomEvent, Track, RemoteTrackPublication, RemoteParticipant } from 'livekit-client';
import { LivePlayerProps, ConnectionStatus, StreamHealthStats } from './types';

// Default luxury showcase video for development & preview fallback
const DEFAULT_PREVIEW_VIDEO =
  'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-jeweler-inspecting-a-gem-with-tweezers-42171-large.mp4';

export default function LivePlayer({
  credentials,
  remoteStream,
  fallbackVideoUrl = DEFAULT_PREVIEW_VIDEO,
  poster,
  productImage,
  inspectionMode = 'normal',
  autoPlay = true,
  muted: initialMuted = true,
  showControls = true,
  aspectRatio = '16:9',
  className = '',
  onConnectionChange,
  onError,
  title,
  hostName,
  viewerCount,
  isLive = true,
}: LivePlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<Room | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [volume, setVolume] = useState(0.85);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPiPActive, setIsPiPActive] = useState(false);
  const [stats, setStats] = useState<StreamHealthStats>({ resolution: '1080p 60fps', latencyMs: 38 });
  const [usingFallback, setUsingFallback] = useState(false);
  const [hasSubscribedTracks, setHasSubscribedTracks] = useState(false);
  const [currentInspectionMode, setCurrentInspectionMode] = useState<'normal' | 'zoom' | 'rotate' | 'spotlight' | 'clasp'>(inspectionMode);

  useEffect(() => {
    if (inspectionMode) {
      setCurrentInspectionMode(inspectionMode);
    }
  }, [inspectionMode]);

  const displayImage = productImage || poster || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80';

  // Update parent when connection status changes
  const updateStatus = useCallback(
    (status: ConnectionStatus) => {
      setConnectionStatus(status);
      onConnectionChange?.(status);
    },
    [onConnectionChange]
  );

  // Directly attach live remote WebRTC stream if provided (peer-to-peer 2-way call)
  useEffect(() => {
    if (!remoteStream || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = remoteStream;
    video.play().catch(() => {});
    setHasSubscribedTracks(true);
    updateStatus('connected');

    const handleTrackAdded = () => {
      setHasSubscribedTracks(true);
      video.play().catch(() => {});
    };
    remoteStream.addEventListener('addtrack', handleTrackAdded);
    return () => {
      remoteStream.removeEventListener('addtrack', handleTrackAdded);
    };
  }, [remoteStream, updateStatus]);

  // Connect to LiveKit Room
  useEffect(() => {
    // If no credentials provided, use fallback luxury preview
    if (!credentials?.wsUrl || !credentials?.token) {
      setUsingFallback(true);
      updateStatus('connected');
      return;
    }

    let isSubscribed = true;
    updateStatus('connecting');
    setUsingFallback(false);

    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });
    roomRef.current = room;

    const handleTrackSubscribed = (
      track: Track,
      publication: RemoteTrackPublication,
      participant: RemoteParticipant
    ) => {
      if (!isSubscribed) return;
      setHasSubscribedTracks(true);

      if (track.kind === Track.Kind.Video && videoRef.current) {
        track.attach(videoRef.current);
      } else if (track.kind === Track.Kind.Audio) {
        const audioElement = track.attach();
        audioElement.volume = volume;
        audioElement.muted = isMuted;

        audioElement.play().catch(() => {
          setNeedsAudioUnlock(true);
        });
      }
    };

    const handleTrackUnsubscribed = (
      track: Track,
      publication: RemoteTrackPublication,
      participant: RemoteParticipant
    ) => {
      track.detach();
    };

    const handleConnected = () => {
      if (!isSubscribed) return;
      updateStatus('connected');
    };

    const handleReconnecting = () => {
      if (!isSubscribed) return;
      updateStatus('reconnecting');
    };

    const handleReconnected = () => {
      if (!isSubscribed) return;
      updateStatus('connected');
    };

    const handleDisconnected = () => {
      if (!isSubscribed) return;
      updateStatus('disconnected');
    };

    room.on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
    room.on(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
    room.on(RoomEvent.Connected, handleConnected);
    room.on(RoomEvent.Reconnecting, handleReconnecting);
    room.on(RoomEvent.Reconnected, handleReconnected);
    room.on(RoomEvent.Disconnected, handleDisconnected);

    // Attempt connecting to LiveKit media server
    room
      .connect(credentials.wsUrl, credentials.token)
      .then(() => {
        if (!isSubscribed) return;
        updateStatus('connected');
      })
      .catch((err) => {
        console.warn('[LivePlayer] LiveKit connection failed or offline, engaging luxury preview fallback:', err);
        if (!isSubscribed) return;
        setUsingFallback(true);
        updateStatus('connected');
        onError?.(err);
      });

    return () => {
      isSubscribed = false;
      room.off(RoomEvent.TrackSubscribed, handleTrackSubscribed);
      room.off(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
      room.off(RoomEvent.Connected, handleConnected);
      room.off(RoomEvent.Reconnecting, handleReconnecting);
      room.off(RoomEvent.Reconnected, handleReconnected);
      room.off(RoomEvent.Disconnected, handleDisconnected);
      room.disconnect();
      roomRef.current = null;
    };
  }, [credentials, onError, updateStatus, volume, isMuted]);

  // Volume & Mute adjustments
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.volume = volume;
    }
  }, [isMuted, volume]);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setNeedsAudioUnlock(false);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted) {
        videoRef.current.play().catch(() => setNeedsAudioUnlock(true));
      }
    }
  };

  const handleAudioUnlock = () => {
    setIsMuted(false);
    setNeedsAudioUnlock(false);
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play().catch((err) => console.error('Unlock audio play error:', err));
    }
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.warn('Fullscreen toggle error:', err);
    }
  };

  const togglePiP = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPiPActive(false);
      } else if (document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
        setIsPiPActive(true);
      }
    } catch (err) {
      console.warn('PiP toggle error:', err);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`group relative overflow-hidden bg-black select-none ${
        aspectRatio === '16:9'
          ? 'aspect-video'
          : aspectRatio === '9:16'
          ? 'aspect-[9/16]'
          : 'w-full h-full'
      } ${className}`}
    >
      {/* WebRTC Video Element (LiveKit stream attaches here) */}
      <video
        ref={videoRef}
        autoPlay={autoPlay}
        playsInline
        muted={isMuted}
        className={`w-full h-full object-cover absolute inset-0 z-10 transition-opacity duration-500 ${
          hasSubscribedTracks ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* 2-Way Live Video Call Viewport (Active when remote camera is establishing or streaming) */}
      {!hasSubscribedTracks && (
        <div className="absolute inset-0 z-0 flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_50%,_#161922_0%,_#0A0D14_70%,_#05070B_100%)] select-none">
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_rgba(212,175,55,0.08),_transparent_70%)]" />

          {/* Caller / Representative Video Avatar & Live Call Status */}
          <div className="relative z-10 flex flex-col items-center text-center p-6 space-y-4">
            <div className="relative">
              {/* Outer Pulsing Golden Ring */}
              <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full border-2 border-[#D4AF37]/40 p-1 flex items-center justify-center bg-gradient-to-b from-[#1C2333] to-[#0A0D14] shadow-[0_0_50px_rgba(212,175,55,0.15)]">
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-[#0F1420] to-[#1E2638] flex items-center justify-center border border-white/10 overflow-hidden relative">
                  <span className="text-3xl sm:text-4xl font-bold font-serif text-[#F3E5AB]">
                    {(hostName || 'Devloepr').charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
              <span className="absolute bottom-1 right-2 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#0A0D14] animate-pulse" />
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold tracking-wider uppercase">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>2-Way Video Call Connected</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">
                {hostName || 'Devloepr'}
              </h3>
              <p className="text-xs text-zinc-400">Zurich Master Goldsmith • Live Atelier Suite</p>
            </div>

            {/* Live Audio Equalizer Waveform */}
            <div className="flex items-center gap-2.5 px-4 py-2 bg-black/60 backdrop-blur-xl rounded-full border border-white/10 shadow-xl">
              <span className="flex items-center gap-1 h-3.5">
                <span className="w-1 h-2.5 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1 h-4 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1 h-2 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="w-1 h-4 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '200ms' }} />
                <span className="w-1 h-2.5 bg-[#D4AF37] rounded-full animate-bounce" style={{ animationDelay: '100ms' }} />
              </span>
              <span className="text-[11px] font-medium text-[#F3E5AB]">
                Live Audio Connected
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Luxury Cinematic Gradient Overlays */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/80 via-transparent to-black/60 opacity-90 transition-opacity duration-300 z-10" />

      {/* Top Bar: Status Badges, Title, Latency */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-2">
          {/* Live Indicator */}
          {isLive && connectionStatus === 'connected' ? (
            <div className="flex items-center gap-2 px-3 py-1 bg-red-600/90 backdrop-blur-md rounded-full shadow-lg border border-red-500/30">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="text-[11px] font-bold tracking-widest text-white uppercase">LIVE</span>
            </div>
          ) : connectionStatus === 'connecting' || connectionStatus === 'reconnecting' ? (
            <div className="flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/90 backdrop-blur-md rounded-full shadow-lg border border-[#D4AF37]/40">
              <RefreshCw className="w-3 h-3 text-black animate-spin" />
              <span className="text-[11px] font-bold tracking-wider text-black uppercase">
                {connectionStatus === 'reconnecting' ? 'RECONNECTING' : 'CONNECTING'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1 bg-zinc-800/90 backdrop-blur-md rounded-full shadow-lg border border-zinc-700">
              <span className="w-2 h-2 rounded-full bg-zinc-400" />
              <span className="text-[11px] font-medium tracking-wider text-zinc-300 uppercase">OFFLINE</span>
            </div>
          )}

          {/* Viewer count pill */}
          {viewerCount !== undefined && (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10 text-white/90 text-xs font-medium">
              <span className="text-zinc-400">👁</span>
              <span>{viewerCount.toLocaleString()}</span>
            </div>
          )}

          {/* Host info badge */}
          {hostName && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10 text-xs">
              <Sparkles className="w-3 h-3 text-[#D4AF37]" />
              <span className="text-zinc-200 font-medium">{hostName}</span>
            </div>
          )}
        </div>

        {/* Stream Health stats */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 bg-black/50 backdrop-blur-md rounded-full border border-white/10 text-[10px] text-zinc-300">
            <Wifi className="w-3 h-3 text-emerald-400" />
            <span>{stats.resolution}</span>
            <span className="text-zinc-500">•</span>
            <span className="text-emerald-400">{stats.latencyMs}ms</span>
          </div>
        </div>
      </div>

      {/* Floating Center Audio Unlock Alert (Browser Autoplay Policy fallback) */}
      {needsAudioUnlock && (
        <div className="absolute inset-0 flex items-center justify-center z-30 bg-black/40 backdrop-blur-xs">
          <button
            onClick={handleAudioUnlock}
            className="flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] text-black font-semibold rounded-full shadow-2xl hover:scale-105 transition-all duration-300 border border-white/30 cursor-pointer"
          >
            <Volume2 className="w-5 h-5 text-black" />
            <span>Tap to Enable Live Atelier Audio</span>
          </button>
        </div>
      )}

      {/* Connecting Spinner Overlay */}
      {connectionStatus === 'connecting' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-black/50 backdrop-blur-sm">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-2 border-t-[#D4AF37] border-white/10 animate-spin" />
            <Sparkles className="w-5 h-5 text-[#D4AF37] absolute inset-0 m-auto" />
          </div>
          <p className="mt-4 text-sm font-medium text-zinc-300 tracking-wide">
            Connecting to Haute Atelier Live Stream...
          </p>
        </div>
      )}

      {/* Bottom Floating Control Bar */}
      {showControls && (
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-20 transition-opacity duration-300">
          {/* Left: Audio & Volume */}
          <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
            <button
              onClick={toggleMute}
              className="text-white/90 hover:text-[#D4AF37] transition-colors cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setVolume(val);
                setIsMuted(val === 0);
              }}
              className="w-16 accent-[#D4AF37] h-1 bg-white/20 rounded-lg cursor-pointer"
              title="Volume"
            />
          </div>

          {/* Right: PiP & Fullscreen */}
          <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
            {typeof document !== 'undefined' && 'pictureInPictureEnabled' in document && (
              <button
                onClick={togglePiP}
                className="text-white/80 hover:text-[#D4AF37] transition-colors p-1 cursor-pointer"
                title="Picture in Picture"
              >
                <PictureInPicture className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={toggleFullscreen}
              className="text-white/80 hover:text-[#D4AF37] transition-colors p-1 cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
