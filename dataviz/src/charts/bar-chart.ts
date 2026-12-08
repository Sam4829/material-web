import {TemplateResult, svg} from 'lit';
import {BAR_RULES, barLayout} from '../tokens/bar-rules.js';
import {token} from '../tokens/tokens.js';
import {CartesianChart, Plot, keyOf} from '../internal/cartesian-chart.js';
import type {AxisOptions, DataRow, Poi} from '../internal/types.js';

/** Default data-end radius (M3 corner-extra-small). Charts read the themed value via `barRadius`. */
export const BAR_RADIUS = BAR_RULES.radius;

type End = 'top' | 'bottom' | 'left' | 'right' | 'none' | 'all';

/** Rect path with only the data-end corners rounded (`all` rounds both ends, for floating bars). */
export function barPath(x: number, y: number, w: number, h: number, end: End, radius: number = BAR_RADIUS) {
  if (w <= 0 || h <= 0) return '';
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  if (end === 'none' || r === 0) return `M${x},${y}h${w}v${h}h${-w}Z`;
  const a = (dx: number, dy: number) => `a${r},${r} 0 0 1 ${dx},${dy}`;
  switch (end) {
    case 'top': return `M${x},${y + h}V${y + r}${a(r, -r)}H${x + w - r}${a(r, r)}V${y + h}Z`;
    case 'bottom': return `M${x},${y}H${x + w}V${y + h - r}${a(-r, r)}H${x + r}${a(-r, -r)}Z`;
    case 'right': return `M${x},${y}H${x + w - r}${a(r, r)}V${y + h - r}${a(-r, r)}H${x}Z`;
    case 'left': return `M${x + w},${y}V${y + h}H${x + r}${a(-r, -r)}V${y + r}${a(r, -r)}Z`;
    case 'all': return `M${x + r},${y}H${x + w - r}${a(r, r)}V${y + h - r}${a(-r, r)}H${x + r}${a(-r, -r)}V${y + r}${a(r, -r)}Z`;
  }
}

export type BarVariant = 'simple' | 'grouped' | 'stacked';

interface Seg { row: DataRow; group: string; cat: string; v0: number; v1: number; total?: number; top: boolean }

/**
 * Bar chart. Orientation follows the axes, as in carbon: put the `labels`
 * scale on `left` for horizontal bars.
 */
export class BarChartBase extends CartesianChart {
  protected readonly chartType: string = 'Bar chart';
  protected variant: BarVariant = 'simple';

  protected defaultAxes(): {left: AxisOptions; bottom: AxisOptions} {
    return {left: {mapsTo: 'value', scaleType: 'linear'}, bottom: {mapsTo: 'key', scaleType: 'labels'}};
  }

  protected override valueExtent(rows: DataRow[], p: {valueOf(r: DataRow): number}): [number, number] {
    if (this.variant !== 'stacked') return super.valueExtent(rows, p);
    const segs = this.stack(rows, (r) => this.field(r, this.orientation === 'horizontal' ? this.axes.left : this.axes.bottom), p.valueOf);
    let min = 0, max = 0;
    for (const s of segs) { min = Math.min(min, s.v1, s.v0); max = Math.max(max, s.v1, s.v0); }
    return [min, max];
  }

  /** True when the value axis is a 100% stack (`axes.<value axis>.percentage`). */
  protected get percent(): boolean {
    return this.variant === 'stacked' && !!(this.orientation === 'horizontal' ? this.axes.bottom : this.axes.left).percentage;
  }

  /** Diverging stack: positives build up from 0, negatives build down. */
  protected stack(rows: DataRow[], domainOf: (r: DataRow) => unknown, valueOf: (r: DataRow) => number): Seg[] {
    const segs: Seg[] = [];
    const byCat = new Map<string, DataRow[]>();
    for (const r of rows) {
      const k = keyOf(domainOf(r));
      byCat.set(k, [...(byCat.get(k) ?? []), r]);
    }
    for (const [cat, rs] of byCat) {
      let pos = 0, neg = 0;
      const total = rs.reduce((s, r) => s + valueOf(r), 0);
      // 100% stacks scale every segment by the category's absolute total.
      const k = this.percent ? 100 / (rs.reduce((s, r) => s + Math.abs(valueOf(r)), 0) || 1) : 1;
      const ordered = this.visibleGroups.flatMap((g) => rs.filter((r) => r.group === g));
      const catSegs: Seg[] = ordered.map((row) => {
        const v = valueOf(row) * k;
        const v0 = v >= 0 ? pos : neg;
        if (v >= 0) pos += v; else neg += v;
        return {row, group: row.group as string, cat, v0, v1: v >= 0 ? pos : neg, total, top: false};
      });
      // Round the outermost segment on each side.
      const lastPos = [...catSegs].reverse().find((s) => s.v1 > s.v0);
      const lastNeg = [...catSegs].reverse().find((s) => s.v1 < s.v0);
      if (lastPos) lastPos.top = true;
      if (lastNeg) lastNeg.top = true;
      segs.push(...catSegs);
    }
    return segs;
  }

  protected drawSeries(p: Plot): {content: TemplateResult; pois: Poi[]} {
    const rows = this.visibleRows;
    const vertical = p.orientation === 'vertical';
    const groups = this.visibleGroups;
    // Thickness, gaps and caps come from the bar rules (src/tokens/bar-rules.ts).
    const layout = barLayout(p.band, this.variant === 'grouped' ? groups.length : 1);

    let segs: Seg[];
    if (this.variant === 'stacked') {
      segs = this.stack(rows, p.domainOf, p.valueOf);
    } else {
      segs = rows.map((row) => ({
        row, group: row.group as string, cat: keyOf(p.domainOf(row)), v0: 0, v1: p.valueOf(row), top: true,
      }));
    }

    const pois: Poi[] = [];
    const marks = segs.map((s, i) => {
      const dv = p.domainOf(s.row);
      const thick = layout.thickness;
      const start = p.dpos(dv) - p.band / 2 + layout.offset(this.variant === 'grouped' ? groups.indexOf(s.group) : 0);
      const a = p.vpos(s.v0), b = p.vpos(s.v1);
      const lo = Math.min(a, b), len = Math.abs(a - b);
      const neg = s.v1 < s.v0;
      const end = !s.top ? 'none' : vertical ? (neg ? 'bottom' : 'top') : (neg ? 'left' : 'right');
      const r = this.barRadius;
      const d = vertical ? barPath(start, lo, thick, len, end, r) : barPath(lo, start, len, thick, end, r);
      const value = p.valueOf(s.row);
      const items = [{label: s.group, value: this.valueText(value, s.group), color: this.colorOf(s.group)}];
      if (this.percent) items.push({label: 'Share', value: `${this.valueText(Math.abs(s.v1 - s.v0))}%`, color: ''});
      if (this.variant === 'stacked' && groups.length > 1 && !this.percent) items.push({label: 'Total', value: this.valueText(s.total ?? 0), color: ''});
      const tip = vertical ? {x: start + thick / 2, y: neg ? lo + len : lo} : {x: neg ? lo : lo + len, y: start + thick / 2};
      pois.push({
        ...tip, title: this.domainLabel(dv), items, group: groups.length > 1 ? s.group : undefined, key: s.cat,
        label: `${this.domainLabel(dv)}, ${s.group}: ${this.valueText(value, s.group)}`,
      });
      const origin = vertical ? `--_sx:1;--_sy:0;transform-origin:${neg ? 'top' : 'bottom'}` : `--_sx:0;--_sy:1;transform-origin:${neg ? 'right' : 'left'}`;
      return svg`<path d=${d} class=${this.markClass(s.group, s.cat, {grow: true})}
        style="fill:${this.colorOf(s.group)};${origin};${this.variant === 'stacked' ? `stroke:${token('mark-separator')};stroke-width:${BAR_RULES.segmentGap}` : ''}"
        @pointerenter=${() => this.activate(i)}></path>`;
    });
    return {content: svg`<g>${marks}</g>`, pois};
  }
}

/**
 * `<m3-bar-chart>`: simple bars, vertical or horizontal.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3BarChart extends BarChartBase {}

/** `<m3-grouped-bar-chart>`: one bar per group, side by side in each category. */
export class M3GroupedBarChart extends BarChartBase {
  protected override readonly chartType = 'Grouped bar chart';
  protected override variant: BarVariant = 'grouped';
}

/** `<m3-stacked-bar-chart>`: groups stacked per category (diverging for negatives). */
export class M3StackedBarChart extends BarChartBase {
  protected override readonly chartType = 'Stacked bar chart';
  protected override variant: BarVariant = 'stacked';
}

customElements.define('m3-bar-chart', M3BarChart);
customElements.define('m3-grouped-bar-chart', M3GroupedBarChart);
customElements.define('m3-stacked-bar-chart', M3StackedBarChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-bar-chart': M3BarChart;
    'm3-grouped-bar-chart': M3GroupedBarChart;
    'm3-stacked-bar-chart': M3StackedBarChart;
  }
}
