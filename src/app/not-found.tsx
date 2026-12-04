import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Home, Sparkles } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 text-white">
      <div className="max-w-md w-full p-8 rounded-3xl bg-[#0A0E17]/90 border border-slate-800 shadow-2xl space-y-6">
        <div className="w-16 h-16 rounded-2xl gold-gradient-bg flex items-center justify-center mx-auto text-slate-950 shadow-lg">
          <Sparkles className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 font-mono">
            Maison NEOS7 Joaillerie
          </span>
          <h1 className="text-2xl font-black tracking-tight text-white">
            404 - Creation Not Found
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            The requested atelier piece does not exist or may have been relocated.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/shop"
            className="px-5 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Boutique</span>
          </Link>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5 text-amber-500" />
            <span>Atelier Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
