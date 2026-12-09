/**
 * Maths for `<m3-lab-result-bar>`. Pure functions, no DOM, so stories and tests
 * can show the same numbers the component draws.
 *
 * Rule 1, standard range only (true to scale):
 *   position % = (x − min) ÷ (max − min) × 100, for the dividers (low, high) and the marker.
 *   No min/max: W = high − low (one limit: W = limit), min = max(0, low − W), max = high + W.
 *
 * Rule 2, thresholds present (equal width):
 *   width = 100 ÷ n, position % = (i + f) × width, f = (value − a) ÷ (b − a)
 *   where i is the division holding the value and a, b are its edges.
 *   With more than one green zone, the last green is drawn in a darker green.
 */

export type ZoneTone = 'good' | 'caution' | 'low' | 'crit';

export interface Zone {
  label: string;
  tone: ZoneTone;
  /** Set by thresholdBar on the last green when there is more than one green zone. */
  dark?: boolean;
}

export interface BarModel {
  rule: 1 | 2;
  /** Decimals of the value (for the value and the distance text). */
  decimals: number;
  /** min, the limits or thresholds, max. */
  edges: number[];
  /** Divider positions in %, one per edge (0 … 100). */
  cuts: number[];
  zones: Zone[];
  /** Index of the zone holding the value. */
  index: number;
  /** Marker position in %, clamped to 0–100. */
  marker: number;
  /** Unclamped position in %. */
  raw: number;
  /** Set when the value is outside min–max: the marker pins to that end. */
  pinned: 'start' | 'end' | null;
}

export interface RangeModel extends BarModel {
  rule: 1;
  status: 'below' | 'within' | 'above';
  min: number;
  max: number;
  span: number;
  /** W used for the default ends. */
  w: number;
  autoMin: boolean;
  autoMax: boolean;
  /** Limit the value is outside of, and the distance to it. */
  limit: number | null;
  distance: number | null;
}

export interface ThresholdModel extends BarModel {
  rule: 2;
  /** Number of divisions. */
  n: number;
  /** Width of each division in %. */
  width: number;
  /** Edges of the value's division. */
  a: number;
  b: number;
  /** Fraction inside the division, clamped to 0–1. */
  f: number;
  /** Index of the first green zone. */
  good: number;
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const isNum = (x: unknown): x is number => typeof x === 'number' && !Number.isNaN(x);

/** Decimal places of a number as written (12.0 counts as 0, 5.6 as 1). */
export function decimalsOf(...xs: Array<number | null | undefined>): number {
  return Math.max(0, ...xs.filter(isNum).map((x) => (String(x).split('.')[1] ?? '').length));
}

export function rangeBar(input: {
  value: number; low?: number | null; high?: number | null; min?: number | null; max?: number | null;
}): RangeModel {
  const {value} = input;
  const low = isNum(input.low) ? input.low : null;
  const high = isNum(input.high) ? input.high : null;
  if (low === null && high === null) throw new Error('rangeBar needs a low or a high limit');
  const decimals = decimalsOf(value, low, high);
  const w = low !== null && high !== null ? high - low : (low ?? high)!;
  const autoMin = !isNum(input.min), autoMax = !isNum(input.max);
  const min = autoMin ? Math.max(0, (low ?? high)! - w) : input.min!;
  const max = autoMax ? (high ?? low)! + w : input.max!;
  const span = max - min || 1;
  const pos = (x: number) => ((x - min) / span) * 100;

  const edges = [min];
  const zones: Zone[] = [];
  if (low !== null) { zones.push({label: 'Below', tone: 'low'}); edges.push(low); }
  zones.push({label: 'Within', tone: 'good'});
  if (high !== null) { zones.push({label: 'Above', tone: 'low'}); edges.push(high); }
  edges.push(max);

  // Both limits count as within.
  let status: RangeModel['status'] = 'within', index = low !== null ? 1 : 0, limit: number | null = null;
  if (low !== null && value < low) { status = 'below'; index = 0; limit = low; }
  else if (high !== null && value > high) { status = 'above'; index = zones.length - 1; limit = high; }
  const distance = limit === null ? null
    : Math.max(+Math.abs(value - limit).toFixed(decimals), 10 ** -decimals);

  const raw = pos(value);
  return {
    rule: 1, decimals, edges, cuts: edges.map((e) => clamp(pos(e), 0, 100)), zones, index,
    marker: clamp(raw, 0, 100), raw, pinned: value < min ? 'start' : value > max ? 'end' : null,
    status, min, max, span, w, autoMin, autoMax, limit, distance,
  };
}

export function thresholdBar(input: {
  value: number; min: number; max: number; thresholds: number[]; zones: Zone[];
}): ThresholdModel {
  const {value, min, max, thresholds} = input;
  const greens = input.zones.flatMap((z, k) => (z.tone === 'good' ? [k] : []));
  const lastGreen = greens.length > 1 ? greens[greens.length - 1] : -1;
  const zones = input.zones.map((z, k) => ({label: z.label, tone: z.tone, ...(k === lastGreen ? {dark: true} : {})}));
  const n = zones.length;
  if (thresholds.length !== n - 1) throw new Error('thresholdBar needs one threshold fewer than zones');
  const width = 100 / n;
  const edges = [min, ...thresholds, max];
  const g = zones.findIndex((z) => z.tone === 'good');
  const good = g < 0 ? 0 : g;
  // A value on a boundary goes to the side nearer green.
  let i = 0;
  for (let k = 1; k < n; k++) {
    if (value > edges[k] || (value === edges[k] && k <= good)) i = k;
  }
  const a = edges[i], b = edges[i + 1];
  const rawF = (value - a) / (b - a || 1);
  const f = clamp(rawF, 0, 1);
  return {
    rule: 2, decimals: decimalsOf(value), edges, cuts: edges.map((_, k) => k * width), zones, index: i,
    marker: (i + f) * width, raw: (i + rawF) * width,
    pinned: value < min ? 'start' : value > max ? 'end' : null,
    n, width, a, b, f, good,
  };
}
