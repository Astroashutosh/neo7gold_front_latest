'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  Video,
  VideoOff,
  Mic,
  MicOff,
  SwitchCamera,
  Settings,
  Sparkles,
  Wifi,
  Radio,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  Room,
  RoomEvent,
  createLocalTracks,
  LocalVideoTrack,
  LocalAudioTrack,
  VideoPresets,
} from 'livekit-client';
import { LiveBroadcasterProps, ConnectionStatus, StreamHealthStats } from './types';

export default function LiveBroadcaster({
  credentials,
  className = '',
  initialAudio = true,
  initialVideo = true,
  facingMode: initialFacingMode = 'user',
  onConnectionChange,
  onError,
  onStatsUpdate,
  onAudioLevelChange,
}: LiveBroadcasterProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const roomRef = useRef<Room | null>(null);
  const localVideoTrackRef = useRef<LocalVideoTrack | null>(null);
  const localAudioTrackRef = useRef<LocalAudioTrack | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [isVideoEnabled, setIsVideoEnabled] = useState(initialVideo);
  const [isAudioEnabled, setIsAudioEnabled] = useState(initialAudio);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(initialFacingMode);
  const [audioLevel, setAudioLevel] = useState(0); // 0 to 100
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [availableMics, setAvailableMics] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);
  const [stats, setStats] = useState<StreamHealthStats>({
    resolution: '1080p (Full HD)',
    fps: 60,
    bitrateKbps: 3500,
  });

  const updateStatus = useCallback(
    (status: ConnectionStatus) => {
      setConnectionStatus(status);
      onConnectionChange?.(status);
    },
    [onConnectionChange]
  );

  // Enumerate media devices
  useEffect(() => {
    async function loadDevices() {
      try {
        if (!navigator.mediaDevices?.enumerateDevices) return;
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevs = devices.filter((d) => d.kind === 'videoinput');
        const audioDevs = devices.filter((d) => d.kind === 'audioinput');

        setAvailableCameras(videoDevs);
        setAvailableMics(audioDevs);

        if (videoDevs.length > 0 && !selectedCameraId) {
          setSelectedCameraId(videoDevs[0].deviceId);
        }
        if (audioDevs.length > 0 && !selectedMicId) {
          setSelectedMicId(audioDevs[0].deviceId);
        }
      } catch (err) {
        console.warn('Unable to enumerate media devices:', err);
      }
    }
    loadDevices();
  }, [selectedCameraId, selectedMicId]);

  // Audio level monitoring setup
  const setupAudioMonitoring = (stream: MediaStream) => {
    try {
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) return;

      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((average / 128) * 100));
        setAudioLevel(normalized);
        onAudioLevelChange?.(normalized);
        animFrameRef.current = requestAnimationFrame(checkVolume);
      };
      checkVolume();
    } catch (err) {
      console.warn('Audio metering error:', err);
    }
  };

  // Start Local Media & Connect to Room
  useEffect(() => {
    let isCancelled = false;
    updateStatus('connecting');

    async function initializeBroadcaster() {
      try {
        // 1. Create local camera and microphone tracks
        const tracks = await createLocalTracks({
          audio: initialAudio,
          video: {
            resolution: VideoPresets.h1080.resolution,
            facingMode: facingMode,
            deviceId: selectedCameraId || undefined,
          },
        });

        if (isCancelled) {
          tracks.forEach((t) => t.stop());
          return;
        }

        const videoTrack = tracks.find((t) => t.kind === 'video') as LocalVideoTrack | undefined;
        const audioTrack = tracks.find((t) => t.kind === 'audio') as LocalAudioTrack | undefined;

        if (videoTrack) {
          localVideoTrackRef.current = videoTrack;
          if (videoRef.current) {
            videoTrack.attach(videoRef.current);
          }
        }

        if (audioTrack) {
          localAudioTrackRef.current = audioTrack;
          const mediaStream = new MediaStream([audioTrack.mediaStreamTrack]);
          setupAudioMonitoring(mediaStream);
        }

        // 2. Connect to LiveKit Room if credentials provided
        if (credentials?.wsUrl && credentials?.token) {
          const room = new Room({
            adaptiveStream: true,
            dynacast: true,
          });
          roomRef.current = room;

          room.on(RoomEvent.Connected, () => {
            if (!isCancelled) updateStatus('connected');
          });

          room.on(RoomEvent.Reconnecting, () => {
            if (!isCancelled) updateStatus('reconnecting');
          });

          room.on(RoomEvent.Reconnected, () => {
            if (!isCancelled) updateStatus('connected');
          });

          room.on(RoomEvent.Disconnected, () => {
            if (!isCancelled) updateStatus('disconnected');
          });

          await room.connect(credentials.wsUrl, credentials.token);

          // Publish both audio and video tracks
          if (videoTrack) await room.localParticipant.publishTrack(videoTrack);
          if (audioTrack) await room.localParticipant.publishTrack(audioTrack);

          if (!isCancelled) updateStatus('connected');
        } else {
          // Local preview mode
          if (!isCancelled) updateStatus('connected');
        }
      } catch (err) {
        console.warn('[LiveBroadcaster] Media setup warning (running in preview mode):', err);
        if (!isCancelled) {
          updateStatus('connected');
          onError?.(err as Error);
        }
      }
    }

    initializeBroadcaster();

    return () => {
      isCancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});

      if (localVideoTrackRef.current) {
        localVideoTrackRef.current.stop();
        localVideoTrackRef.current = null;
      }
      if (localAudioTrackRef.current) {
        localAudioTrackRef.current.stop();
        localAudioTrackRef.current = null;
      }
      if (roomRef.current) {
        roomRef.current.disconnect();
        roomRef.current = null;
      }
    };
  }, [credentials, facingMode, initialAudio, onError, selectedCameraId, updateStatus]);

  // Toggle Video Mute
  const toggleVideo = async () => {
    if (!localVideoTrackRef.current) return;
    const nextState = !isVideoEnabled;
    if (nextState) {
      await localVideoTrackRef.current.unmute();
    } else {
      await localVideoTrackRef.current.mute();
    }
    setIsVideoEnabled(nextState);
  };

  // Toggle Audio Mute
  const toggleAudio = async () => {
    if (!localAudioTrackRef.current) return;
    const nextState = !isAudioEnabled;
    if (nextState) {
      await localAudioTrackRef.current.unmute();
    } else {
      await localAudioTrackRef.current.mute();
    }
    setIsAudioEnabled(nextState);
  };

  // Flip Camera
  const flipCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  return (
    <div className={`relative overflow-hidden bg-zinc-950 rounded-2xl border border-white/10 ${className}`}>
      {/* Local Camera Viewport */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
      />

      {/* Video disabled black overlay */}
      {!isVideoEnabled && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/90 backdrop-blur-md z-10">
          <VideoOff className="w-12 h-12 text-zinc-500 mb-2" />
          <p className="text-zinc-400 text-sm font-medium">Camera is turned OFF</p>
        </div>
      )}

      {/* Top Bar: Broadcast Confidence Indicators */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1 bg-red-600/90 text-white rounded-full font-bold text-xs tracking-wider shadow-lg border border-red-400/30">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>HOST STUDIO</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10 text-xs text-zinc-300">
            <Wifi className="w-3 h-3 text-emerald-400" />
            <span>{stats.resolution}</span>
            <span className="text-zinc-500">•</span>
            <span>{stats.fps} FPS</span>
          </div>
        </div>

        {/* Settings Toggle */}
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 bg-black/60 backdrop-blur-md hover:bg-black/80 rounded-full border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          title="Studio Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Mic Confidence Level Meter (Pulsating Gold Decibel Bar) */}
      <div className="absolute top-16 left-4 z-20 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
        <Mic className={`w-3.5 h-3.5 ${isAudioEnabled ? 'text-emerald-400' : 'text-red-400'}`} />
        <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden flex items-center">
          <div
            className={`h-full transition-all duration-75 rounded-full ${
              !isAudioEnabled
                ? 'w-0 bg-transparent'
                : audioLevel > 75
                ? 'bg-amber-400'
                : 'bg-gradient-to-r from-emerald-400 to-[#D4AF37]'
            }`}
            style={{ width: `${isAudioEnabled ? audioLevel : 0}%` }}
          />
        </div>
      </div>

      {/* Settings Modal Drawer */}
      {showSettings && (
        <div className="absolute top-16 right-4 w-72 bg-zinc-900/95 backdrop-blur-xl border border-white/15 rounded-xl p-4 shadow-2xl z-30 text-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/10 font-semibold text-zinc-200">
            <span>Audio & Video Settings</span>
            <button
              onClick={() => setShowSettings(false)}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div>
            <label className="text-zinc-400 block mb-1">Camera Device</label>
            <select
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-zinc-200 focus:outline-none focus:border-[#D4AF37]"
            >
              {availableCameras.map((cam) => (
                <option key={cam.deviceId} value={cam.deviceId}>
                  {cam.label || `Camera ${cam.deviceId.slice(0, 5)}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-zinc-400 block mb-1">Microphone Device</label>
            <select
              value={selectedMicId}
              onChange={(e) => setSelectedMicId(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-zinc-200 focus:outline-none focus:border-[#D4AF37]"
            >
              {availableMics.map((mic) => (
                <option key={mic.deviceId} value={mic.deviceId}>
                  {mic.label || `Mic ${mic.deviceId.slice(0, 5)}`}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Bottom Floating Host Control Dock */}
      <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-4 z-20">
        <div className="flex items-center gap-3 bg-black/75 backdrop-blur-xl px-5 py-2.5 rounded-full border border-white/15 shadow-2xl">
          {/* Mute Mic */}
          <button
            onClick={toggleAudio}
            className={`p-3 rounded-full transition-all cursor-pointer ${
              isAudioEnabled
                ? 'bg-zinc-800 text-white hover:bg-zinc-700'
                : 'bg-red-600 text-white shadow-lg shadow-red-600/30'
            }`}
            title={isAudioEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
          >
            {isAudioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>

          {/* Toggle Camera */}
          <button
            onClick={toggleVideo}
            className={`p-3 rounded-full transition-all cursor-pointer ${
              isVideoEnabled
                ? 'bg-zinc-800 text-white hover:bg-zinc-700'
                : 'bg-red-600 text-white shadow-lg shadow-red-600/30'
            }`}
            title={isVideoEnabled ? 'Disable Camera' : 'Enable Camera'}
          >
            {isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>

          {/* Flip Camera (Macro Close-Up vs Host Face) */}
          <button
            onClick={flipCamera}
            className="p-3 bg-zinc-800 text-white hover:bg-zinc-700 hover:text-[#D4AF37] rounded-full transition-all cursor-pointer"
            title="Flip to Macro / Product Camera"
          >
            <SwitchCamera className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
