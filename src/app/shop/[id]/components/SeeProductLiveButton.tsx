'use client';

import React, { useState, useEffect } from 'react';
import { Video, Sparkles, Clock, Calendar, ShieldCheck } from 'lucide-react';

interface SeeProductLiveButtonProps {
  onOpenModal: () => void;
  isOnline?: boolean;
  className?: string;
}

export default function SeeProductLiveButton({
  onOpenModal,
  isOnline = true,
  className = '',
}: SeeProductLiveButtonProps) {
  const [onlineStatus, setOnlineStatus] = useState<boolean>(isOnline);

  // Periodic check if an atelier specialist is online (or defaults to active)
  useEffect(() => {
    // In production, can query /api/live/consultations/status
    // For now, atelier specialists are active during business hours
    const hour = new Date().getHours();
    const isWorkingHours = hour >= 8 && hour <= 22;
    setOnlineStatus(isOnline && isWorkingHours);
  }, [isOnline]);

  return (
    <button
      type="button"
      onClick={onOpenModal}
      className={`group relative w-full overflow-hidden rounded-xl p-[1px] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 cursor-pointer transition-all duration-300 hover:scale-[1.01] ${className}`}
    >
      {/* Animated Glowing Gradient Border */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#AA771C] rounded-xl opacity-80 group-hover:opacity-100 transition-opacity" />

      {/* Button Content Surface */}
      <div className="relative flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-zinc-950 via-[#0D121F] to-zinc-950 text-white shadow-xl">
        <div className="flex items-center gap-3 min-w-0">
          {/* Icon with pulsing ring */}
          <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-[#D4AF37]/20 to-[#D4AF37]/5 border border-[#D4AF37]/30 text-[#D4AF37] shrink-0">
            <Video className="w-4 h-4" />
            {onlineStatus && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-black" />
              </span>
            )}
          </div>

          <div className="text-left min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                Atelier C-Live Concierge
              </span>
              {onlineStatus ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Specialist Online
                </span>
              ) : (
                <span className="text-[9px] font-bold text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                  Appointment Only
                </span>
              )}
            </div>

            <p className="text-xs font-semibold text-zinc-100 truncate mt-0.5">
              {onlineStatus ? 'See Product Live Now' : 'Book Private Video Concierge'}
            </p>
          </div>
        </div>

        {/* Action Pill */}
        <div className="shrink-0 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#D4AF37] group-hover:text-white transition-colors bg-[#D4AF37]/10 group-hover:bg-[#D4AF37] px-3 py-1.5 rounded-lg border border-[#D4AF37]/30 group-hover:border-transparent">
          <Sparkles className="w-3 h-3" />
          <span>{onlineStatus ? 'Inspect Live' : 'Book Slot'}</span>
        </div>
      </div>
    </button>
  );
}
