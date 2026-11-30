export const CHART_WIDTH = 600;
export const CHART_HEIGHT = 240;

const PAD_TOP = 16;
const PAD_BOTTOM = 36;
const PAD_Y_AXIS = 56;
const PAD_EDGE = 20;

export interface PlotBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  yAxisX: number;
}

/** Computes SVG plot bounds, flipping the Y-axis gutter to the right in RTL. */
export function getPlotBounds(isRtl: boolean): PlotBounds {
  const left = isRtl ? PAD_EDGE : PAD_Y_AXIS;
  const right = isRtl ? CHART_WIDTH - PAD_Y_AXIS : CHART_WIDTH - PAD_EDGE;
  const top = PAD_TOP;
  const bottom = CHART_HEIGHT - PAD_BOTTOM;
  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
    yAxisX: isRtl ? right : left,
  };
}

/** Computes a clean non-negative Y-axis ceiling and evenly spaced reference ticks for geometry only. */
export function computeScale(
  values: readonly number[],
  steps = 4,
): { max: number; ticks: number[] } {
  const peak = values.reduce((acc, v) => (v > acc ? v : acc), 0);
  if (peak <= 0) {
    return { max: steps, ticks: Array.from({ length: steps + 1 }, (_, i) => i) };
  }
  const rawStep = peak / steps;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  const niceFactor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  const step = niceFactor * magnitude;
  const max = step * steps;
  const ticks = Array.from({ length: steps + 1 }, (_, i) => Math.round(step * i * 100) / 100);
  return { max, ticks };
}

/** Maps a line-series index onto the horizontal plot axis, mirroring in RTL. */
export function mapLineX(index: number, count: number, bounds: PlotBounds, isRtl: boolean): number {
  if (count <= 1) return bounds.left + bounds.width / 2;
  const ratio = index / (count - 1);
  return isRtl ? bounds.right - ratio * bounds.width : bounds.left + ratio * bounds.width;
}

/** Maps a numeric value onto the vertical plot axis. */
export function mapY(value: number, max: number, bounds: PlotBounds): number {
  const clamped = Math.max(0, Math.min(value, max));
  return bounds.bottom - (clamped / max) * bounds.height;
}

export interface BarRect {
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
}

/** Computes responsive bar rectangles along the plot width, mirrored in RTL. */
export function computeBarRects(
  values: readonly number[],
  max: number,
  bounds: PlotBounds,
  isRtl: boolean,
): BarRect[] {
  const count = values.length;
  const slotWidth = bounds.width / count;
  const barWidth = Math.max(8, Math.min(48, slotWidth * 0.64));
  const offset = (slotWidth - barWidth) / 2;
  return values.map((value, index) => {
    const slotIndex = isRtl ? count - 1 - index : index;
    const x = bounds.left + slotIndex * slotWidth + offset;
    const y = mapY(value, max, bounds);
    return {
      x,
      y,
      width: barWidth,
      height: Math.max(2, bounds.bottom - y),
      centerX: x + barWidth / 2,
    };
  });
}

/** Picks up to five evenly distributed X-axis tick indices to avoid crowding. */
export function pickAxisIndices(count: number): number[] {
  if (count <= 5) return Array.from({ length: count }, (_, i) => i);
  const last = count - 1;
  return [0, Math.round(last * 0.25), Math.round(last * 0.5), Math.round(last * 0.75), last];
}
