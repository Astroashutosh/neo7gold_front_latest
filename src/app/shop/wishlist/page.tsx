"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function WishlistRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/customer/wishlist/");
  }, [router]);

  return (
    <div className="min-h-[70vh] bg-[#07090E] flex flex-col items-center justify-center text-slate-400 text-xs space-y-3">
      <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      <p className="font-serif tracking-widest uppercase text-amber-300 text-[11px]">
        Opening Your Private Wishlist Vault...
      </p>
    </div>
  );
}
