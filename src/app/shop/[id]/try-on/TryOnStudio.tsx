"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  CameraOff,
  Check,
  Download,
  ImagePlus,
  Loader2,
  RotateCcw,
  ScanLine,
  Share2,
  Sparkles,
  SwitchCamera,
  Video,
  X,
  ShoppingBag,
  Lock,
  ChevronDown,
  Heart,
} from "lucide-react";
import { useCart } from "../../../context/CartContext";
import { useWishlist } from "../../../context/WishlistContext";
import { useCustomerAuth } from "../../../context/CustomerAuthContext";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  products as fallbackProducts,
  type Product,
} from "../../data/products";
import {
  getTryOnBasePath,
  getTryOnAssetForProduct,
  HAND_IMAGE,
  MODEL_IMAGE,
  usesHandModel,
  type TryOnAsset,
  type TryOnType,
} from "../../data/tryon";
import { analyzeHandPhoto } from "./lib/hand-analysis";
import {
  analyzeSource,
  disposeTasks,
  ensureTasks,
  type AnalysisResult,
  type Landmark,
  type TaskKey,
} from "./lib/mediapipe";
import { getFitForAsset, type TryOnFit } from "./lib/placement";
import { adaptiveSmoothValue } from "./lib/smoother";
import {
  clearCanvas,
  getCanvasMapping,
  getObjectFitInfo,
  renderTryOnFrameMulti,
  type RenderItem,
} from "./lib/render";

import "./tryon.css";

type Mode = "model" | "camera" | "photo";
type AiState = "loading" | "ready" | "error";
type CameraState = "idle" | "starting" | "live" | "error";
type PlacementState = "none" | "tracked" | "manual";
type ScanState = "off" | "on";

type Summary = {
  face: boolean;
  hands: number;
  pose: boolean;
};

const EMPTY_SUMMARY: Summary = { face: false, hands: 0, pose: false };

const CATEGORY_COPY: Record<TryOnType, string> = {
  necklace: "Necklace",
  earrings: "Earrings",
  ring: "Ring",
  bracelet: "Bracelet",
};

function keysForCategory(
  type: TryOnType,
  allEntries: Array<{ asset: { type: TryOnType } }> = []
): TaskKey[] {
  const types = new Set<TryOnType>();
  types.add(type);
  for (const e of allEntries) {
    if (e?.asset?.type) types.add(e.asset.type);
  }

  const tasks = new Set<TaskKey>();
  if (types.has("ring") || types.has("bracelet")) {
    tasks.add("hand");
  }
  if (types.has("earrings")) {
    tasks.add("face");
  }
  if (types.has("necklace")) {
    tasks.add("pose");
    tasks.add("face");
  }

  return Array.from(tasks);
}

function keysForGroup(group: "model" | "hand"): TaskKey[] {
  return group === "hand" ? ["hand"] : ["face", "pose"];
}

function describeResult(result: AnalysisResult, group: "model" | "hand") {
  if (group === "hand") {
    return result.handsDetected > 0
      ? "AI hand tracking is live — the piece follows your wrist in real time."
      : "Show your hand to the AI camera — tracking will follow your wrist.";
  }

  if (result.faceDetected && result.poseDetected) {
    return "AI tracking is live — face and pose are guiding the piece.";
  }

  if (result.faceDetected) {
    return "Face detected — step back so shoulders are visible for accurate placement.";
  }

  return "Move into the frame so AI can place the piece accurately.";
}

function cameraErrorMessage(error: unknown): string {
  const name =
    typeof error === "object" && error && "name" in error
      ? String((error as { name?: string }).name)
      : "";

  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera permission was blocked. Allow camera access in your browser settings, then try again.";
  }

  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found on this device. You can still explore every piece in Model mode.";
  }

  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The camera is busy in another app. Close other camera apps and try again.";
  }

  if (name === "OverconstrainedError") {
    return "This camera does not support the requested view. Try flipping the camera.";
  }

  return "The camera could not start. Check your browser permissions and try again.";
}

function trackingChipLabel(value: number, singular: string) {
  return `${value} ${singular}${value === 1 ? "" : "s"}`;
}


type CameraStabilizerState = {
  smoothed: AnalysisResult | null;
  lastGoodAt: number;
};

const CAMERA_STALE_MS = 240;
const CAMERA_ANALYSIS_MAX_DIM = 640;

function emptyCameraResult(): AnalysisResult {
  return {
    faceLandmarks: null,
    handLandmarks: [],
    poseLandmarks: null,
    faceDetected: false,
    handsDetected: 0,
    poseDetected: false,
  };
}

function smoothNumber(
  previous: number | undefined,
  current: number,
  alpha: number,
  deadzone = 0.0009
): number {
  const base = Number.isFinite(previous) ? Number(previous) : current;
  const delta = current - base;

  if (Math.abs(delta) < deadzone) return base;

  return base + delta * alpha;
}

function cloneLandmark(point: Landmark): Landmark {
  return { ...point };
}

function smoothPoint(previous: Landmark | undefined, current: Landmark): Landmark {
  const prevX = Number.isFinite(previous?.x) ? Number(previous?.x) : current.x;
  const prevY = Number.isFinite(previous?.y) ? Number(previous?.y) : current.y;
  const movement = Math.hypot(current.x - prevX, current.y - prevY);

  return {
    x: adaptiveSmoothValue(previous?.x, current.x, movement),
    y: adaptiveSmoothValue(previous?.y, current.y, movement),
    z: current.z ?? previous?.z,
    visibility: current.visibility ?? previous?.visibility,
  };
}

function cloneLandmarks(points: Landmark[]): Landmark[] {
  return points.map(cloneLandmark);
}

function smoothLandmarkList(
  previous: Landmark[] | null | undefined,
  current: Landmark[] | null | undefined
): Landmark[] | null {
  if (!current) return null;
  if (!previous || previous.length !== current.length) {
    return cloneLandmarks(current);
  }

  return current.map((point, index) => smoothPoint(previous[index], point));
}

function cloneHand(hand: Landmark[]): Landmark[] {
  return cloneLandmarks(hand);
}

function handKeyDistance(a: Landmark[], b: Landmark[]): number {
  const indices = [0, 5, 9, 17];
  let total = 0;

  for (const index of indices) {
    const pa = a[index];
    const pb = b[index];
    if (!pa || !pb) continue;
    total += Math.hypot(pa.x - pb.x, pa.y - pb.y);
  }

  return total / indices.length;
}

function smoothHandLandmarks(
  previousHands: Landmark[][],
  currentHands: Landmark[][]
): Landmark[][] {
  if (!currentHands.length) return [];

  const usedPrevious = new Set<number>();

  return currentHands.map((hand) => {
    let bestIndex = -1;
    let bestDistance = 0.08;

    for (let index = 0; index < previousHands.length; index++) {
      if (usedPrevious.has(index)) continue;

      const distance = handKeyDistance(hand, previousHands[index]);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }

    if (bestIndex < 0) return cloneHand(hand);

    usedPrevious.add(bestIndex);

    const previous = previousHands[bestIndex];

    return hand.map((point, index) =>
      smoothPoint(previous[index], point)
    );
  });
}

function stabilizeCameraResult(
  raw: AnalysisResult,
  state: CameraStabilizerState,
  group: "model" | "hand"
): { result: AnalysisResult; state: CameraStabilizerState } {
  const now =
    typeof performance !== "undefined" ? performance.now() : Date.now();
  const detected =
    group === "hand"
      ? raw.handsDetected > 0
      : raw.faceDetected || raw.poseDetected;

  if (!detected) {
    if (state.smoothed && now - state.lastGoodAt < CAMERA_STALE_MS) {
      return { result: state.smoothed, state };
    }

    return {
      result: emptyCameraResult(),
      state: { smoothed: null, lastGoodAt: 0 },
    };
  }

  const smoothed: AnalysisResult = {
    faceLandmarks: smoothLandmarkList(
      state.smoothed?.faceLandmarks,
      raw.faceLandmarks
    ),
    handLandmarks: smoothHandLandmarks(
      state.smoothed?.handLandmarks ?? [],
      raw.handLandmarks
    ),
    poseLandmarks: smoothLandmarkList(
      state.smoothed?.poseLandmarks,
      raw.poseLandmarks
    ),
    faceDetected: raw.faceDetected,
    handsDetected: raw.handsDetected,
    poseDetected: raw.poseDetected,
  };

  return {
    result: smoothed,
    state: { smoothed, lastGoodAt: now },
  };
}

function getLiveAnalysisSource(
  video: HTMLVideoElement,
  canvasRef: { current: HTMLCanvasElement | null }
): HTMLVideoElement | HTMLCanvasElement {
  const width = video.videoWidth;
  const height = video.videoHeight;

  if (!width || !height) return video;

  const scale = Math.min(1, CAMERA_ANALYSIS_MAX_DIM / Math.max(width, height));
  if (scale >= 0.999) return video;

  let canvas = canvasRef.current;

  if (!canvas) {
    canvas = document.createElement("canvas");
    canvasRef.current = canvas;
  }

  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return video;

  ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

  return canvas;
}

const PHOTO_MAX_DIM = 2048;

async function createOrientedPhotoUrl(file: File): Promise<string> {
  const fallback = () => URL.createObjectURL(file);

  try {
    if (typeof createImageBitmap === "undefined") return fallback();

    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    } as any);

    const scale = Math.min(
      1,
      PHOTO_MAX_DIM / Math.max(bitmap.width, bitmap.height)
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return fallback();
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, 0.92)
    );

    return blob ? URL.createObjectURL(blob) : fallback();
  } catch {
    return fallback();
  }
}

function resolveModelUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  const base = getTryOnBasePath();
  const filename = url.split("/").pop() || "";
  const localModels = [
    "model.jpg",
    "model2.jpg",
    "model3.jpg",
    "hand-display.png",
    "hand.jpg",
    "01-listing-hero.webp",
    "Pendant1.png",
    "Pendant2.png",
    "bracelet.png",
    "bracelet1.png",
    "bracelet2.png",
  ];
  if (localModels.includes(filename)) {
    return `${base}/models/${filename}`;
  }
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  return `${apiBase}${cleanPath}`;
}

const DEFAULT_PORTRAIT_MODELS = [
  {
    id: "storage-model-1",
    name: "Model 1",
    gender: "female",
    image_url: "/models/model.jpg",
    thumbnail_url: "/models/model.jpg",
  },
  {
    id: "storage-model-2",
    name: "Model 2",
    gender: "female",
    image_url: "/models/model2.jpg",
    thumbnail_url: "/models/model2.jpg",
  },
  {
    id: "storage-model-3",
    name: "Model 3",
    gender: "female",
    image_url: "/models/model3.jpg",
    thumbnail_url: "/models/model3.jpg",
  },
];

function TryOnStudioInner({
  product,
  initialAsset,
  catalog,
  onClose,
  isModal,
}: {
  product: Product;
  initialAsset: TryOnAsset;
  catalog?: Product[];
  onClose?: () => void;
  isModal?: boolean;
}) {
  const catalogEntries = useMemo(
    () =>
      (catalog && catalog.length ? catalog : fallbackProducts)
        .map((item) => ({
          product: item,
          asset: getTryOnAssetForProduct(item),
        }))
        .filter(
          (entry): entry is { product: Product; asset: TryOnAsset } =>
            Boolean(entry.asset)
        ),
    [catalog]
  );

  // One selected product ID per category — null means nothing selected for that category.
  // The initial product fills its own category slot.
  const initialEntry = catalogEntries.find((e) => e.product.id === product.id);
  const initialType = initialEntry?.asset.type ?? initialAsset?.type ?? "necklace";

  const [selRing, setSelRing] = useState<string | null>(initialType === "ring" ? product.id : null);
  const [selBracelet, setSelBracelet] = useState<string | null>(initialType === "bracelet" ? product.id : null);
  const [selNecklace, setSelNecklace] = useState<string | null>(initialType === "necklace" ? product.id : null);
  const [selEarrings, setSelEarrings] = useState<string | null>(initialType === "earrings" ? product.id : null);

  // The "primary" product drives the tracking group, status messages, and piece card.
  const [primaryId, setPrimaryId] = useState(product.id);
  const [switcherFilter, setSwitcherFilter] = useState<"all" | TryOnType>("all");
  const [showSimilarDrawer, setShowSimilarDrawer] = useState(false);
  const [similarCategory, setSimilarCategory] = useState<"all" | TryOnType>("all");
  const [scanState, setScanState] = useState<ScanState>("off");
  const [scanPos, setScanPos] = useState(50);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const scanDragging = useRef(false);
  const [mode, setMode] = useState<Mode>("model");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoState, setPhotoState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoDrag, setPhotoDrag] = useState(false);
  const [size, setSize] = useState(100);
  const [vertical, setVertical] = useState(0);
  const [horizontal, setHorizontal] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [assetLoaded, setAssetLoaded] = useState(false);
  const [assetFailed, setAssetFailed] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [handReady, setHandReady] = useState(false);
  const [aiState, setAiState] = useState<AiState>("loading");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);
  const [placement, setPlacement] = useState<PlacementState>("none");
  const [statusMessage, setStatusMessage] = useState(
    "Preparing your AI jewellery try-on…"
  );
  const [bagSuccess, setBagSuccess] = useState(false);
  const { addToCart, cartCount } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useCustomerAuth();

  // All currently selected entries across all categories.
  const allSelectedEntries = useMemo(() => {
    const ids = [selRing, selBracelet, selNecklace, selEarrings].filter(Boolean) as string[];
    return ids
      .map((id) => catalogEntries.find((e) => e.product.id === id))
      .filter((e): e is typeof catalogEntries[number] => Boolean(e));
  }, [selRing, selBracelet, selNecklace, selEarrings]);

  const primaryEntry = useMemo(
    () =>
      catalogEntries.find((e) => e.product.id === primaryId) ?? {
        product,
        asset: initialAsset,
      },
    [initialAsset, product, primaryId]
  );

  const selectedProduct = primaryEntry.product;
  const asset = primaryEntry.asset;
  const base = getTryOnBasePath();
  const assetUrl = (src: string) => {
    if (!src) return "";
    if (src.startsWith("data:") || src.startsWith("blob:")) return src;
    const filename = src.split("/").pop();
    if (filename && (src.includes("/tryon/2d/") || src.includes("storage/tryon/2d/"))) {
      return `${base}/2d/${filename}`;
    }
    return /^https?:\/\//.test(src) ? src : `${base}${src}`;
  };
  const isCorsAsset = (src: string) =>
    /^https?:\/\//.test(src) && !/localhost|127\.0\.0\.1/.test(src);
  // Split selected entries by which source image they need.
  // Hand items (ring/bracelet) render on the hand photo.
  // Face items (necklace/earrings) render on the model photo.
  const handEntries = useMemo(
    () => allSelectedEntries.filter((e) => usesHandModel(e.asset.type)),
    [allSelectedEntries]
  );
  const faceEntries = useMemo(
    () => allSelectedEntries.filter((e) => !usesHandModel(e.asset.type)),
    [allSelectedEntries]
  );

  // group drives which MediaPipe tasks to load and which tracking UI to show.
  // It follows the primary product.
  const group: "model" | "hand" = usesHandModel(asset.type) ? "hand" : "model";

  // Dynamic MirrAR-style studio models (from Product API or pre-calibrated default personas, max 3)
  const apiModels = (selectedProduct as any)?.tryOnModels || (product as any)?.tryOnModels || [];
  const studioModels = useMemo(() => {
    if (Array.isArray(apiModels) && apiModels.length > 0) {
      // 1. Match active models appropriate for the current category group (neck/portrait vs hand)
      const matchingActive = apiModels.filter((m: any) => {
        if (!m || m.is_active === false) return false;
        if (group === "model") return m.category !== "ring" && m.category !== "bracelet";
        if (group === "hand") return m.category === "ring" || m.category === "bracelet";
        return true;
      });
      if (matchingActive.length > 0) return matchingActive.slice(0, 3);

      // 2. If none active, check for matching category models
      const matchingCategory = apiModels.filter((m: any) => {
        if (!m) return false;
        if (group === "model") return m.category === "necklace" || m.category === "earrings";
        if (group === "hand") return m.category === "ring" || m.category === "bracelet";
        return false;
      });
      if (matchingCategory.length > 0) return matchingCategory.slice(0, 3);
    }
    return DEFAULT_PORTRAIT_MODELS.slice(0, 3);
  }, [apiModels, group]);

  const [activeModelIndex, setActiveModelIndex] = useState(0);
  const activeModel = studioModels[activeModelIndex] || studioModels[0];
  const fit = useMemo<TryOnFit>(() => getFitForAsset(asset), [asset]);
  void fit;
  const mirrored = facing === "user";

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);   // face/model overlay
  const handCanvasRef = useRef<HTMLCanvasElement>(null); // hand overlay
  const videoRef = useRef<HTMLVideoElement>(null);
  const modelImgRef = useRef<HTMLImageElement>(null);
  const handImgRef = useRef<HTMLImageElement>(null);
  const photoImgRef = useRef<HTMLImageElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const photoRequestRef = useRef(0);
  const photoResultRef = useRef<AnalysisResult | null>(null);
  const photoResultGroupRef = useRef<"model" | "hand" | null>(null);
  const photoUrlRef = useRef<string | null>(null);
  const assetImgRefsMap = useRef<Map<string, HTMLImageElement>>(new Map());
  const assetLoadedMap = useRef<Map<string, boolean>>(new Map());

  const streamRef = useRef<MediaStream | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const currentAssetTypeRef = useRef<TryOnType>(asset.type);
  const currentEntriesRef = useRef(allSelectedEntries);
  const cameraRequestRef = useRef(0);
  const startingRef = useRef(false);
  const mountedRef = useRef(false);
  const resultRef = useRef<AnalysisResult | null>(null);
  const summaryKeyRef = useRef("");
  const placementRef = useRef<PlacementState>("none");
  const modeRef = useRef<Mode>("model");
  const groupRef = useRef<"model" | "hand">("model");
  const aiReadyRef = useRef(false);
  const cameraAnalysisCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStabilizerRef = useRef<CameraStabilizerState>({
    smoothed: null,
    lastGoodAt: 0,
  });

  const settingsRef = useRef<{
    handEntries: typeof handEntries;
    faceEntries: typeof faceEntries;
    size: number;
    vertical: number;
    horizontal: number;
    rotation: number;
    group: "model" | "hand";
  }>({
    handEntries,
    faceEntries,
    size,
    vertical,
    horizontal,
    rotation,
    group,
  });

  settingsRef.current = {
    handEntries,
    faceEntries,
    size,
    vertical,
    horizontal,
    rotation,
    group,
  };
  modeRef.current = mode;
  groupRef.current = group;
  photoUrlRef.current = photoUrl;
  currentAssetTypeRef.current = asset.type;
  currentEntriesRef.current = allSelectedEntries;

  const currentBaseReady = group === "hand" ? handReady : modelReady;

  const publishResult = useCallback(
    (result: AnalysisResult, target: "model" | "hand") => {
      resultRef.current = result;

      const key = `${target}-${result.faceDetected}-${result.handsDetected}-${result.poseDetected}`;

      if (key === summaryKeyRef.current) return;

      summaryKeyRef.current = key;
      setSummary({
        face: result.faceDetected,
        hands: result.handsDetected,
        pose: result.poseDetected,
      });
      setStatusMessage(describeResult(result, target));
    },
    []
  );

  const paint = useCallback(() => {
    if (!mountedRef.current) return;

    const stage = stageRef.current;
    const cur = settingsRef.current;
    if (!stage) return;

    const cameraMode = modeRef.current === "camera";
    const photoMode = modeRef.current === "photo";
    const singleCanvas = cameraMode || photoMode;

    const toItems = (entries: typeof handEntries): RenderItem[] =>
      entries
        .map((entry): RenderItem | null => {
          const img = assetImgRefsMap.current.get(entry.asset.id) ?? null;
          if (!img?.complete || !img.naturalWidth) return null;
          return {
            asset: entry.asset,
            fit: getFitForAsset(entry.asset),
            image: img,
            size: cur.size,
            verticalPosition: cur.vertical,
            horizontalPosition: cur.horizontal,
            rotationOffset: cur.rotation,
            productName: entry.product.name,
          } satisfies RenderItem;
        })
        .filter((x): x is RenderItem => x !== null);

    // --- Face/model canvas ---
    const faceCanvas = canvasRef.current;
    const faceSource = cameraMode
      ? videoRef.current
      : photoMode
        ? photoImgRef.current
        : modelImgRef.current;
    const faceItems = singleCanvas
      ? toItems([...cur.handEntries, ...cur.faceEntries]) // camera/photo: one canvas for all
      : toItems(cur.faceEntries);

    const photoHasResult =
      photoMode &&
      photoResultRef.current &&
      photoResultGroupRef.current === cur.group;
    const allowFallback = cameraMode
      ? false
      : photoMode
        ? !photoHasResult
        : true;

    let outcome = renderTryOnFrameMulti(
      faceCanvas,
      stage,
      faceSource,
      resultRef.current,
      faceItems,
      allowFallback,
      cameraMode ? { liveCamera: true } : undefined
    );

    // --- Hand canvas (model mode only) ---
    const handCanvas = handCanvasRef.current;
    if (!singleCanvas) {
      const handItems = toItems(cur.handEntries);
      const handOutcome = renderTryOnFrameMulti(
        handCanvas,
        stage,
        handImgRef.current,
        resultRef.current,
        handItems,
        true,
        undefined
      );
      if (handOutcome.drawn) outcome = handOutcome;
    } else if (handCanvas) {
      // clear hand canvas in camera/photo mode — the main canvas draws everything
      const ctx = handCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, handCanvas.width, handCanvas.height);
    }

    const next: PlacementState = outcome.drawn
      ? outcome.usedFallback ? "manual" : "tracked"
      : "none";

    if (next !== placementRef.current) {
      placementRef.current = next;
      setPlacement(next);
    }
  }, []);

  const analyzeUploadedPhoto = useCallback(async () => {
    if (modeRef.current !== "photo" || !photoUrlRef.current) return;

    const img = photoImgRef.current;
    if (!img?.complete || !img.naturalWidth) {
      return;
    }

    const request = ++photoRequestRef.current;
    const target = groupRef.current;

    setPhotoState("loading");
    setPhotoError(null);
    setPhotoBusy(true);
    setStatusMessage("Analysing your photo with AI…");

    try {
      const result =
        target === "hand"
          ? await analyzeHandPhoto(img)
          : await analyzeSource(img, keysForGroup("model"));

      if (
        request !== photoRequestRef.current ||
        modeRef.current !== "photo" ||
        photoImgRef.current !== img
      ) {
        return;
      }

      if (!result) throw new Error("No analysis result");

      photoResultRef.current = result;
      photoResultGroupRef.current = target;
      publishResult(result, target);

      const detected =
        target === "hand"
          ? result.handsDetected > 0
          : result.faceDetected || result.poseDetected;

      setPhotoState("ready");
      setStatusMessage(
        detected
          ? "Your photo is fitted — use the controls for fine adjustments."
          : "No hand or face landmarks found — use the fit controls to place the piece."
      );
      paint();
    } catch (error) {
      if (request !== photoRequestRef.current) return;

      console.error("Try-on: uploaded photo analysis failed.", error);
      photoResultRef.current = null;
      photoResultGroupRef.current = null;
      setPhotoState("error");
      setPhotoError(
        "We couldn't detect enough detail in that photo. Try a clearer hand or wrist image, or use the fit controls."
      );
      setStatusMessage(
        "Photo analysis failed — use the fit controls to place the piece."
      );
      paint();
    } finally {
      if (request === photoRequestRef.current) setPhotoBusy(false);
    }
  }, [paint, publishResult]);

  // Keep the overlay crisp when the stage changes shape.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => paint())
        : null;

    observer?.observe(stage);
    window.addEventListener("resize", paint);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", paint);
    };
  }, [paint]);



  // Track loaded state for the primary asset (drives the loading spinner).
  useEffect(() => {
    setAssetLoaded(false);
    const img = assetImgRefsMap.current.get(asset.id);
    if (img?.complete && img.naturalWidth) setAssetLoaded(true);
  }, [asset.id]);

  // The bundled portrait/hand photos may already be cached before React
  // attaches onLoad, so check them once on mount as well.
  useEffect(() => {
    if (modelImgRef.current?.complete && modelImgRef.current.naturalWidth) {
      setModelReady(true);
    }

    if (handImgRef.current?.complete && handImgRef.current.naturalWidth) {
      setHandReady(true);
    }
  }, []);

  // Load only the MediaPipe models required by the selected category.
  useEffect(() => {
    let cancelled = false;

    aiReadyRef.current = false;
    setAiState("loading");

    const tasksToLoad = keysForCategory(asset.type, allSelectedEntries);

    ensureTasks(tasksToLoad)
      .then(() => {
        if (cancelled) return;

        aiReadyRef.current = true;
        setAiState("ready");
        setStatusMessage(
          tasksToLoad.includes("hand")
            ? "Hand tracking is ready."
            : tasksToLoad.includes("pose")
              ? "Necklace & torso tracking is ready."
              : "Face tracking is ready."
        );
      })
      .catch((error) => {
        if (cancelled) return;

        console.error("Try-on: AI models failed to load.", error);
        aiReadyRef.current = false;
        setAiState("error");
        setStatusMessage(
          "AI tracking is unavailable. You can still place the piece with the fit controls."
        );
      });

    return () => {
      cancelled = true;
    };
  }, [asset.type, allSelectedEntries]);

  // A category change must never keep landmarks from the previous body area.
  useEffect(() => {
    resultRef.current = null;
    photoResultRef.current = null;
    photoResultGroupRef.current = null;
    summaryKeyRef.current = "";
    setSummary(EMPTY_SUMMARY);
    setPlacement("none");
    placementRef.current = "none";
    cameraStabilizerRef.current = { smoothed: null, lastGoodAt: 0 };
    setStatusMessage(
      group === "hand"
        ? "Switching to hand tracking…"
        : "Switching to face and pose tracking…"
    );
  }, [group]);

  // Analyse the reference photo for model mode.
  useEffect(() => {
    if (mode !== "model" || aiState !== "ready") return;

    const sourceReady = group === "hand" ? handReady : modelReady;
    if (!sourceReady) return;

    let cancelled = false;

    const run = async () => {
      setPhotoBusy(true);

      try {
        const result =
          group === "hand"
            ? await analyzeHandPhoto(handImgRef.current)
            : await analyzeSource(
              modelImgRef.current,
              ["face", "pose"]
            );

        if (cancelled || !result) return;

        publishResult(result, group);
      } catch (error) {
        if (cancelled) return;

        console.error("Try-on: photo analysis failed.", error);

        setStatusMessage(
          "The photograph could not be analysed. Use the fit controls to place the piece."
        );
      } finally {
        if (!cancelled) {
          setPhotoBusy(false);
          paint();
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [
    aiState,
    group,
    handReady,
    mode,
    modelReady,
    paint,
    publishResult,
  ]);

  // Analyse / restore the uploaded photo whenever photo mode becomes active
  // or the jewellery category changes.
  useEffect(() => {
    if (mode !== "photo" || !photoUrl || aiState !== "ready") return;
    if (photoState === "loading") return;

    const img = photoImgRef.current;
    if (!img?.complete || !img.naturalWidth) return;

    if (
      photoState === "ready" &&
      photoResultRef.current &&
      photoResultGroupRef.current === group
    ) {
      publishResult(photoResultRef.current, group);
      setStatusMessage(
        "Your photo preview is ready — use the fit controls for fine adjustments."
      );
      paint();
      return;
    }

    void analyzeUploadedPhoto();
  }, [
    aiState,
    analyzeUploadedPhoto,
    group,
    mode,
    paint,
    photoState,
    photoUrl,
    publishResult,
  ]);

  // Repaint whenever the visible configuration changes.
  useEffect(() => {
    paint();
  }, [
    aiState,
    allSelectedEntries,
    assetLoaded,
    handReady,
    mode,
    modelReady,
    paint,
    size,
    vertical,
    horizontal,
    rotation,
  ]);

  const stopLoop = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    cameraRequestRef.current += 1;
    stopLoop();

    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => track.stop());

    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }

    resultRef.current = null;
    summaryKeyRef.current = "";
    setSummary(EMPTY_SUMMARY);
    setPlacement("none");
    placementRef.current = "none";
    cameraStabilizerRef.current = { smoothed: null, lastGoodAt: 0 };
    clearCanvas(canvasRef.current);

    if (mountedRef.current) {
      setCameraState("idle");
      setStatusMessage("Camera stopped.");
    }
  }, [stopLoop]);

  const startLoop = useCallback(() => {
    stopLoop();

    // 1. Decoupled 60 FPS Render Loop: silky smooth canvas overlay via requestAnimationFrame
    const renderLoop = () => {
      if (
        !mountedRef.current ||
        modeRef.current !== "camera" ||
        !streamRef.current
      ) {
        return;
      }
      paint();
      rafIdRef.current = window.requestAnimationFrame(renderLoop);
    };
    rafIdRef.current = window.requestAnimationFrame(renderLoop);

    // 2. Throttled Background Tracking Loop: MediaPipe WASM inference
    let isDetecting = false;
    const trackingLoop = async () => {
      if (
        !mountedRef.current ||
        modeRef.current !== "camera" ||
        !streamRef.current
      ) {
        return;
      }

      const video = videoRef.current;
      const currentGroup = groupRef.current;
      const currentStream = streamRef.current;

      if (!isDetecting && video && video.readyState >= 2 && video.videoWidth && aiReadyRef.current) {
        isDetecting = true;
        try {
          const analysisSource = getLiveAnalysisSource(
            video,
            cameraAnalysisCanvasRef
          );
          const activeKeys = keysForCategory(
            currentAssetTypeRef.current,
            currentEntriesRef.current
          );
          const rawResult = await analyzeSource(
            analysisSource,
            activeKeys
          );

          if (
            !rawResult.busy &&
            mountedRef.current &&
            modeRef.current === "camera" &&
            groupRef.current === currentGroup &&
            streamRef.current === currentStream
          ) {
            const stabilized = stabilizeCameraResult(
              rawResult,
              cameraStabilizerRef.current,
              currentGroup
            );
            cameraStabilizerRef.current = stabilized.state;
            publishResult(stabilized.result, currentGroup);
          }
        } catch (error) {
          console.warn("Try-on: live frame analysis failed.", error);
        } finally {
          isDetecting = false;
        }
      }

      if (
        mountedRef.current &&
        modeRef.current === "camera" &&
        streamRef.current
      ) {
        // Run tracking at optimal non-blocking cadence (~20-25 FPS inference)
        loopTimerRef.current = window.setTimeout(trackingLoop, 45);
      }
    };

    loopTimerRef.current = window.setTimeout(trackingLoop, 100);
  }, [paint, publishResult, stopLoop]);

  const startCamera = useCallback(
    async (nextFacing: "user" | "environment") => {
      if (startingRef.current) return;

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState("error");
        setCameraError(
          "This browser cannot access a camera. Open the site on localhost or HTTPS and use a modern browser."
        );
        setStatusMessage("Camera access is not available in this browser.");
        return;
      }

      startingRef.current = true;
      const requestId = ++cameraRequestRef.current;

      setCameraError(null);
      setCameraState("starting");
      setStatusMessage("Requesting camera for live try-on…");

      let stream: MediaStream | null = null;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: nextFacing,
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30, max: 30 },
          },
        });

        if (requestId !== cameraRequestRef.current || !mountedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) {
          throw new Error("Camera preview element is not ready.");
        }

        video.srcObject = stream;
        await video.play();

        if (requestId !== cameraRequestRef.current || !mountedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          if (streamRef.current === stream) streamRef.current = null;
          return;
        }

        resultRef.current = null;
        summaryKeyRef.current = "";
        cameraStabilizerRef.current = { smoothed: null, lastGoodAt: 0 };

        setCameraState("live");
        setStatusMessage(
          groupRef.current === "hand"
            ? "Camera live — AI hand tracking is active."
            : "Camera live — AI is tracking face and shoulders for real-time fit."
        );

        startLoop();
      } catch (error) {
        if (requestId !== cameraRequestRef.current) return;

        stream?.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;

        const video = videoRef.current;
        if (video) {
          video.pause();
          video.srcObject = null;
        }

        const name =
          typeof error === "object" && error && "name" in error
            ? String((error as { name?: string }).name)
            : "";

        // Gracefully return to the front camera on single-lens devices.
        if (
          nextFacing === "environment" &&
          (name === "NotFoundError" ||
            name === "OverconstrainedError" ||
            name === "NotReadableError")
        ) {
          setCameraError(null);
          setCameraState("idle");
          setStatusMessage(
            "The rear camera could not be opened. Switching to the front camera for live try-on…"
          );
          setFacing("user");
          return;
        }

        console.warn("Try-on: camera failed to start.", error);

        setCameraState("error");
        setCameraError(cameraErrorMessage(error));
        setStatusMessage("Live camera preview is unavailable.");
      } finally {
        startingRef.current = false;
      }
    },
    [startLoop]
  );

  // Request camera access only after the camera tab is chosen.  Changing
  // the facing mode restarts the stream with the new lens.
  useEffect(() => {
    if (mode !== "camera") return;

    void startCamera(facing);

    return () => {
      stopCamera();
    };
  }, [facing, mode, startCamera, stopCamera]);

  // Full cleanup on unmount: stream tracks, timers, observers and models.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      cameraRequestRef.current += 1;
      stopLoop();

      const stream = streamRef.current;
      streamRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());

      const video = videoRef.current;
      if (video) {
        video.pause();
        video.srcObject = null;
      }

      disposeTasks();
    };
  }, [stopLoop]);

  const resetFit = () => {
    setSize(100);
    setVertical(0);
    setHorizontal(0);
    setRotation(0);
  };

  const handlePhotoFile = async (file: File | null | undefined) => {
    if (!file) return;

    const okType =
      ["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      /\.(jpe?g|png|webp)$/i.test(file.name);

    if (!okType) {
      setPhotoError("Please choose a JPG, JPEG, PNG or WEBP image.");
      setPhotoState("error");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setPhotoError("Please choose an image under 8 MB.");
      setPhotoState("error");
      return;
    }

    const request = ++photoRequestRef.current;

    if (photoUrlRef.current) {
      URL.revokeObjectURL(photoUrlRef.current);
      photoUrlRef.current = null;
    }

    photoResultRef.current = null;
    photoResultGroupRef.current = null;
    resultRef.current = null;
    summaryKeyRef.current = "";
    setSummary(EMPTY_SUMMARY);
    setPlacement("none");
    placementRef.current = "none";

    setPhotoUrl(null);
    setPhotoState("loading");
    setPhotoError(null);
    setPhotoBusy(true);
    setStatusMessage("Preparing your photo…");
    setMode("photo");

    try {
      const url = await createOrientedPhotoUrl(file);
      if (request !== photoRequestRef.current) {
        URL.revokeObjectURL(url);
        return;
      }

      photoUrlRef.current = url;
      setPhotoUrl(url);
      setPhotoState("loading");
      setPhotoBusy(true);
      setStatusMessage("Analysing your photo with AI…");
    } catch {
      if (request !== photoRequestRef.current) return;
      setPhotoState("error");
      setPhotoError("That image could not be prepared. Please choose another photo.");
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    photoRequestRef.current += 1;
    if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);

    photoResultRef.current = null;
    photoResultGroupRef.current = null;
    resultRef.current = null;
    summaryKeyRef.current = "";

    setPhotoUrl(null);
    setPhotoState("idle");
    setPhotoError(null);
    setPhotoDrag(false);
    setSummary(EMPTY_SUMMARY);
    setPlacement("none");
    placementRef.current = "none";
    setMode("model");
    setStatusMessage("Back to the virtual model — upload a photo anytime from My Photo.");
  };

  // Select a product: fills its category slot, replaces any previous in that category.
  // Selecting a face item clears all hand items and vice versa.
  const selectProduct = (id: string) => {
    const entry = catalogEntries.find((e) => e.product.id === id);
    if (!entry) return;
    const type = entry.asset.type;
    const isHandType = type === "ring" || type === "bracelet";

    // Personal photos are fitted one piece at a time so AI placement for one
    // body part can never disturb another selected piece.
    if (modeRef.current === "photo") {
      setSelRing(null);
      setSelBracelet(null);
      setSelNecklace(null);
      setSelEarrings(null);

      if (type === "ring") setSelRing(id);
      else if (type === "bracelet") setSelBracelet(id);
      else if (type === "necklace") setSelNecklace(id);
      else if (type === "earrings") setSelEarrings(id);

      setPrimaryId(id);
      return;
    }

    if (type === "ring") {
      setSelRing((prev) => prev === id ? null : id);
      if (isHandType) { setSelNecklace(null); setSelEarrings(null); }
    } else if (type === "bracelet") {
      setSelBracelet((prev) => prev === id ? null : id);
      if (isHandType) { setSelNecklace(null); setSelEarrings(null); }
    } else if (type === "necklace") {
      setSelNecklace((prev) => prev === id ? null : id);
      setSelRing(null); setSelBracelet(null);
    } else if (type === "earrings") {
      setSelEarrings((prev) => prev === id ? null : id);
      setSelRing(null); setSelBracelet(null);
    }

    setPrimaryId(id);
    setSize(100);
    setVertical(0);
    setHorizontal(0);
    setRotation(0);
  };

  const captureTryOnCanvas = () => {
    try {
      paint();

      const isCamera = modeRef.current === "camera";
      const isPhoto = modeRef.current === "photo";
      const singleCanvas = isCamera || isPhoto;
      const currentGroup = groupRef.current;

      const source = isCamera
        ? videoRef.current
        : isPhoto
          ? photoImgRef.current
          : currentGroup === "hand"
            ? handImgRef.current
            : modelImgRef.current;
      const overlay = singleCanvas
        ? canvasRef.current
        : currentGroup === "hand"
          ? handCanvasRef.current
          : canvasRef.current;

      if (!source || !overlay) return null;

      const out = document.createElement("canvas");
      out.width = overlay.width;
      out.height = overlay.height;

      const ctx = out.getContext("2d");
      if (!ctx) return null;

      ctx.fillStyle = "#0a0908";
      ctx.fillRect(0, 0, out.width, out.height);

      const fitInfo = getObjectFitInfo(source);
      const mapping = getCanvasMapping(
        out,
        source,
        fitInfo.fit,
        fitInfo.position
      );

      ctx.save();

      if (isCamera && mirrored) {
        ctx.translate(out.width, 0);
        ctx.scale(-1, 1);
      }

      if (mapping) {
        ctx.drawImage(
          source,
          mapping.offsetX,
          mapping.offsetY,
          mapping.drawnWidth,
          mapping.drawnHeight
        );
      }

      ctx.drawImage(overlay, 0, 0);
      ctx.restore();

      return out;
    } catch {
      return null;
    }
  };

  const handleDownload = () => {
    try {
      // Make sure the overlay canvases reflect the current fit values before
      // compositing the export.
      paint();

      const isCamera = modeRef.current === "camera";
      const isPhoto = modeRef.current === "photo";
      const singleCanvas = isCamera || isPhoto;
      const currentGroup = groupRef.current;

      // Rings/bracelets live on the hand overlay canvas; necklaces/earrings
      // live on the face canvas. Camera mode draws every piece on the face
      // canvas. Saving the wrong canvas dropped hand pieces entirely.
      const source = isCamera
        ? videoRef.current
        : isPhoto
          ? photoImgRef.current
          : currentGroup === "hand"
            ? handImgRef.current
            : modelImgRef.current;
      const overlay = singleCanvas
        ? canvasRef.current
        : currentGroup === "hand"
          ? handCanvasRef.current
          : canvasRef.current;

      if (!source || !overlay) return;

      const out = document.createElement("canvas");
      out.width = overlay.width;
      out.height = overlay.height;

      const ctx = out.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#0a0908";
      ctx.fillRect(0, 0, out.width, out.height);

      // Draw the photograph/video with the same object-fit transform the
      // browser uses in the preview. Stretching it to the canvas made the body
      // larger than the jewellery, which is why saved pieces looked smaller.
      const fitInfo = getObjectFitInfo(source);
      const mapping = getCanvasMapping(
        out,
        source,
        fitInfo.fit,
        fitInfo.position
      );

      ctx.save();

      if (isCamera && mirrored) {
        ctx.translate(out.width, 0);
        ctx.scale(-1, 1);
      }

      if (mapping) {
        ctx.drawImage(
          source,
          mapping.offsetX,
          mapping.offsetY,
          mapping.drawnWidth,
          mapping.drawnHeight
        );
      }

      ctx.drawImage(overlay, 0, 0);
      ctx.restore();

      const a = document.createElement("a");
      a.href = out.toDataURL("image/png");
      a.download = `neos7-tryon-${selectedProduct.name.replace(/\s+/g, "-").toLowerCase()}.png`;
      a.click();
      setDownloadMsg("Image saved!");
      setTimeout(() => setDownloadMsg(null), 2500);
    } catch {
      setDownloadMsg("Download failed.");
      setTimeout(() => setDownloadMsg(null), 2500);
    }
  };

  const handleShare = async () => {
    const canvas = captureTryOnCanvas();

    if (!canvas) {
      setShareMsg("Nothing to share yet.");
      setTimeout(() => setShareMsg(null), 2500);
      return;
    }

    try {
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) throw new Error("Could not create share image.");

      const fileName = `neos7-tryon-${selectedProduct.name
        .replace(/\s+/g, "-")
        .toLowerCase()}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      const downloadBlob = (imageBlob: Blob, filename: string) => {
        const url = URL.createObjectURL(imageBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

      const canShareFiles =
        typeof navigator.canShare === "function"
          ? navigator.canShare({ files: [file] } as ShareData)
          : typeof navigator.share === "function";

      if (typeof navigator.share === "function" && canShareFiles) {
        try {
          await navigator.share({
            files: [file],
            title: "NEOS7 Virtual Try-On",
          } as ShareData);
          setShareMsg("Ready to share!");
        } catch (error) {
          const name =
            error && typeof error === "object" && "name" in error
              ? String((error as { name?: unknown }).name)
              : "";

          if (name === "AbortError") {
            setShareMsg("Share cancelled.");
          } else {
            downloadBlob(blob, fileName);
            setShareMsg("Downloaded to share.");
          }
        }
      } else {
        downloadBlob(blob, fileName);
        setShareMsg("Downloaded to share.");
      }
    } catch {
      setShareMsg("Share failed.");
    }

    setTimeout(() => setShareMsg(null), 3000);
  };

  const handleScanToggle = () => {
    setScanState((s) => (s === "off" ? "on" : "off"));
    setScanPos(50);
  };

  const handleScanMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    scanDragging.current = true;
    e.preventDefault();
  };

  const handleScanMove = (clientX: number) => {
    if (!scanDragging.current) return;
    const container = stageRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setScanPos(pct);
  };

  const statusLabel =
    aiState === "loading"
      ? "Calibrating"
      : aiState === "error"
        ? "Manual fit"
        : mode === "camera" && cameraState === "live"
          ? "Live tracking"
          : "AI tracking";

  const statusTone =
    aiState === "error"
      ? "is-error"
      : mode === "camera"
        ? cameraState === "live"
          ? "is-live"
          : "is-idle"
        : aiState === "loading"
          ? "is-idle"
          : "is-ready";

  const trackingDetail =
    mode === "camera"
      ? cameraState === "live"
        ? "Live camera"
        : cameraState === "starting"
          ? "Requesting camera"
          : cameraState === "error"
            ? "Camera unavailable"
            : "Camera idle"
      : group === "hand"
        ? "AI hand tracking"
        : "Virtual model preview";

  const scanClipPath =
    mode === "camera" && mirrored
      ? `inset(0 ${scanPos}% 0 0)`
      : `inset(0 0 0 ${scanPos}%)`;

  return (
    <main className="tryon-page-v3">
      {/* ── TOP HEADER (Screen 3 Reference) ── */}
      <header className="tryon-header-v3">
        {/* Left: Brand Hallmark Badge */}
        <div className="tryon-header-left">
          <Link href="/" className="tryon-brand-badge" title="Neos7 Gold Atelier">
            <span className="tryon-brand-logo">NEOS7</span>
            <span className="tryon-brand-sub">GOLD</span>
          </Link>
        </div>

        {/* Center: VIEW MODE toggle pill */}
        <div className="tryon-header-center">
          <div className="tryon-viewmode-pill" role="tablist" aria-label="View Mode">
            <span className="tryon-viewmode-label">VIEW MODE •</span>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "model"}
              className={`tryon-viewmode-btn ${mode === "model" ? "is-active" : ""}`}
              onClick={() => setMode("model")}
            >
              {mode === "model" && <span className="tryon-viewmode-dot" />}
              MODEL
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "camera"}
              className={`tryon-viewmode-btn ${mode === "camera" ? "is-active" : ""}`}
              onClick={() => {
                setMode("camera");
                if (cameraState === "idle" || cameraState === "error") {
                  void startCamera(facing);
                }
              }}
            >
              {mode === "camera" && <span className="tryon-viewmode-dot" />}
              LIVE (CAMERA)
            </button>
          </div>
        </div>

        {/* Right: Cart, Customer Profile & Exit */}
        <div className="tryon-header-right">
          {!isModal && (
            <>
              <Link href="/cart" className="tryon-header-icon-btn hidden sm:inline-flex" title="View Bag">
                <ShoppingBag size={18} strokeWidth={1.8} />
                <span className="tryon-cart-badge">{cartCount || 1}</span>
              </Link>

              <Link href="/dashboard/customer" className="tryon-user-pill hidden md:inline-flex" title="Customer Vault">
                <span className="tryon-user-avatar">
                  <Lock size={11} strokeWidth={2.2} />
                </span>
                <span className="tryon-user-name">{user?.name || "Ram"}</span>
                <ChevronDown size={13} strokeWidth={1.8} />
              </Link>
            </>
          )}

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="tryon-header-close-btn"
              aria-label="Close Virtual Atelier"
              title="Close Virtual Atelier"
            >
              <X size={18} strokeWidth={2} />
            </button>
          ) : (
            <Link
              href={`/shop/${selectedProduct.slug || selectedProduct.id}/`}
              className="tryon-header-close-btn"
              title="Exit to Product Page"
            >
              <X size={18} strokeWidth={2} />
            </Link>
          )}
        </div>
      </header>

      {/* ── WORKSPACE: STAGE (LEFT) + SIDEBAR (RIGHT) ── */}
      <div className="tryon-workspace-v3">
        {/* Left Column: Stage Viewport + Reset View */}
        <div className="tryon-stage-container-v3">
          <div
            ref={stageRef}
            className={`tryon-stage-v3 mode-${mode} group-${group} ${
              mode === "camera" && mirrored ? "is-mirrored" : ""
            }`}
          >

            <img
              ref={modelImgRef}
              src={resolveModelUrl(activeModel?.image_url) || `${base}${MODEL_IMAGE}`}
              alt="Studio model wearing the selected piece"
              crossOrigin={isCorsAsset(resolveModelUrl(activeModel?.image_url)) ? "anonymous" : undefined}
              className={`tryon-base-image ${mode === "model" && group === "model" ? "is-visible" : ""
                }`}
              onLoad={() => {
                setModelReady(true);
                paint();
              }}
              onError={(e) => {
                const fallbackUrl = `${base}${MODEL_IMAGE}`;
                const target = e.currentTarget as HTMLImageElement;
                if (target && target.src !== fallbackUrl) {
                  target.src = fallbackUrl;
                }
              }}
            />

            <img
              ref={handImgRef}
              src={`${base}${HAND_IMAGE}`}
              alt="Studio hand wearing the selected piece"
              className={`tryon-base-image ${mode === "model" && group === "hand" ? "is-visible" : ""
                }`}
              onLoad={() => {
                setHandReady(true);
                paint();
              }}
            />

            {photoUrl && (
              <img
                ref={photoImgRef}
                src={photoUrl}
                alt="Uploaded hand or wrist photo"
                className={`tryon-base-image ${mode === "photo" ? "is-visible" : ""
                  }`}
                onLoad={() => {
                  void analyzeUploadedPhoto();
                  paint();
                }}
                onError={() => {
                  setPhotoState("error");
                  setPhotoError(
                    "That image could not be loaded. Please choose another photo."
                  );
                  setPhotoBusy(false);
                }}
              />
            )}

            <video
              ref={videoRef}
              className={`tryon-video ${mode === "camera" ? "is-visible" : ""
                } ${mode === "camera" && mirrored ? "is-mirrored" : ""}`}
              autoPlay
              muted
              playsInline
              aria-label="Live camera preview"
            />

            <canvas
              ref={canvasRef}
              className={`tryon-canvas ${mode === "camera" && mirrored ? "is-mirrored" : ""
                }${scanState === "on" ? " tryon-canvas-after" : ""}`}
              style={scanState === "on" ? { clipPath: scanClipPath } : undefined}
              aria-hidden="true"
            />

            {/* Hand overlay canvas — model mode only */}
            <canvas
              ref={handCanvasRef}
              className={`tryon-canvas${scanState === "on" ? " tryon-canvas-after" : ""}`}
              style={{
                display: mode === "camera" || mode === "photo" ? "none" : undefined,
                ...(scanState === "on" ? { clipPath: `inset(0 0 0 ${scanPos}%)` } : {}),
              }}
              aria-hidden="true"
            />

            {/* Badges moved to clean Screen 3 header & status badge */}

            {mode === "model" &&
              (!currentBaseReady || !assetLoaded || aiState === "loading" || photoBusy) &&
              !assetFailed && (
                <div className="tryon-loading">
                  <Loader2 className="tryon-spin" size={22} strokeWidth={1.5} />
                  <strong>
                    {!currentBaseReady || !assetLoaded
                      ? "Preparing the virtual preview"
                      : "Calibrating AI tracking"}
                  </strong>
                  <span>
                    {!currentBaseReady || !assetLoaded
                      ? "Loading the virtual model and jewellery overlay for real-time preview."
                      : "AI is learning the most natural jewellery placement in real time."}
                  </span>
                </div>
              )}

            {mode === "model" && assetFailed && (
              <div className="tryon-stage-message">
                <CameraOff size={24} strokeWidth={1.4} />
                <strong>The overlay image could not be loaded.</strong>
                <span>
                  Check your connection and reload the page — the rest of the
                  collection is still available.
                </span>
              </div>
            )}

            {mode === "camera" && cameraState === "starting" && (
              <div className="tryon-loading">
                <Loader2 className="tryon-spin" size={22} strokeWidth={1.5} />
                <strong>Waiting for camera permission</strong>
                <span>
                  Choose “Allow” in your browser to see the piece on you.
                </span>
              </div>
            )}

            {mode === "camera" && cameraState === "error" && (
              <div className="tryon-stage-message tryon-camera-error">
                <span className="tryon-message-icon">
                  <CameraOff size={24} strokeWidth={1.4} />
                </span>
                <strong>Camera unavailable</strong>
                <span>{cameraError}</span>
                <div className="tryon-message-actions">
                  <button type="button" onClick={() => void startCamera(facing)}>
                    <Video size={15} strokeWidth={1.6} />
                    Try again
                  </button>
                  <button
                    type="button"
                    className="is-quiet"
                    onClick={() => setMode("model")}
                  >
                    Use model
                  </button>
                </div>
              </div>
            )}

            {mode === "camera" &&
              cameraState === "idle" &&
              !cameraError && (
                <div className="tryon-stage-message tryon-camera-idle">
                  <span className="tryon-message-icon">
                    <Camera size={24} strokeWidth={1.4} />
                  </span>
                  <strong>Camera is off</strong>
                  <span>
                    Turn on the camera to try the piece on in real time.
                  </span>
                  <div className="tryon-message-actions">
                    <button
                      type="button"
                      onClick={() => void startCamera(facing)}
                    >
                      <Video size={15} strokeWidth={1.6} />
                      Enable camera
                    </button>
                  </div>
                </div>
              )}

            {mode === "photo" && (
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  handlePhotoFile(file);
                }}
              />
            )}

            {mode === "photo" && !photoUrl && (
              <div
                className={`tryon-photo-upload ${photoDrag ? "is-dragging" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setPhotoDrag(true);
                }}
                onDragLeave={() => setPhotoDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setPhotoDrag(false);
                  handlePhotoFile(e.dataTransfer.files?.[0]);
                }}
              >
                <span className="tryon-photo-upload-icon">
                  <ImagePlus size={26} strokeWidth={1.4} />
                </span>
                <strong>Upload your hand photo</strong>
                <p>
                  Use a clear JPG, PNG or WEBP of your hand or wrist.
                  Drag &amp; drop or browse — AI will fit the piece automatically.
                </p>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                >
                  Choose photo
                </button>
                {photoError && (
                  <span className="tryon-photo-error">{photoError}</span>
                )}
              </div>
            )}

            {mode === "photo" && photoUrl && (
              <div className="tryon-photo-tools">
                <span>
                  {photoState === "loading"
                    ? "Analysing photo…"
                    : photoError || "My Photo"}
                </span>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                >
                  Replace
                </button>
                <button
                  type="button"
                  className="is-quiet"
                  onClick={removePhoto}
                >
                  Remove
                </button>
              </div>
            )}

            {/* Clean Status Badge (Bottom-Right inside Stage - Screen 3) */}
            <div className="tryon-stage-live-badge-v3">
              <span className="tryon-live-dot-green" />
              <span>{mode === "camera" ? "CAMERA LIVE" : "STUDIO MODEL"}</span>
            </div>

            {/* Tanishq / MirrAR Left Recommended Products Drawer */}
            {showSimilarDrawer && (
              <div className="tryon-similar-drawer-v3 animate-slideInLeft">
                <div className="tryon-similar-drawer-header">
                  <div>
                    <span className="tryon-similar-tag">COLLECTION</span>
                    <h3 className="tryon-similar-title">Similar Products</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSimilarDrawer(false)}
                    className="tryon-similar-close-btn"
                    title="Close Drawer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Category Dropdown */}
                <div className="tryon-similar-cat-wrap">
                  <label className="tryon-similar-cat-label">Category</label>
                  <div className="tryon-similar-select-box">
                    <select
                      value={similarCategory}
                      onChange={(e) => setSimilarCategory(e.target.value as any)}
                      className="tryon-similar-select"
                    >
                      <option value="all">All Categories</option>
                      <option value="ring">Rings</option>
                      <option value="earrings">Earrings</option>
                      <option value="necklace">Necklaces</option>
                      <option value="bracelet">Bracelets</option>
                    </select>
                    <ChevronDown size={14} className="tryon-similar-chevron" />
                  </div>
                </div>

                <div className="tryon-similar-subhead">
                  <span>Products Recommended</span>
                  <span className="tryon-similar-badge">
                    {catalogEntries.filter((e) => similarCategory === "all" || e.asset.type === similarCategory).length} Pieces
                  </span>
                </div>

                {/* Products Cards List */}
                <div className="tryon-similar-list">
                  {catalogEntries
                    .filter((e) => similarCategory === "all" || e.asset.type === similarCategory)
                    .map((entry) => {
                      const isSelected = entry.product.id === selectedProduct.id;
                      const thumb =
                        entry.product.images?.[0] ||
                        (entry.product as any).image_url ||
                        (entry.product as any).image;
                      return (
                        <div
                          key={entry.product.id}
                          className={`tryon-similar-card ${isSelected ? "is-selected" : ""}`}
                        >
                          <div className="tryon-similar-thumb-wrap">
                            <img src={thumb} alt={entry.product.name} />
                            {isSelected && (
                              <span className="tryon-similar-active-pill">Applied</span>
                            )}
                          </div>
                          <div className="tryon-similar-info">
                            <h4 className="tryon-similar-name">{entry.product.name}</h4>
                            <div className="tryon-similar-price">
                              $ {entry.product.price?.toLocaleString()} USD
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectProduct(entry.product.id)}
                            className={`tryon-similar-apply-btn ${isSelected ? "is-active" : ""}`}
                          >
                            {isSelected ? "✓ APPLIED VIRTUALLY" : "TRY THIS PIECE"}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* MirrAR-Style Model Persona Switcher Carousel (Reference Design) */}
          {mode === "model" && group === "model" && studioModels.length > 0 && (
            <div className="tryon-model-carousel-bar">
              <div className="tryon-model-carousel-label">
                <Sparkles size={13} />
                <span>Models:</span>
              </div>
              <div className="tryon-model-thumbnails-scroll">
                {studioModels.map((m: any, idx: number) => {
                  const isCurrent = activeModelIndex === idx;
                  return (
                    <button
                      key={m.id || idx}
                      type="button"
                      onClick={() => {
                        setActiveModelIndex(idx);
                        setModelReady(false);
                      }}
                      className={`tryon-model-thumb-btn ${isCurrent ? "is-active" : ""}`}
                      title={m.name}
                    >
                      <img src={resolveModelUrl(m.thumbnail_url || m.image_url)} alt={m.name} />
                      <span className={`tryon-model-gender-badge ${m.gender === "female" ? "is-female" : "is-male"}`}>
                        {m.gender === "female" ? "F" : "M"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Centered Reset View Button Below Stage (Screen 3) */}
          <div className="tryon-stage-footer-v3">
            <button
              type="button"
              className="tryon-reset-view-btn-v3"
              onClick={resetFit}
              title="Reset View and Recenter"
            >
              RESET VIEW
            </button>
          </div>
        </div>

        {/* Right Column: Clean 2-Card Sidebar (Screen 3) */}
        <aside className="tryon-sidebar-v3">
          {/* CARD 1: SELECTED PIECE & SHOPPING CTAs */}
          <section className="tryon-card-v3 tryon-selected-card-v3">
            {/* Applied virtually burgundy pill badge (Tanishq/MirrAR style) */}
            <div className="tryon-applied-badge-top">
              <span>Applied virtually</span>
            </div>

            <div className="tryon-selected-row-v3">
              <div className="tryon-piece-thumb-v3">
                <img
                  src={selectedProduct.images?.[0] || (selectedProduct as any).image_url || (selectedProduct as any).image}
                  alt={selectedProduct.name}
                />
              </div>
              <div className="tryon-piece-meta-v3">
                <span className="tryon-piece-tag-v3">
                  {selectedProduct.sku || `NEOS-${selectedProduct.id}`}
                </span>
                <h2 className="tryon-piece-title-v3">{selectedProduct.name}</h2>
                <div className="tryon-piece-price-v3">
                  <span className="tryon-price-number-v3">
                    $ {selectedProduct.price?.toLocaleString()}
                  </span>
                  <span className="tryon-price-currency-v3">USD</span>
                </div>
                <p className="tryon-piece-sub-v3">
                  {CATEGORY_COPY[asset.type]?.toUpperCase()} - {asset.label?.toUpperCase() || selectedProduct.name?.toUpperCase()}
                </p>
              </div>
            </div>

            {/* Solid Gold ADD TO BAG & Outline SAVE TO WISHLIST & Show Similar Products */}
            <div className="tryon-actions-stack-v3">
              <button
                type="button"
                className="tryon-cta-bag-v3"
                onClick={() => {
                  addToCart({
                    id: String(selectedProduct.id),
                    name: selectedProduct.name,
                    slug: selectedProduct.slug,
                    sku: selectedProduct.sku || `NEOS-${selectedProduct.id}`,
                    price: selectedProduct.price,
                    image: selectedProduct.images?.[0] || (selectedProduct as any).image_url || (selectedProduct as any).image || "",
                    quantity: 1,
                    category: selectedProduct.category,
                  }, 1);
                  setBagSuccess(true);
                  setTimeout(() => setBagSuccess(false), 2200);
                }}
              >
                {bagSuccess ? "✓ ADDED TO BAG" : "ADD TO BAG"}
              </button>

              {/* Show / Hide Similar Products Button matching reference screenshot */}
              <button
                type="button"
                onClick={() => setShowSimilarDrawer(!showSimilarDrawer)}
                className={`tryon-show-similar-btn ${showSimilarDrawer ? "is-active" : ""}`}
              >
                {showSimilarDrawer ? "Hide Similar Products" : "Show Similar Products"}
              </button>

              <button
                type="button"
                className="tryon-cta-wishlist-v3"
                onClick={() => {
                  toggleWishlist({
                    id: String(selectedProduct.id),
                    name: selectedProduct.name,
                    slug: selectedProduct.slug,
                    sku: selectedProduct.sku || `NEOS-${selectedProduct.id}`,
                    price: selectedProduct.price,
                    image: selectedProduct.images?.[0] || (selectedProduct as any).image_url || (selectedProduct as any).image || "",
                    category: selectedProduct.category,
                  });
                }}
              >
                ♥ {isInWishlist(String(selectedProduct.id)) ? "SAVED TO WISHLIST" : "SAVE TO WISHLIST"}
              </button>
            </div>
          </section>

          {/* CARD 2: SWITCH JEWELLERY (Screen 3) */}
          <section className="tryon-card-v3 tryon-switcher-card-v3">
            <div className="tryon-switcher-header-v3">
              <span className="tryon-sw-title-v3">SWITCH JEWELLERY</span>
              <span className="tryon-sw-count-v3">
                {catalogEntries.filter((e) => switcherFilter === "all" || e.asset.type === switcherFilter).length} PIECES
              </span>
            </div>

            {/* Category Filter Pills (ALL, BRACELET, RING, NECKLACE, EARRINGS) */}
            <div className="tryon-switcher-pills-v3">
              {(["all", "bracelet", "ring", "necklace", "earrings"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`tryon-sw-pill-v3 ${switcherFilter === cat ? "is-active" : ""}`}
                  onClick={() => setSwitcherFilter(cat)}
                >
                  {cat === "all" ? "ALL" : CATEGORY_COPY[cat].toUpperCase()}
                </button>
              ))}
            </div>

            {/* Scrollable Items List */}
            <div className="tryon-switcher-list-v3">
              {catalogEntries
                .filter((e) => switcherFilter === "all" || e.asset.type === switcherFilter)
                .map((entry) => {
                  const isSelected = entry.product.id === selectedProduct.id;
                  return (
                    <button
                      key={entry.product.id}
                      type="button"
                      className={`tryon-sw-row-v3 ${isSelected ? "is-active" : ""}`}
                      onClick={() => selectProduct(entry.product.id)}
                    >
                      <div className="tryon-sw-row-thumb-v3">
                        <img
                          src={entry.product.images?.[0] || (entry.product as any).image_url || (entry.product as any).image}
                          alt={entry.product.name}
                          loading="lazy"
                        />
                      </div>
                      <div className="tryon-sw-row-info-v3">
                        <h4 className="tryon-sw-row-name-v3">{entry.product.name}</h4>
                        <p className="tryon-sw-row-cat-v3">
                          {CATEGORY_COPY[entry.asset.type]?.toUpperCase()} - {entry.asset.label}
                        </p>
                      </div>
                      <div className="tryon-sw-row-price-v3">
                        ${entry.product.price?.toLocaleString()}
                      </div>
                    </button>
                  );
                })}
            </div>
          </section>
        </aside>
      </div>

      {/* Preload all unique assets that are currently selected */}
      <div className="tryon-asset-preload" aria-hidden="true">
        {Array.from(new Map(allSelectedEntries.map((e) => [e.asset.id, e.asset])).values()).map((a) => (
          <img
            key={a.id}
            src={assetUrl(a.src)}
            alt=""
            crossOrigin={isCorsAsset(assetUrl(a.src)) ? "anonymous" : undefined}
            ref={(el) => {
              if (el) assetImgRefsMap.current.set(a.id, el);
              else assetImgRefsMap.current.delete(a.id);
            }}
            onLoad={() => {
              assetLoadedMap.current.set(a.id, true);
              if (a.id === asset.id) {
                setAssetLoaded(true);
                setAssetFailed(false);
              }
              paint();
            }}
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              const filename = a.src.split("/").pop();
              const localTryon2d = `${base}/2d/${filename}`;
              const productImageFallback = product.images?.[0] || `${base}/products/necklace-diamond-pendant.png`;

              if (filename && target && target.src !== localTryon2d && !target.src.endsWith(localTryon2d)) {
                target.src = localTryon2d;
                return;
              }
              if (target && target.src !== productImageFallback && !target.src.endsWith(productImageFallback)) {
                target.src = productImageFallback;
                return;
              }
              if (a.id === asset.id) setAssetFailed(true);
            }}
          />
        ))}
      </div>
    </main>
  );
}

function UnsupportedTryOn({
  product,
  onClose,
}: {
  product: Product;
  onClose?: () => void;
}) {
  return (
    <main className="tryon-page">
      <div className="tryon-ambient tryon-ambient-one" aria-hidden="true" />

      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          className="tryon-back tryon-back-btn"
          aria-label="Close Try-On"
        >
          <ArrowLeft size={15} strokeWidth={1.7} />
          <span>Close Virtual Atelier</span>
        </button>
      ) : (
        <Link href={`/shop/${product.slug || product.id}/`} className="tryon-back">
          <ArrowLeft size={15} strokeWidth={1.7} />
          <span>Back to Product</span>
        </Link>
      )}

      <section className="tryon-unsupported">
        <span className="tryon-unsupported-icon">
          <CameraOff size={30} strokeWidth={1.3} />
        </span>

        <span className="tryon-eyebrow">VIRTUAL TRY-ON</span>

        <h1>
          This piece is not part of the
          <em> virtual atelier.</em>
        </h1>

        <p>
          {product.name} sits outside the necklace, earring, ring and bracelet
          categories supported by live try-on. Its product page, pricing and
          checkout are unchanged.
        </p>

        <div className="tryon-unsupported-actions">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="tryon-action"
            >
              <ArrowLeft size={15} strokeWidth={1.7} />
              Return to Details
            </button>
          ) : (
            <Link href={`/shop/${product.slug || product.id}/`} className="tryon-action">
              <ArrowLeft size={15} strokeWidth={1.7} />
              Back to Product
            </Link>
          )}

          <Link href="/shop/" className="tryon-action is-outline">
            Explore the collection
            <ArrowUpRight size={14} strokeWidth={1.7} />
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function TryOnStudio({
  product,
  catalog,
  onClose,
  isModal,
}: {
  product: Product;
  catalog?: Product[];
  onClose?: () => void;
  isModal?: boolean;
}) {
  const initialAsset = getTryOnAssetForProduct(product);

  if (!initialAsset) {
    return <UnsupportedTryOn product={product} onClose={onClose} />;
  }

  return (
    <TryOnStudioInner
      product={product}
      initialAsset={initialAsset}
      catalog={catalog}
      onClose={onClose}
      isModal={isModal}
    />
  );
}
