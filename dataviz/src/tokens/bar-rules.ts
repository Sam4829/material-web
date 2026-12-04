/**
 * Bar rules: the single source of truth for bar thickness, gaps and corners.
 * Every bar-shaped mark (bar, grouped, stacked, range, histogram, compact
 * range, bullet) and the stem and dot of lollipop and dumbbell marks reads these values. The human-readable version is the
 * "Foundations / Bar rules" page in Storybook; keep the two in sync.
 */
export const BAR_RULES = {
  /** Thickest any bar may be, single or grouped. Extra space becomes gap, never a wider bar. */
  maxThickness: 16,
  /** Thinnest a bar may be. Below this, use fewer categories or a line chart. */
  minThickness: 4,
  /** Share of each category slot left as gap (bar takes the rest). */
  slotGap: 0.35,
  /** Gap between bars inside one group. */
  groupGap: 2,
  /** Gap between stacked segments (drawn in the surface colour). */
  segmentGap: 1,
  /** Gap between touching bars (histogram bins). */
  touchingGap: 1,
  /** Corner radius on the data end (md.sys.shape.corner.extra-small). */
  radius: 4,
  /** Corner radius for touching bars (histogram). */
  touchingRadius: 2,
  /** Track/bar thickness for compact, inline bars. */
  compactThickness: 8,
  /** Stem (line) width for lollipop and dumbbell marks. */
  stemWidth: 2,
  /** Dot diameter for lollipop and dumbbell marks (never wider than the bar cap). */
  dotDiameter: 12,
} as const;

/**
 * Thickness and offsets for `count` bars sharing one category slot of `slot` px.
 * Each bar is up to `maxThickness` (several bars sit `groupGap` apart), and the
 * cluster is centred in the slot. Never thinner than `minThickness` unless the slot is.
 */
export function barLayout(slot: number, count: number): {thickness: number; offset(i: number): number} {
  const n = Math.max(1, count);
  const gap = n > 1 ? BAR_RULES.groupGap : 0;
  const fit = (slot - gap * (n - 1)) / n;
  const thickness = Math.max(Math.min(fit, BAR_RULES.maxThickness), Math.min(BAR_RULES.minThickness, fit));
  const cluster = thickness * n + gap * (n - 1);
  const start = (slot - cluster) / 2;
  return {thickness, offset: (i) => start + i * (thickness + gap)};
}
