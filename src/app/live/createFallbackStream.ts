'use client';

/**
 * Creates a luxury 30fps animated canvas video stream.
 * Used as a seamless fallback on a single PC when the physical webcam
 * is locked by another browser window or application, ensuring 2-way WebRTC
 * call testing always succeeds with active live video.
 */
export function createFallbackVideoStream(label: string): MediaStream {
  if (typeof document === 'undefined') {
    return new MediaStream();
  }

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  let angle = 0;
  let animId: number;

  const render = () => {
    if (!ctx) return;
    angle += 0.05;

    // Background luxury radial dark gradient
    const grad = ctx.createRadialGradient(320, 240, 20, 320, 240, 320);
    grad.addColorStop(0, '#161922');
    grad.addColorStop(0.7, '#0A0D14');
    grad.addColorStop(1, '#05070B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 480);

    // Glowing golden pulsing ring
    ctx.save();
    ctx.translate(320, 220);

    const pulse = Math.sin(angle) * 6;
    ctx.beginPath();
    ctx.arc(0, 0, 75 + pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.6)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#D4AF37';
    ctx.shadowBlur = 25;
    ctx.stroke();

    // Inner badge disc
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fillStyle = '#0F1420';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Initial
    ctx.font = 'bold 52px serif';
    ctx.fillStyle = '#F3E5AB';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 0;
    ctx.fillText((label.charAt(0) || 'V').toUpperCase(), 0, -4);

    // Dynamic Live Waveform bars
    ctx.restore();
    ctx.save();
    ctx.translate(320, 340);
    const bars = 7;
    const barWidth = 4;
    const spacing = 8;
    const startX = -((bars * (barWidth + spacing)) / 2);
    for (let i = 0; i < bars; i++) {
      const h = Math.abs(Math.sin(angle * 1.5 + i * 0.7)) * 24 + 6;
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(startX + i * (barWidth + spacing), -h / 2, barWidth, h);
    }

    // Status Pill
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'center';
    ctx.fillText('LIVE ATELIER FEED (CAM SIM)', 0, 40);
    ctx.restore();

    animId = requestAnimationFrame(render);
  };

  render();

  const stream = (canvas as any).captureStream ? (canvas as any).captureStream(30) : new MediaStream();

  // Create silent synthetic audio track so WebRTC audio flows
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const dest = audioCtx.createMediaStreamDestination();
    const gain = audioCtx.createGain();
    gain.gain.value = 0.0001; // effectively silent
    osc.connect(gain);
    gain.connect(dest);
    osc.start();
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch (e) {}

  return stream;
}
