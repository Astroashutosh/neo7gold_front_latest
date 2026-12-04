'use client';

import React, { useState, useEffect } from 'react';

export interface ReactionItem {
  id: string;
  emoji: string;
  x: number; // Percentage 0 - 100
}

interface FloatingReactionsProps {
  reactions: ReactionItem[];
  onRemove: (id: string) => void;
}

export default function FloatingReactions({ reactions, onRemove }: FloatingReactionsProps) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
      {reactions.map((r) => (
        <span
          key={r.id}
          onAnimationEnd={() => onRemove(r.id)}
          className="absolute text-2xl animate-floatUp select-none"
          style={{
            left: `${r.x}%`,
            bottom: '60px',
          }}
        >
          {r.emoji}
        </span>
      ))}

      <style jsx>{`
        @keyframes floatUp {
          0% {
            transform: translateY(0) scale(0.6) rotate(0deg);
            opacity: 1;
          }
          50% {
            transform: translateY(-160px) scale(1.2) rotate(-15deg);
            opacity: 0.9;
          }
          100% {
            transform: translateY(-340px) scale(1) rotate(15deg);
            opacity: 0;
          }
        }
        .animate-floatUp {
          animation: floatUp 2.8s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
