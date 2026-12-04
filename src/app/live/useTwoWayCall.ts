'use client';

import { useEffect, useRef, useState } from 'react';

interface UseTwoWayCallProps {
  roomId: string;
  role: 'client' | 'host';
  localStream: MediaStream | null;
  enabled: boolean;
  apiBase?: string;
}

export function useTwoWayCall({
  roomId,
  role,
  localStream,
  enabled,
  apiBase,
}: UseTwoWayCallProps) {
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const processedSignalsRef = useRef<Set<string>>(new Set());
  const queuedCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const hasCreatedOfferRef = useRef(false);

  // Compute effective API base
  const resolvedApiBase =
    apiBase ||
    (typeof window !== 'undefined'
      ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(
          /localhost|127\.0\.0\.1/,
          window.location.hostname || 'localhost'
        )
      : 'http://localhost:8000');

  useEffect(() => {
    if (!enabled || !roomId || typeof window === 'undefined') return;

    let isDisposed = false;
    hasCreatedOfferRef.current = false;
    processedSignalsRef.current.clear();
    queuedCandidatesRef.current = [];

    // 1. Setup local BroadcastChannel
    const channelName = `clive_peer_${roomId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(channelName);
      channelRef.current = channel;
    } catch {
      channel = null;
    }

    // 2. Setup RTCPeerConnection with STUN servers
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' },
      ],
      iceCandidatePoolSize: 10,
    });
    peerRef.current = pc;

    // Add transceivers upfront so SDP contains m=video and m=audio even before localStream is ready
    try {
      pc.addTransceiver('video', { direction: 'sendrecv' });
      pc.addTransceiver('audio', { direction: 'sendrecv' });
    } catch (e) {
      console.warn('[useTwoWayCall] addTransceiver fallback:', e);
    }

    // Attach local stream tracks if available
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        try {
          const senders = pc.getSenders();
          const existingSender = senders.find((s) => s.track?.kind === track.kind);
          if (existingSender) {
            existingSender.replaceTrack(track);
          } else {
            pc.addTrack(track, localStream);
          }
        } catch (e) {
          console.warn('[useTwoWayCall] addTrack error:', e);
        }
      });
    }

    // Post signal helper (dual send: BroadcastChannel + HTTP Backend API)
    const sendSignal = async (payload: { type: string; sdp?: any; candidate?: any }) => {
      const fullMsg: any = { type: payload.type, from: role };
      if (payload.sdp) {
        fullMsg.sdp = {
          type: payload.sdp.type || payload.type,
          sdp: payload.sdp.sdp || payload.sdp,
        };
      }
      if (payload.candidate) {
        fullMsg.candidate = payload.candidate;
      }

      // 1. BroadcastChannel
      try {
        channel?.postMessage(fullMsg);
      } catch {}

      // 2. HTTP Backend API
      try {
        await fetch(
          `${resolvedApiBase}/api/live/consultations/${encodeURIComponent(roomId)}/signal`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(fullMsg),
          }
        );
      } catch (err) {
        // Soft fail if network drop
      }
    };

    // Candidate generation
    pc.onicecandidate = (event) => {
      if (event.candidate && !isDisposed) {
        sendSignal({
          type: 'candidate',
          candidate: event.candidate.toJSON(),
        });
      }
    };

    // Remote Track received
    pc.ontrack = (event) => {
      if (isDisposed) return;
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
      } else if (event.track) {
        setRemoteStream((prev) => {
          if (prev) {
            const hasTrack = prev.getTracks().some((t) => t.id === event.track.id);
            if (!hasTrack) prev.addTrack(event.track);
            return new MediaStream(prev.getTracks());
          }
          return new MediaStream([event.track]);
        });
      }
      setIsConnected(true);
    };

    pc.onconnectionstatechange = () => {
      if (isDisposed) return;
      if (pc.connectionState === 'connected') {
        setIsConnected(true);
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setIsConnected(false);
      }
    };

    // Process Queued ICE Candidates once remote description is ready
    const flushQueuedCandidates = async () => {
      if (!pc.remoteDescription) return;
      while (queuedCandidatesRef.current.length > 0) {
        const cand = queuedCandidatesRef.current.shift();
        if (cand) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch (e) {
            console.warn('[useTwoWayCall] Add queued candidate err:', e);
          }
        }
      }
    };

    // Unified Message Handler
    const handleSignal = async (data: any) => {
      if (isDisposed || !data || data.from === role) return;

      const rawSdp = data.sdp ? (typeof data.sdp === 'string' ? data.sdp : data.sdp.sdp) : '';
      const rawCand = data.candidate ? (data.candidate.candidate || JSON.stringify(data.candidate)) : '';
      const sigKey = `${data.type}_${rawSdp.slice(-40)}_${rawCand.slice(-30)}`;

      if (data.type !== 'ready' && data.type !== 'ready_ack' && processedSignalsRef.current.has(sigKey)) {
        return;
      }
      if (data.type !== 'ready' && data.type !== 'ready_ack') {
        processedSignalsRef.current.add(sigKey);
      }

      try {
        if (data.type === 'ready' || data.type === 'ready_ack') {
          if (role === 'client' && !hasCreatedOfferRef.current) {
            hasCreatedOfferRef.current = true;
            const offer = await pc.createOffer({
              offerToReceiveAudio: true,
              offerToReceiveVideo: true,
            });
            await pc.setLocalDescription(offer);
            await sendSignal({ type: 'offer', sdp: offer });
          }
        } else if (data.type === 'offer') {
          if (role === 'host') {
            const offerSdp = typeof data.sdp === 'string' ? data.sdp : data.sdp?.sdp || data.sdp;
            await pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: offerSdp }));
            await flushQueuedCandidates();
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal({ type: 'answer', sdp: answer });
          }
        } else if (data.type === 'answer') {
          if (role === 'client') {
            if (pc.signalingState === 'have-local-offer') {
              const answerSdp = typeof data.sdp === 'string' ? data.sdp : data.sdp?.sdp || data.sdp;
              await pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: answerSdp }));
              await flushQueuedCandidates();
            }
          }
        } else if (data.type === 'candidate') {
          if (data.candidate) {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            } else {
              queuedCandidatesRef.current.push(data.candidate);
            }
          }
        }
      } catch (err) {
        console.warn('[useTwoWayCall] Signal execution err:', err);
      }
    };

    // Local channel listener
    const onChannelMessage = (ev: MessageEvent) => {
      handleSignal(ev.data);
    };
    channel?.addEventListener('message', onChannelMessage);

    // Initial broadcast
    sendSignal({ type: 'ready' });

    // Client actively attempts offer creation if ready
    if (role === 'client') {
      setTimeout(async () => {
        if (!isDisposed && !hasCreatedOfferRef.current && pc.signalingState === 'stable') {
          try {
            hasCreatedOfferRef.current = true;
            const offer = await pc.createOffer({
              offerToReceiveAudio: true,
              offerToReceiveVideo: true,
            });
            await pc.setLocalDescription(offer);
            await sendSignal({ type: 'offer', sdp: offer });
          } catch (e) {}
        }
      }, 500);
    }

    // HTTP Polling loop to sync across incognito/different browsers
    const pollInterval = setInterval(async () => {
      if (isDisposed) return;
      try {
        const res = await fetch(
          `${resolvedApiBase}/api/live/consultations/${encodeURIComponent(roomId)}/signal?for=${role}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const json = await res.json();
        if (json.success) {
          if (json.signal) {
            await handleSignal(json.signal);
          }
          if (Array.isArray(json.candidates)) {
            for (const cand of json.candidates) {
              await handleSignal({ type: 'candidate', candidate: cand, from: role === 'client' ? 'host' : 'client' });
            }
          }
        }
      } catch (e) {
        // Polling network drop tolerance
      }
    }, 1000);

    return () => {
      isDisposed = true;
      clearInterval(pollInterval);
      channel?.removeEventListener('message', onChannelMessage);
      channel?.close();
      pc.close();
      peerRef.current = null;
      channelRef.current = null;
    };
  }, [roomId, role, enabled, resolvedApiBase]);

  // Dynamically update tracks when localStream arrives or changes (camera turned on/off)
  useEffect(() => {
    const pc = peerRef.current;
    if (!pc || !localStream) return;

    localStream.getTracks().forEach((track) => {
      const senders = pc.getSenders();
      const existingSender = senders.find((s) => s.track?.kind === track.kind);
      if (existingSender) {
        existingSender.replaceTrack(track);
      } else {
        try {
          pc.addTrack(track, localStream);
        } catch {}
      }
    });

    // If client adds new tracks during stable state, renegotiate
    if (role === 'client' && pc.signalingState === 'stable' && hasCreatedOfferRef.current) {
      pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true })
        .then((offer) => pc.setLocalDescription(offer))
        .then(() => {
          const fullMsg: any = {
            type: 'offer',
            from: role,
            sdp: { type: 'offer', sdp: pc.localDescription?.sdp },
          };
          try {
            channelRef.current?.postMessage(fullMsg);
          } catch {}
          fetch(`${resolvedApiBase}/api/live/consultations/${encodeURIComponent(roomId)}/signal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fullMsg),
          }).catch(() => {});
        })
        .catch(() => {});
    }
  }, [localStream, role, roomId, resolvedApiBase]);

  return { remoteStream, isConnected };
}
