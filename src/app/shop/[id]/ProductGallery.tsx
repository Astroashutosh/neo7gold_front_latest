"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import {
  Camera,
  Video,
  Heart,
  Maximize2,
  X,
  RotateCcw,
  ShieldCheck,
  Award,
  Truck,
  ArrowRight,
  Play,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { useWishlist } from "../../context/WishlistContext";
import { siteAsset } from "../../site";

type ProductGalleryProps = {
  productId?: string;
  slug?: string;
  price?: number;
  sku?: string;
  images: string[];
  productName: string;
  availability: string;
  isTryOn?: boolean;
  cLiveEnabled?: boolean;
};

export default function ProductGallery({
  productId,
  slug,
  price,
  sku,
  images,
  productName,
  availability,
  isTryOn = false,
  cLiveEnabled = false,
}: ProductGalleryProps) {
  const [currentImage, setCurrentImage] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [is360Active, setIs360Active] = useState(false);
  const [processed360Src, setProcessed360Src] = useState<string | null>(null);
  const [useRadial360Mask, setUseRadial360Mask] = useState(false);
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const mainImgRef = useRef<HTMLImageElement>(null);
  const isHoveringRef = useRef(false);
  const mouseTargetRef = useRef({ rotY: 0, rotX: 0 });
  const currentRotRef = useRef({ rotY: 0, rotX: 0 });

  // 360° auto-rotation + mouse-direction control when 360° View is active
  useEffect(() => {
    const imgEl = mainImgRef.current;
    if (!is360Active) {
      if (imgEl) {
        imgEl.style.transform = "";
      }
      currentRotRef.current = { rotY: 0, rotX: 0 };
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isHoveringRef.current) {
        const lerp = Math.min(1, dt * 8);
        currentRotRef.current.rotY +=
          (mouseTargetRef.current.rotY - currentRotRef.current.rotY) * lerp;
        currentRotRef.current.rotX +=
          (mouseTargetRef.current.rotX - currentRotRef.current.rotX) * lerp;
      } else {
        currentRotRef.current.rotY = (currentRotRef.current.rotY + dt * 50) % 360;
        currentRotRef.current.rotX += (0 - currentRotRef.current.rotX) * Math.min(1, dt * 6);
      }

      if (mainImgRef.current) {
        mainImgRef.current.style.transform = `perspective(900px) rotateX(${currentRotRef.current.rotX.toFixed(
          2
        )}deg) rotateY(${currentRotRef.current.rotY.toFixed(2)}deg) scale(1.03)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [is360Active]);

  // Wishlist integration
  const { isInWishlist, toggleWishlist } = useWishlist();
  const itemIdentifier = slug || productId || productName;
  const inWishlist = isInWishlist(itemIdentifier);

  const handleToggleWishlist = () => {
    toggleWishlist({
      id: productId || "1",
      name: productName,
      slug: slug || "",
      sku: sku || "",
      price: price || 0,
      image: images?.[0] || "",
      availability,
    });
  };

  // Build multi-angle list without any fake "+images" overlay
  const safeThumbnails = useMemo(() => {
    const list: Array<{ url: string; label: string; isVideo?: boolean }> = [];
    const baseImages = Array.isArray(images) && images.length > 0 ? images : ["/placeholder.png"];

    // 1. Primary Image
    list.push({ url: baseImages[0], label: "Frontal Masterpiece" });

    // 2. Second Image or Macro Detail
    if (baseImages[1]) {
      list.push({ url: baseImages[1], label: "Macro Angle" });
    } else {
      list.push({ url: baseImages[0], label: "Macro Detail" });
    }

    // 3. Third Image or On-Model Preview
    if (baseImages[2]) {
      list.push({ url: baseImages[2], label: "Model Perspective" });
    } else {
      list.push({ url: siteAsset("/tryon/models/01-listing-hero.webp"), label: "Model Perspective" });
    }

    // 4. Fourth Image or Hallmark Assay Stamp
    if (baseImages[3]) {
      list.push({ url: baseImages[3], label: "Hallmark Stamp" });
    } else {
      list.push({ url: baseImages[0], label: "Hallmark Inspection" });
    }

    // 5. Video or 360 Turntable View
    list.push({
      url: baseImages[baseImages.length - 1] || baseImages[0],
      label: "360° Studio Video",
      isVideo: true,
    });

    return list;
  }, [images]);

  const activeSrc = safeThumbnails[currentImage]?.url || safeThumbnails[0]?.url;

  // Auto-remove solid light/white backgrounds in 360° mode (with radial feather fallback)
  useEffect(() => {
    let cancelled = false;
    setProcessed360Src(null);
    setUseRadial360Mask(false);

    if (!is360Active || !activeSrc) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const maxDim = 820;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 400) * scale));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setUseRadial360Mask(true);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const cornerCoords = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
        ];
        let transparentCorners = 0;
        let lightCorners = 0;
        let bgR = 0;
        let bgG = 0;
        let bgB = 0;

        for (const [cx, cy] of cornerCoords) {
          const idx = (Math.max(0, cy) * w + Math.max(0, cx)) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const a = data[idx + 3];
          if (a < 230) transparentCorners++;
          if (Math.min(r, g, b) > 195 && Math.max(r, g, b) - Math.min(r, g, b) < 40) {
            lightCorners++;
            bgR += r;
            bgG += g;
            bgB += b;
          }
        }

        // Already transparent PNG/WebP
        if (transparentCorners >= 3) {
          return;
        }

        // Not a light studio background (e.g. lifestyle/dark photo) -> use soft radial medallion
        if (lightCorners < 3) {
          setUseRadial360Mask(true);
          return;
        }

        bgR = Math.round(bgR / lightCorners);
        bgG = Math.round(bgG / lightCorners);
        bgB = Math.round(bgB / lightCorners);

        // Edge-connected BFS flood fill so interior white diamonds stay intact
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushIfBg = (x: number, y: number) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          const p = y * w + x;
          if (visited[p]) return;
          visited[p] = 1;
          const i = p * 4;
          const dist = Math.hypot(data[i] - bgR, data[i + 1] - bgG, data[i + 2] - bgB);
          if (dist < 62) {
            queue[tail++] = p;
          }
        };

        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          const i = p * 4;
          const dist = Math.hypot(data[i] - bgR, data[i + 1] - bgG, data[i + 2] - bgB);
          if (dist < 38) {
            data[i + 3] = 0;
          } else {
            // Soft anti-aliased edge feathering
            const alphaScale = (dist - 38) / (62 - 38);
            data[i + 3] = Math.round(data[i + 3] * Math.min(1, Math.max(0, alphaScale)));
          }

          const x = p % w;
          const y = (p - x) / w;
          pushIfBg(x + 1, y);
          pushIfBg(x - 1, y);
          pushIfBg(x, y + 1);
          pushIfBg(x, y - 1);
        }

        ctx.putImageData(imgData, 0, 0);
        if (!cancelled) {
          setProcessed360Src(canvas.toDataURL("image/png"));
        }
      } catch {
        // CORS-tainted external image -> fall back to soft radial mask
        if (!cancelled) {
          setUseRadial360Mask(true);
        }
      }
    };
    img.onerror = () => {
      if (!cancelled) setUseRadial360Mask(true);
    };
    img.src = activeSrc;

    return () => {
      cancelled = true;
    };
  }, [is360Active, activeSrc]);

  // Vertical scroll handlers for thumbnails
  const scrollThumbnails = (direction: "up" | "down") => {
    if (thumbnailsRef.current) {
      const scrollAmount = 80;
      thumbnailsRef.current.scrollBy({
        top: direction === "up" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const showTryOn = Boolean(isTryOn);
  const showVideoCall = Boolean(cLiveEnabled);
  const showBanner = showTryOn || showVideoCall;

  return (
    <div className="w-full space-y-4">
      {/* =========================================================================
          GALLERY TOP ROW: CLEAN SIDE-BY-SIDE (NO EXTRA NESTED OUTER BORDER)
      ========================================================================= */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch w-full">
        {/* VERTICAL THUMBNAIL RAIL (LEFT) - NO HORIZONTAL BOTTOM SCROLLBAR */}
        <div className="flex sm:flex-col items-center justify-between gap-1 order-2 sm:order-1 sm:w-[76px] shrink-0">
          {/* UP ARROW SCROLL BUTTON */}
          <button
            type="button"
            onClick={() => scrollThumbnails("up")}
            aria-label="Scroll thumbnails up"
            className="hidden sm:flex w-full py-1 items-center justify-center text-slate-400 hover:text-amber-400 hover:bg-slate-900/60 rounded-md transition cursor-pointer"
          >
            <ChevronUp size={16} />
          </button>

          {/* SCROLLABLE THUMBNAILS LIST (PURE VERTICAL, ZERO HORIZONTAL SCROLLBAR) */}
          <div
            ref={thumbnailsRef}
            className="flex sm:flex-col gap-2.5 overflow-y-auto overflow-x-hidden sm:max-h-[500px] scroll-smooth py-0.5 no-scrollbar"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {safeThumbnails.map((item, index) => {
              const isSelected = index === currentImage;

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => setCurrentImage(index)}
                  aria-label={`Select angle ${index + 1}`}
                  className={`relative w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden border transition-all duration-200 cursor-pointer shrink-0 bg-[#080B12] group ${
                    isSelected
                      ? "border-amber-400 ring-2 ring-amber-400/50 shadow-lg shadow-amber-500/10 scale-[1.02]"
                      : "border-slate-800 hover:border-slate-600 opacity-80 hover:opacity-100"
                  }`}
                >
                  <img
                    src={item.url}
                    alt={`${productName} thumbnail ${index + 1}`}
                    className="w-full h-full object-cover transition duration-300 group-hover:scale-110"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = safeThumbnails[0]?.url || "/placeholder.png";
                    }}
                  />

                  {/* Video Play Button on 5th Thumbnail */}
                  {item.isVideo && (
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <div className="w-6 h-6 rounded-full bg-black/80 border border-white/40 text-white flex items-center justify-center shadow">
                        <Play size={10} className="fill-white ml-0.5" />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* DOWN ARROW SCROLL BUTTON */}
          <button
            type="button"
            onClick={() => scrollThumbnails("down")}
            aria-label="Scroll thumbnails down"
            className="hidden sm:flex w-full py-1 items-center justify-center text-slate-400 hover:text-amber-400 hover:bg-slate-900/60 rounded-md transition cursor-pointer"
          >
            <ChevronDown size={16} />
          </button>
        </div>

        {/* =========================================================================
            MAIN LUXURY DISPLAY PREVIEW: FULL-FIT BOX (EXACT LIKE REFERENCE SCREENSHOT)
        ========================================================================= */}
        <div
          ref={stageRef}
          onMouseEnter={() => {
            if (is360Active) isHoveringRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveringRef.current = false;
          }}
          onMouseMove={(e) => {
            if (!is360Active || !stageRef.current) return;
            const rect = stageRef.current.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 .. 0.5
            const ny = (e.clientY - rect.top) / rect.height - 0.5; // -0.5 .. 0.5
            mouseTargetRef.current = {
              rotY: nx * 360,
              rotX: -ny * 24,
            };
          }}
          className="relative flex-1 rounded-2xl overflow-hidden border border-slate-800/90 hover:border-amber-500/40 shadow-2xl flex items-center justify-center order-1 sm:order-2 group select-none transition-colors"
          style={{
            aspectRatio: "1 / 1",
            maxHeight: "520px",
            minHeight: "380px",
            background:
              "radial-gradient(circle at center, rgba(30, 42, 65, 0.45) 0%, rgba(7, 9, 15, 0.98) 100%), #07090F",
          }}
        >
          {/* Subtle vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25 pointer-events-none" />

          {/* FULL-FIT MAIN PRODUCT IMAGE */}
          <img
            ref={mainImgRef}
            id="mainProductImage"
            src={is360Active && processed360Src ? processed360Src : activeSrc}
            alt={productName}
            style={
              is360Active && useRadial360Mask
                ? {
                    WebkitMaskImage:
                      "radial-gradient(circle, rgba(0,0,0,1) 52%, rgba(0,0,0,0) 92%)",
                    maskImage:
                      "radial-gradient(circle, rgba(0,0,0,1) 52%, rgba(0,0,0,0) 92%)",
                  }
                : undefined
            }
            className={`w-full h-full ${
              is360Active
                ? "object-contain p-4 will-change-transform"
                : "object-cover transition-transform duration-700 group-hover:scale-105"
            }`}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/placeholder.png";
            }}
          />

          {/* TOP RIGHT: TRY ON LINK + FLOATING WISHLIST HEART (REFERENCE) */}
          <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
            {/* TRY ON LINK ON IMAGE (IF SUPPORTED IN DB) */}
            {showTryOn && (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("neos:open-tryon"));
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0A0E18]/85 hover:bg-[#0A0E18] backdrop-blur-md border border-amber-500/50 hover:border-amber-400 text-amber-300 hover:text-amber-200 text-xs font-bold shadow-lg transition hover:scale-105 active:scale-95 cursor-pointer"
                title="Launch Virtual AR Try-On Studio"
              >
                <Camera size={13} className="text-amber-400" />
                <span>Try On</span>
              </button>
            )}

            {/* WISHLIST HEART BUTTON */}
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={inWishlist ? "Remove from Wishlist" : "Save to Wishlist"}
              title={inWishlist ? "Saved in Wishlist" : "Save to Wishlist"}
              className="w-10 h-10 rounded-full bg-[#0A0E18]/80 hover:bg-[#0A0E18] backdrop-blur-md border border-slate-700 hover:border-amber-400 flex items-center justify-center text-white transition-all shadow-lg hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Heart
                size={18}
                className={inWishlist ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-white"}
              />
            </button>
          </div>

          {/* BOTTOM LEFT: 360° INTERACTIVE VIEW TOGGLE */}
          <button
            type="button"
            onClick={() => setIs360Active((prev) => !prev)}
            aria-pressed={is360Active}
            className={`absolute bottom-4 left-4 z-10 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full backdrop-blur-md border text-xs font-semibold shadow-lg transition cursor-pointer ${
              is360Active
                ? "bg-[#D4AF37] border-[#F3DE8A] text-slate-950"
                : "bg-[#0A0E18]/85 hover:bg-[#0A0E18] border-slate-700 hover:border-amber-400 text-slate-200 hover:text-amber-300"
            }`}
          >
            <RotateCcw
              size={13}
              className={is360Active ? "text-slate-950 animate-spin" : "text-amber-400"}
            />
            <span>{is360Active ? "360° Active" : "360° View"}</span>
          </button>

          {/* BOTTOM RIGHT: FULLSCREEN EXPAND ICON */}
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            aria-label="View Fullscreen"
            title="Expand Fullscreen"
            className="absolute bottom-4 right-4 z-10 w-9 h-9 rounded-lg bg-[#0A0E18]/80 hover:bg-[#0A0E18] backdrop-blur-md border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-amber-300 flex items-center justify-center transition shadow-lg cursor-pointer"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>

      {/* =========================================================================
          4-GRID TRUST & REASSURANCE BADGES ROW
      ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0A0E17]/95 border border-slate-800/80 shadow-md">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <ShieldCheck size={16} />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-white text-[11px] sm:text-xs">Certified</div>
            <div className="font-bold text-white text-[11px] sm:text-xs">Jewellery</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0A0E17]/95 border border-slate-800/80 shadow-md">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <Award size={16} />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-white text-[11px] sm:text-xs">Lifetime</div>
            <div className="font-bold text-white text-[11px] sm:text-xs">Warranty</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0A0E17]/95 border border-slate-800/80 shadow-md">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <Truck size={16} />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-white text-[11px] sm:text-xs">Free &amp; Secure</div>
            <div className="font-bold text-white text-[11px] sm:text-xs">Shipping</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0A0E17]/95 border border-slate-800/80 shadow-md">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <RotateCcw size={16} />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-white text-[11px] sm:text-xs">Easy Returns</div>
            <div className="text-[10px] text-slate-400">within 30 Days</div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          DUAL EXPERIENTIAL BANNER (SHOWN BASED ON PRODUCT TABLE is_try_on & c_live_enabled)
      ========================================================================= */}
      {showBanner && (
        <div className={`relative grid gap-3 pt-1 ${showTryOn && showVideoCall ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
          {/* CARD 1: VIRTUAL AR TRY-ON */}
          {showTryOn && (
            <div
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("neos:open-tryon"));
                }
              }}
              className="group relative h-40 rounded-2xl overflow-hidden border border-slate-800 hover:border-amber-500/50 transition-all duration-300 shadow-xl cursor-pointer bg-[#0A0E17]"
            >
              <img
                src={siteAsset("tryon_placeholder.png")}
                alt="Virtual Try-On Experience"
                className="w-full h-full object-cover object-center transition duration-700 group-hover:scale-105"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    siteAsset("/tryon/models/01-listing-hero.webp");
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute bottom-3 right-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/85 hover:bg-black text-white text-xs font-bold border border-white/20 shadow-lg group-hover:border-amber-400 transition">
                  <Camera size={13} className="text-amber-400" />
                  <span>Try On (AR)</span>
                  <ArrowRight size={13} className="text-slate-300 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          )}

          {/* CENTRAL "OR" CIRCULAR BADGE (ONLY IF BOTH FEATURES ARE ENABLED) */}
          {showTryOn && showVideoCall && (
            <div className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#080B12] border border-slate-700 shadow-xl items-center justify-center text-[10px] font-black uppercase text-slate-300 tracking-wider">
              OR
            </div>
          )}

          {/* CARD 2: LIVE VIDEO CALL CONSULTATION */}
          {showVideoCall && (
            <div
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("neos:open-live-consultation"));
                }
              }}
              className="group relative h-40 rounded-2xl overflow-hidden border border-slate-800 hover:border-amber-500/50 transition-all duration-300 shadow-xl cursor-pointer bg-[#0A0E17]"
            >
              <img
                src={siteAsset("videocall_placeholder.png")}
                alt="Live Video Consultation"
                className="w-full h-full object-cover object-center transition duration-700 group-hover:scale-105"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    siteAsset("/tryon/models/model.jpg");
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute bottom-3 right-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/85 hover:bg-black text-white text-xs font-bold border border-white/20 shadow-lg group-hover:border-amber-400 transition">
                  <Video size={13} className="text-amber-400" />
                  <span>See Live in Video Call</span>
                  <ArrowRight size={13} className="text-slate-300 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FULLSCREEN IMAGE MODAL */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-[999999] bg-black/95 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsFullscreen(false)}
        >
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X size={22} />
          </button>
          <img
            src={activeSrc}
            alt={productName}
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
