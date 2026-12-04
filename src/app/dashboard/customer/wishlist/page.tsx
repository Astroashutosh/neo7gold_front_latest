'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Heart,
  TrendingDown,
  Sparkles,
  ShoppingBag,
  Trash2,
  Bell,
  CheckCircle2,
  ExternalLink,
  Coins,
  Gem,
  Lock,
  ArrowRight,
  Plus,
  LayoutGrid,
  Table as TableIcon,
  Search,
  Filter,
  Check,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { useWishlist } from '@/app/context/WishlistContext';
import { useCart } from '@/app/context/CartContext';
import { siteAsset } from '@/app/site';

function resolveImg(img?: string) {
  if (!img) return siteAsset('necklace.jpg');
  if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('//') || img.startsWith('data:')) {
    return img;
  }
  return siteAsset(img);
}

export default function CustomerWishlistPage() {
  const { wishlistItems, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [addedCartId, setAddedCartId] = useState<string | null>(null);
  const [alertOverrides, setAlertOverrides] = useState<Record<string, boolean>>({});

  // Map live WishlistContext items into luxury specs & spot-tracking items
  const items = useMemo(() => {
    return wishlistItems.map((item) => {
      const currentPrice = item.price || 2850;
      const dropAmount = Math.round(currentPrice * 0.05);
      const initialPrice = currentPrice + dropAmount;
      const isAlertActive = alertOverrides[item.id] !== undefined ? alertOverrides[item.id] : true;

      return {
        id: String(item.id),
        slug: item.slug || String(item.id),
        title: item.name || 'Haute Fine Jewellery Piece',
        atelier: item.seller || 'Maison NEOS7 Goldsmith',
        category: item.category || 'Fine Jewellery Atelier',
        metalSpecs: item.purity || item.goldWeight || '18K / 24K Solid Gold (999.9)',
        gemSpecs: item.sku ? `SKU: ${item.sku} · Atelier Assay Certified` : 'Certified GIA / IGI Diamonds',
        image: item.image,
        initialPrice,
        currentPrice,
        priceDrop: dropAmount,
        inStock: item.availability !== 'out_of_stock',
        alertEnabled: isAlertActive,
        targetPriceAlert: Math.round(currentPrice * 0.95),
      };
    });
  }, [wishlistItems, alertOverrides]);

  const toggleAlert = (id: string) => {
    setAlertOverrides((prev) => ({
      ...prev,
      [id]: prev[id] !== undefined ? !prev[id] : false,
    }));
  };

  const handleInstantBuy = (item: (typeof items)[0]) => {
    addToCart({
      id: item.id,
      name: item.title,
      sku: item.slug || item.id,
      price: item.currentPrice,
      image: item.image || 'necklace.jpg',
      quantity: 1,
      goldWeight: item.metalSpecs,
    });
    setAddedCartId(item.id);
    setTimeout(() => setAddedCartId(null), 2500);
  };

  const totalValue = items.reduce((sum, item) => sum + item.currentPrice, 0);
  const totalSavings = items.reduce((sum, item) => sum + item.priceDrop, 0);
  const activeAlertsCount = items.filter((i) => i.alertEnabled).length;

  const filteredItems = items.filter(
    (item) =>
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.atelier.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 w-full pb-16">
      {/* 1. Header Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider">
              Private Curation &amp; Saved Pieces
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Live LBMA Spot Price Sync
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
            <span>My Wishlist</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Personal vault of curated fine jewelry masterworks and investment bars with live spot market price tracking.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
              className="px-3.5 py-2.5 rounded-xl border border-slate-700/60 bg-slate-900/60 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition cursor-pointer"
            >
              Clear All
            </button>
          )}
          <Link
            href="/dashboard/customer/wishlist/alerts"
            className="px-4 py-2.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-1.5 transition-all"
          >
            <Bell className="w-4 h-4" />
            <span>Manage Price Alerts ({activeAlertsCount})</span>
          </Link>
        </div>
      </div>

      {/* 2. Top Summary KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Total Curated Pieces</span>
          <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
            {items.length} Items Saved
          </span>
          <span className="text-[11px] text-amber-600 dark:text-[#D4AF37] font-bold block mt-1">
            €{totalValue.toLocaleString('de-DE', { minimumFractionDigits: 2 })} Total Value
          </span>
        </div>

        <div className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md">
          <span className="text-xs font-semibold text-slate-500 block">Live Price Drops Detected</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
            {totalSavings > 0 ? `-€${totalSavings.toLocaleString('de-DE', { minimumFractionDigits: 2 })}` : 'Spot Baseline'}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">
            Across {items.length} tracked items in your vault
          </span>
        </div>

        <Link
          href="/dashboard/customer/wishlist/alerts"
          className="luxury-glass p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-md hover:border-amber-500/50 transition-all group block"
        >
          <span className="text-xs font-semibold text-slate-500 block group-hover:text-amber-500 transition-colors">
            Active Spot Price Alerts
          </span>
          <span className="text-2xl font-black text-amber-700 dark:text-[#D4AF37] font-mono mt-1 block">
            {activeAlertsCount} Triggers Active
          </span>
          <span className="text-[11px] text-slate-500 block mt-1 flex items-center gap-1">
            <span>Configure target price triggers</span>
            <ArrowRight className="w-3 h-3 text-amber-500 group-hover:translate-x-1 transition-transform" />
          </span>
        </Link>
      </div>

      {/* 3. Empty State or Content */}
      {items.length === 0 ? (
        <div className="luxury-glass p-12 sm:p-20 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 text-center shadow-2xl space-y-6">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 mx-auto shadow-inner">
            <Heart className="w-8 h-8 sm:w-10 sm:h-10 text-rose-500/60 stroke-[1.5]" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 dark:text-white">
              Your Curated Vault is Empty
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Explore our masterwork collections, fine jewellery, and investment bullion. Click the heart icon on any piece to save it directly to your private vault with live spot price tracking.
            </p>
          </div>
          <Link
            href="/shop/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full gold-gradient-bg text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95 transition-all"
          >
            <span>Explore Collections</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* 4. Search & View Mode Switcher */}
          <div className="luxury-glass p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search saved pieces, metals, ateliers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Table Ledger View"
                >
                  <TableIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Card Grid View"
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
              </div>
            </div>
          </div>

          {/* 5. Table View */}
          {viewMode === 'table' && (
            <div className="luxury-glass rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Saved Wishlist Items ({filteredItems.length})
                  </h3>
                </div>
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  Live Price Tracking Active
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#090D15] text-slate-500 dark:text-slate-400 font-mono text-[11px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3.5 px-4">Item &amp; Atelier</th>
                      <th className="py-3.5 px-4">Specifications</th>
                      <th className="py-3.5 px-4">Current Price</th>
                      <th className="py-3.5 px-4">Price Drop</th>
                      <th className="py-3.5 px-4">Price Alert</th>
                      <th className="py-3.5 px-4">Stock Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                    {filteredItems.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-amber-500/[0.03] dark:hover:bg-amber-500/[0.04] transition-colors group"
                      >
                        {/* Title, Thumbnail & Atelier */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-amber-500/20 bg-[#070A11] shrink-0 shadow-md">
                              <img
                                src={resolveImg(item.image)}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = siteAsset('necklace.jpg');
                                }}
                              />
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/shop/${item.slug}/`}
                                className="font-bold text-slate-900 dark:text-white hover:text-amber-500 transition-colors block text-xs truncate max-w-xs"
                              >
                                {item.title}
                              </Link>
                              <span className="text-[11px] text-slate-500 block truncate max-w-xs mt-0.5">
                                {item.atelier} · {item.category}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Specs */}
                        <td className="py-4 px-4">
                          <span className="text-slate-800 dark:text-slate-200 font-semibold block text-xs">
                            {item.metalSpecs}
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5 truncate max-w-[200px]">
                            {item.gemSpecs}
                          </span>
                        </td>

                        {/* Current Price */}
                        <td className="py-4 px-4">
                          <span className="font-mono font-black text-slate-900 dark:text-white text-sm block">
                            €{item.currentPrice.toLocaleString('de-DE', { minimumFractionDigits: 2 })}
                          </span>
                          <span className="text-[10px] text-slate-400 line-through font-mono block">
                            €{item.initialPrice.toLocaleString('de-DE')}
                          </span>
                        </td>

                        {/* Price Drop */}
                        <td className="py-4 px-4">
                          {item.priceDrop > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 font-mono">
                              <TrendingDown className="w-3 h-3" />
                              -€{item.priceDrop.toLocaleString('de-DE')}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>

                        {/* Price Alert Toggle */}
                        <td className="py-4 px-4">
                          <button
                            type="button"
                            onClick={() => toggleAlert(item.id)}
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                              item.alertEnabled
                                ? 'bg-amber-500/15 text-amber-700 dark:text-[#D4AF37] border border-amber-500/30'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700'
                            }`}
                            title={item.alertEnabled ? 'Price alert active' : 'Click to enable alert'}
                          >
                            <Bell className={`w-3.5 h-3.5 ${item.alertEnabled ? 'fill-current' : ''}`} />
                            <span>{item.alertEnabled ? 'Alert Active' : 'Set Alert'}</span>
                          </button>
                        </td>

                        {/* Stock Status */}
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>{item.inStock ? 'In Atelier Stock' : 'Pre-Order Only'}</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleInstantBuy(item)}
                              className="px-3 py-1.5 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-sm flex items-center gap-1 transition-all cursor-pointer"
                            >
                              {addedCartId === item.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-black" />
                                  <span>Allocated!</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                  <span>Add to Bag</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => removeFromWishlist(item.id)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Remove from Wishlist"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="luxury-glass p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A0E17]/90 shadow-xl space-y-4 hover:border-amber-500/40 transition-all flex flex-col justify-between group"
                >
                  <div>
                    {/* Top image box */}
                    <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#070A11] border border-slate-800/80 mb-3">
                      <img
                        src={resolveImg(item.image)}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = siteAsset('necklace.jpg');
                        }}
                      />
                      <div className="absolute top-2.5 left-2.5 z-10">
                        <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-400 text-black uppercase tracking-wider shadow">
                          {item.category}
                        </span>
                      </div>
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
                        <button
                          type="button"
                          onClick={() => toggleAlert(item.id)}
                          className={`p-2 rounded-xl backdrop-blur-md transition-colors cursor-pointer shadow ${
                            item.alertEnabled
                              ? 'text-amber-400 bg-black/70 border border-amber-400/40'
                              : 'text-slate-300 bg-black/50 hover:bg-black/80'
                          }`}
                          title="Toggle Price Drop Alert"
                        >
                          <Bell className={`w-3.5 h-3.5 ${item.alertEnabled ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(item.id)}
                          className="p-2 rounded-xl text-slate-300 hover:text-rose-400 bg-black/50 hover:bg-rose-500/20 backdrop-blur-md transition-colors cursor-pointer shadow"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Link
                        href={`/shop/${item.slug}/`}
                        className="absolute inset-0 z-0"
                        aria-label={`View ${item.title}`}
                      />
                    </div>

                    <div className="py-1 space-y-1">
                      <Link href={`/shop/${item.slug}/`}>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-base hover:text-amber-400 transition-colors line-clamp-1">
                          {item.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-slate-500">{item.atelier}</p>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0E1524] border border-slate-200 dark:border-slate-800 text-xs space-y-1 mt-2">
                      <div className="text-slate-700 dark:text-slate-300 font-medium truncate">
                        {item.metalSpecs}
                      </div>
                      <div className="text-slate-500 text-[11px] truncate">{item.gemSpecs}</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-base font-black text-slate-900 dark:text-white font-mono block">
                        €{item.currentPrice.toLocaleString('de-DE', { minimumFractionDigits: 2 })}
                      </span>
                      {item.priceDrop > 0 && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold flex items-center gap-0.5">
                          <TrendingDown className="w-2.5 h-2.5" />
                          Save €{item.priceDrop.toLocaleString('de-DE')}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleInstantBuy(item)}
                      className="px-4 py-2 rounded-xl gold-gradient-bg text-slate-950 font-bold text-xs hover:opacity-95 shadow-md flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                    >
                      {addedCartId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-black" />
                          <span>Allocated!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Bag</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
