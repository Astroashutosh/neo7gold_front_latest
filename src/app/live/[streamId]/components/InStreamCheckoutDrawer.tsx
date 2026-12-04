'use client';

import React, { useState } from 'react';
import { X, ShieldCheck, Lock, CreditCard, CheckCircle2, Loader2, Sparkles, Truck } from 'lucide-react';
import { useCart } from '../../../context/CartContext';

interface InStreamCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  product: any;
  variant?: any;
  flashPrice?: number | null;
}

export default function InStreamCheckoutDrawer({
  isOpen,
  onClose,
  product,
  variant,
  flashPrice,
}: InStreamCheckoutDrawerProps) {
  const { addToCart } = useCart();

  const [step, setStep] = useState<'details' | 'success'>('details');
  const [isProcessing, setIsProcessing] = useState(false);
  const [shippingName, setShippingName] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'crypto' | 'vault'>('card');
  const [orderId, setOrderId] = useState<string | null>(null);

  if (!isOpen || !product) return null;

  const effectivePrice = flashPrice || (variant?.price ?? product.price);
  const displayImage = variant?.image_url || product.image_url || product.images?.[0] || '/placeholder.png';

  const handleCompleteOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    // Simulate instant order confirmation
    setTimeout(() => {
      const generatedOrderId = 'ORD-LIVE-' + Math.floor(100000 + Math.random() * 900000);
      setOrderId(generatedOrderId);
      setIsProcessing(false);
      setStep('success');

      // Also ensure item is placed in cart if they want to view details later
      addToCart({
        id: String(product.id),
        name: product.title,
        price: effectivePrice,
        image: displayImage,
        sku: variant?.sku || product.sku || `LIVE-${product.id}`,
        quantity: 1,
      });
    }, 1200);
  };

  const handleReset = () => {
    setStep('details');
    onClose();
  };

  return (
    <div className="absolute inset-y-0 right-0 w-full sm:w-96 z-40 bg-[#0C101C]/95 backdrop-blur-2xl border-l border-[#D4AF37]/30 shadow-2xl flex flex-col animate-slideLeft select-none">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Instant In-Stream Checkout
            </h3>
            <p className="text-[10px] text-zinc-400">Video playback continues uninterrupted</p>
          </div>
        </div>
        <button
          onClick={handleReset}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {step === 'success' ? (
        /* Order Confirmed View */
        <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <h3 className="text-lg font-serif font-bold text-white">Acquisition Confirmed</h3>
          <p className="text-xs text-zinc-300 max-w-xs">
            Your mastercrafted piece <strong className="text-white">{product.title}</strong> has been secured from the live salon.
          </p>

          <div className="w-full p-3.5 rounded-xl bg-black/60 border border-white/10 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Order Reference:</span>
              <span className="font-mono font-bold text-[#D4AF37]">{orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Total Settled:</span>
              <span className="text-white font-bold">€{Number(effectivePrice).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Fulfillment:</span>
              <span className="text-emerald-400">Insured Armored Express</span>
            </div>
          </div>

          <button
            onClick={handleReset}
            className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F3E5AB] text-black font-bold text-xs uppercase tracking-wider transition cursor-pointer"
          >
            Continue Watching Show
          </button>
        </div>
      ) : (
        /* Checkout Form */
        <form onSubmit={handleCompleteOrder} className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {/* Item Preview */}
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-black/60 border border-white/10">
            <img src={displayImage} alt="" className="w-14 h-14 rounded-lg object-cover border border-white/10" />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-semibold text-white truncate">{product.title}</h4>
              <div className="text-sm font-serif font-bold text-[#F3E5AB] mt-0.5">
                €{Number(effectivePrice).toLocaleString()}
              </div>
              <p className="text-[10px] text-zinc-400 font-mono">
                {variant?.attributes_json?.metal_tone || '18K Yellow Gold'}
              </p>
            </div>
          </div>

          {/* Delivery Coordinates */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
              1. Delivery Coordinates
            </span>
            <input
              type="text"
              required
              placeholder="Full Legal Name"
              value={shippingName}
              onChange={(e) => setShippingName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/10 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Delivery Street Address"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/10 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="City, Postal Code & Country"
              value={shippingCity}
              onChange={(e) => setShippingCity(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/10 focus:border-[#D4AF37] text-xs text-white placeholder-zinc-500 focus:outline-none"
            />
          </div>

          {/* Settlement Method */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
              2. Settlement Method
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`p-2 rounded-lg border text-center text-xs transition cursor-pointer ${
                  paymentMethod === 'card'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                    : 'border-white/10 bg-black/40 text-zinc-400'
                }`}
              >
                <CreditCard className="w-4 h-4 mx-auto mb-1 text-[#D4AF37]" />
                <span className="text-[10px] block font-semibold">Card</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('crypto')}
                className={`p-2 rounded-lg border text-center text-xs transition cursor-pointer ${
                  paymentMethod === 'crypto'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                    : 'border-white/10 bg-black/40 text-zinc-400'
                }`}
              >
                <Sparkles className="w-4 h-4 mx-auto mb-1 text-emerald-400" />
                <span className="text-[10px] block font-semibold">Crypto</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('vault')}
                className={`p-2 rounded-lg border text-center text-xs transition cursor-pointer ${
                  paymentMethod === 'vault'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                    : 'border-white/10 bg-black/40 text-zinc-400'
                }`}
              >
                <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-amber-300" />
                <span className="text-[10px] block font-semibold">Vault</span>
              </button>
            </div>
          </div>

          {/* Reassurance */}
          <div className="p-3 bg-black/40 rounded-xl border border-white/5 text-[10px] text-zinc-400 space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400">
              <Truck className="w-3.5 h-3.5" />
              <span>Armored &amp; Insured by Lloyd&apos;s Syndicate</span>
            </div>
            <div>Full 30-Day Atelier Return Guarantee</div>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#AA771C] text-black font-extrabold text-xs uppercase tracking-wider shadow-xl hover:brightness-110 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                  <span>Securing Piece...</span>
                </>
              ) : (
                <span>Confirm &amp; Authorize €{Number(effectivePrice).toLocaleString()}</span>
              )}
            </button>
          </div>
        </form>
      )}

      <style jsx>{`
        @keyframes slideLeft {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        .animate-slideLeft {
          animation: slideLeft 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
}
