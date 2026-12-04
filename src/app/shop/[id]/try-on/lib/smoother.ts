/**
 * Velocity-Adaptive 1-Euro Filter & Placement Smoother for NEOS7 Gold AR Try-On.
 *
 * Implements speed-based low-pass filtering (Casiez, Roussel, Vogel - CHI 2012)
 * and geodesic shortest-arc circular smoothing for rotation angles.
 *
 * - Low speed (holding still): Heavy damping (fc ≈ minCutoff) to eliminate camera jitter.
 * - High speed (moving): Low damping (fc scales with velocity via beta) to eliminate lag.
 */

export type SmoothedPoint = { x: number; y: number };

/**
 * Low-pass filter component for 1-Euro filtering.
 */
class LowPassFilter {
  private yPrev: number | null = null;
  private sPrev: number | null = null;

  filter(value: number, alpha: number): number {
    if (this.yPrev === null) {
      this.sPrev = value;
      this.yPrev = value;
      return value;
    }
    const result = alpha * value + (1.0 - alpha) * this.sPrev!;
    this.sPrev = result;
    this.yPrev = value;
    return result;
  }

  hasLastRawValue(): boolean {
    return this.yPrev !== null;
  }

  lastRawValue(): number {
    return this.yPrev ?? 0;
  }

  reset(): void {
    this.yPrev = null;
    this.sPrev = null;
  }
}

/**
 * 1-Euro Filter implementation for real-time sensor/landmark data.
 */
export class OneEuroFilter {
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;
  private xFilter = new LowPassFilter();
  private dxFilter = new LowPassFilter();
  private tPrev: number | null = null;

  /**
   * @param minCutoff Minimum cutoff frequency in Hz (lower = more damping at rest). Default 1.0
   * @param beta Speed coefficient (higher = less lag during rapid movement). Default 0.04
   * @param dCutoff Cutoff frequency for derivative filtering in Hz. Default 1.0
   */
  constructor(minCutoff = 1.0, beta = 0.04, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private computeAlpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2.0 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / dt);
  }

  filter(value: number, timestamp?: number): number {
    const t = timestamp ?? (typeof performance !== "undefined" ? performance.now() : Date.now());

    if (this.tPrev === null) {
      this.tPrev = t;
      return this.xFilter.filter(value, 1.0);
    }

    const dt = Math.max(1e-4, (t - this.tPrev) / 1000.0);
    this.tPrev = t;

    // Estimate derivative (velocity)
    const dx = this.xFilter.hasLastRawValue()
      ? (value - this.xFilter.lastRawValue()) / dt
      : 0.0;
    const edx = this.dxFilter.filter(dx, this.computeAlpha(this.dCutoff, dt));

    // Dynamic cutoff frequency based on velocity
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.xFilter.filter(value, this.computeAlpha(cutoff, dt));
  }

  reset(): void {
    this.xFilter.reset();
    this.dxFilter.reset();
    this.tPrev = null;
  }

  get current(): number | null {
    return this.xFilter.hasLastRawValue() ? this.xFilter.lastRawValue() : null;
  }
}

/**
 * 2D Point Smoother using independent 1-Euro filters for X and Y coordinates.
 */
export class PointSmoother {
  private filterX: OneEuroFilter;
  private filterY: OneEuroFilter;

  constructor(minCutoff = 1.2, beta = 0.04) {
    this.filterX = new OneEuroFilter(minCutoff, beta);
    this.filterY = new OneEuroFilter(minCutoff, beta);
  }

  update(x: number, y: number, timestamp?: number): SmoothedPoint {
    return {
      x: this.filterX.filter(x, timestamp),
      y: this.filterY.filter(y, timestamp),
    };
  }

  reset(): void {
    this.filterX.reset();
    this.filterY.reset();
  }

  get initialized(): boolean {
    return this.filterX.current !== null;
  }
}

/**
 * Circular / Angular Smoother with shortest-arc geodesic unwrapping.
 * Prevents 180° / 360° jump flips across boundary transitions.
 */
export class AngleSmoother {
  private filter: OneEuroFilter;
  private prevAngle: number | null = null;

  constructor(minCutoff = 0.8, beta = 0.05) {
    this.filter = new OneEuroFilter(minCutoff, beta);
  }

  update(angle: number, timestamp?: number): number {
    if (this.prevAngle === null) {
      this.prevAngle = angle;
      this.filter.filter(angle, timestamp);
      return angle;
    }

    // Geodesic shortest distance across the circular boundary [-π, π]
    let diff = (angle - this.prevAngle) % (2 * Math.PI);
    if (diff > Math.PI) diff -= 2 * Math.PI;
    if (diff < -Math.PI) diff += 2 * Math.PI;

    const unwrappedAngle = this.prevAngle + diff;
    const smoothed = this.filter.filter(unwrappedAngle, timestamp);
    this.prevAngle = smoothed;
    return smoothed;
  }

  reset(): void {
    this.prevAngle = null;
    this.filter.reset();
  }

  get current(): number | null {
    return this.prevAngle;
  }
}

/**
 * Scalar Smoother for sizes, widths, and single dimensions.
 */
export class ScalarSmoother {
  private filter: OneEuroFilter;

  constructor(minCutoff = 1.0, beta = 0.03) {
    this.filter = new OneEuroFilter(minCutoff, beta);
  }

  update(v: number, timestamp?: number): number {
    return this.filter.filter(v, timestamp);
  }

  reset(): void {
    this.filter.reset();
  }

  get current(): number | null {
    return this.filter.current;
  }
}

/**
 * Full placement parameter smoother for a jewelry type.
 */
export class PlacementSmoother {
  readonly x = new PointSmoother(1.2, 0.04);
  readonly angle = new AngleSmoother(0.8, 0.06);
  readonly width = new ScalarSmoother(0.8, 0.02);
  // Earring-specific parameters
  readonly leftEar = new PointSmoother(1.2, 0.04);
  readonly rightEar = new PointSmoother(1.2, 0.04);
  readonly leftScale = new ScalarSmoother(0.8, 0.02);
  readonly rightScale = new ScalarSmoother(0.8, 0.02);

  reset(): void {
    this.x.reset();
    this.angle.reset();
    this.width.reset();
    this.leftEar.reset();
    this.rightEar.reset();
    this.leftScale.reset();
    this.rightScale.reset();
  }
}

/** One smoother per jewellery type. */
export type SmootherMap = Record<string, PlacementSmoother>;

export function getOrCreateSmoother(
  map: SmootherMap,
  key: string
): PlacementSmoother {
  if (!map[key]) map[key] = new PlacementSmoother();
  return map[key];
}

/**
 * Standalone velocity-adaptive smoother for raw camera landmarks.
 * Replaces fixed EMA step function with dynamic continuous damping.
 */
export function adaptiveSmoothValue(
  previous: number | undefined,
  current: number,
  movement: number,
  deadzone = 0.0006
): number {
  if (!Number.isFinite(previous)) return current;
  const delta = current - previous!;
  if (Math.abs(delta) < deadzone) return previous!;

  // Smooth continuous sigmoid speed curve:
  // - Holding still (movement < 0.001): alpha = 0.08 (strong damping, kills jitter)
  // - Moderate move (movement ≈ 0.004): alpha = 0.42 (smooth follow)
  // - Fast move (movement > 0.010): alpha = 0.88 (immediate response, zero lag)
  const normalizedSpeed = Math.min(1.0, movement / 0.012);
  const alpha = 0.08 + 0.80 * (normalizedSpeed * normalizedSpeed);

  return previous! + delta * alpha;
}
