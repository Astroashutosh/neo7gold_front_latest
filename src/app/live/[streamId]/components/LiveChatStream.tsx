'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, MessageSquare, Pin, ShieldCheck, Heart } from 'lucide-react';

export interface ChatMessage {
  id: number | string;
  user_name: string;
  user_avatar?: string | null;
  message_type?: string; // 'chat' | 'question' | 'host_announcement' | 'system'
  content: string;
  is_pinned?: boolean;
  created_at?: string;
}

interface LiveChatStreamProps {
  streamId: number | string;
  messages: ChatMessage[];
  onSendMessage: (content: string, type?: string) => Promise<void>;
  onTriggerReaction: (emoji: string) => void;
  pinnedAnnouncement?: string | null;
  className?: string;
}

const EMOJI_REACTIONS = ['💎', '✨', '❤️', '🔥', '👑'];

export default function LiveChatStream({
  streamId,
  messages = [],
  onSendMessage,
  onTriggerReaction,
  pinnedAnnouncement = 'Use code ROYAL10 for 10% complimentary atelier credit during this live presentation.',
  className = '',
}: LiveChatStreamProps) {
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    const text = inputText.trim();
    setInputText('');
    setIsSending(true);

    try {
      await onSendMessage(text, 'chat');
    } catch (err) {
      console.warn('Failed to send message:', err);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className={`flex flex-col bg-[#080B12]/95 border-t border-white/10 select-none overflow-hidden ${className}`}>
      {/* Pinned Broadcast Announcement */}
      {pinnedAnnouncement && (
        <div className="flex items-start gap-2 bg-gradient-to-r from-[#D4AF37]/15 via-black to-[#D4AF37]/10 p-2.5 border-b border-[#D4AF37]/30 text-xs">
          <Pin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5 fill-[#D4AF37]" />
          <div className="min-w-0 flex-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-[#D4AF37] block">
              Atelier Host Announcement
            </span>
            <p className="text-[11px] text-zinc-200 leading-tight">{pinnedAnnouncement}</p>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar min-h-[160px]">
        {messages.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 text-xs">
            <Sparkles className="w-4 h-4 text-zinc-600 mx-auto mb-1" />
            <p>Welcome to the atelier live broadcast! Say hello or ask about diamond clarity.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isHost = msg.message_type === 'host_announcement' || msg.user_name.toLowerCase().includes('host');

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2 text-xs ${
                  isHost ? 'bg-[#D4AF37]/10 p-2 rounded-xl border border-[#D4AF37]/25' : ''
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ${
                    isHost
                      ? 'bg-gradient-to-br from-[#D4AF37] to-[#AA771C] text-black shadow-sm'
                      : 'bg-zinc-800 text-zinc-300 border border-white/10'
                  }`}
                >
                  {msg.user_avatar ? (
                    <img src={msg.user_avatar} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    msg.user_name.slice(0, 1).toUpperCase()
                  )}
                </div>

                {/* Message Body */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`font-semibold ${isHost ? 'text-[#F3E5AB]' : 'text-zinc-300'}`}>
                      {msg.user_name}
                    </span>
                    {isHost && (
                      <span className="px-1.5 py-0.2 bg-[#D4AF37] text-black font-extrabold text-[8px] uppercase tracking-wider rounded">
                        HOST
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-200 leading-snug mt-0.5 break-words font-light">
                    {msg.content}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Reactions Quick-Bar */}
      <div className="px-3 py-1.5 bg-black/40 border-t border-white/5 flex items-center justify-between">
        <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">
          Live Reactions
        </span>
        <div className="flex items-center gap-1">
          {EMOJI_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onTriggerReaction(emoji)}
              className="p-1 hover:scale-130 active:scale-95 transition-transform text-sm cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Input Bar */}
      <form onSubmit={handleSubmit} className="p-2.5 bg-black/60 border-t border-white/10 flex items-center gap-2">
        <input
          type="text"
          placeholder="Ask the master goldsmith a question..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          maxLength={300}
          className="flex-1 px-3 py-2 rounded-xl bg-zinc-900/80 border border-white/10 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className="p-2 rounded-xl bg-[#D4AF37] hover:bg-[#F3E5AB] text-black transition-all cursor-pointer disabled:opacity-40"
          title="Send"
        >
          <Send className="w-4 h-4 text-black" />
        </button>
      </form>
    </div>
  );
}
