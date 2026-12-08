import {TemplateResult, nothing, svg} from 'lit';
import {area, curveLinear, curveMonotoneX, curveStepAfter, line} from 'd3-shape';

import {token} from '../tokens/tokens.js';
import {CartesianChart, Plot, keyOf} from '../internal/cartesian-chart.js';
import type {AxisOptions, ChartOptions, DataRow, Poi} from '../internal/types.js';

export interface LineOptions extends ChartOptions {
  /** Interpolation (default `linear`). */
  curve?: 'linear' | 'monotone' | 'step';
  /** Show point markers (default: on for lines with ≤ 40 points, off for areas). */
  points?: {enabled?: boolean; radius?: number};
  /** Interpolation of the band alone (range line); defaults to `curve`. `step` suits a reference range that changes in steps. */
  bandCurve?: 'linear' | 'monotone' | 'step';
}

export type Fill = 'none' | 'area' | 'stacked' | 'band';
/** One point of a series. `lo`/`hi` are the band bounds (band fill only). */
interface Pt { row: DataRow; dv: unknown; v: number; v0: number; v1: number; lo?: number; hi?: number }

const CURVES = {linear: curveLinear, monotone: curveMonotoneX, step: curveStepAfter};

/** Shared engine for line, area, stacked area and range line. Vertical orientation only. */
export class LineChartBase extends CartesianChart {
  protected readonly chartType: string = 'Line chart';
  protected fill: Fill = 'none';
  protected override usePointScale = true;
  protected override includeZero = false;
  protected override hoverMode = 'nearest-x' as const;
  declare options: LineOptions;

  protected defaultAxes(): {left: AxisOptions; bottom: AxisOptions} {
    return {left: {mapsTo: 'value', scaleType: 'linear'}, bottom: {mapsTo: 'key', scaleType: 'labels'}};
  }

  /** Row fields holding the band bounds (`band` fill only). */
  protected boundsKeys(): {lower: string; upper: string} {
    return {lower: 'min', upper: 'max'};
  }

  private bound(row: DataRow | undefined, key: string): number | undefined {
    const v = row?.[key];
    const n = Number(v);
    return v === undefined || v === null || !Number.isFinite(n) ? undefined : n;
  }

  /** Domain values in axis order, de-duplicated. */
  private domainValues(rows: DataRow[], domainOf: (r: DataRow) => unknown): unknown[] {
    const seen = new Map<string, unknown>();
    for (const r of rows) seen.set(keyOf(domainOf(r)), domainOf(r));
    const vals = [...seen.values()];
    if (this.axes.bottom.scaleType === 'labels') {
      const order = this.categories(domainOf);
      return vals.sort((a, b) => order.indexOf(String(a)) - order.indexOf(String(b)));
    }
    return vals.sort((a, b) => Number(a) - Number(b));
  }

  /** Per-group points; stacked areas accumulate in legend order. */
  private series(rows: DataRow[], domainOf: (r: DataRow) => unknown, valueOf: (r: DataRow) => number) {
    const keys = this.domainValues(rows, domainOf);
    const out = new Map<string, Pt[]>();
    const base = new Map<string, number>();
    const {lower, upper} = this.boundsKeys();
    // 100% stacked area: each x position is scaled by its total.
    const totals = new Map<string, number>();
    const pct = this.fill === 'stacked' && !!this.axes.left.percentage;
    if (pct) for (const r of rows) totals.set(keyOf(domainOf(r)), (totals.get(keyOf(domainOf(r))) ?? 0) + Math.abs(valueOf(r)));
    for (const g of this.visibleGroups) {
      const byKey = new Map(rows.filter((r) => r.group === g).map((r) => [keyOf(domainOf(r)), r]));
      const pts: Pt[] = [];
      for (const dv of keys) {
        const row = byKey.get(keyOf(dv));
        if (!row && this.fill !== 'stacked') continue;
        const v = row ? valueOf(row) : 0;
        const v0 = this.fill === 'stacked' ? base.get(keyOf(dv)) ?? 0 : 0;
        const share = pct ? 100 / (totals.get(keyOf(dv)) || 1) : 1;
        const v1 = this.fill === 'stacked' ? v0 + v * share : v;
        if (this.fill === 'stacked') base.set(keyOf(dv), v1);
        const pt: Pt = {row: row ?? {group: g}, dv, v, v0, v1};
        if (this.fill === 'band') {
          const a = this.bound(row, lower), b = this.bound(row, upper);
          if (a !== undefined && b !== undefined) { pt.lo = Math.min(a, b); pt.hi = Math.max(a, b); }
        }
        pts.push(pt);
      }
      out.set(g, pts);
    }
    return {keys, out};
  }

  protected override valueExtent(rows: DataRow[], p: {valueOf(r: DataRow): number}): [number, number] {
    if (this.fill === 'band') {
      // Include the bounds so the band never clips.
      let [min, max] = super.valueExtent(rows, p);
      const {lower, upper} = this.boundsKeys();
      for (const r of rows) for (const k of [lower, upper]) {
        const b = this.bound(r, k);
        if (b !== undefined) { min = Math.min(min, b); max = Math.max(max, b); }
      }
      return [min, max];
    }
    if (this.fill !== 'stacked') return super.valueExtent(rows, p);
    const {out} = this.series(rows, (r) => this.field(r, this.axes.bottom), p.valueOf);
    let max = 0, min = 0;
    for (const pts of out.values()) for (const q of pts) { max = Math.max(max, q.v1); min = Math.min(min, q.v1); }
    return [min, max];
  }

  protected drawSeries(p: Plot): {content: TemplateResult; pois: Poi[]} {
    const {keys, out} = this.series(this.visibleRows, p.domainOf, p.valueOf);
    const curve = CURVES[this.options.curve ?? 'linear'];
    const lineGen = line<Pt>().x((q) => p.dpos(q.dv)).y((q) => p.vpos(q.v1)).curve(curve);
    const areaGen = area<Pt>().x((q) => p.dpos(q.dv)).y0((q) => p.vpos(this.fill === 'stacked' ? q.v0 : Math.max(0, p.valueScale.domain()[0])))
      .y1((q) => p.vpos(q.v1)).curve(curve);
    const bandGen = area<Pt>().defined((q) => q.lo !== undefined && q.hi !== undefined)
      .x((q) => p.dpos(q.dv)).y0((q) => p.vpos(q.lo ?? 0)).y1((q) => p.vpos(q.hi ?? 0)).curve(CURVES[this.options.bandCurve ?? this.options.curve ?? 'linear']);
    const showPoints = this.options.points?.enabled ?? ((this.fill === 'none' || this.fill === 'band') && keys.length <= 40);
    const r = this.options.points?.radius ?? 3;
    const active = this.activePoi;
    const stacked = this.fill === 'stacked';

    // Solid colours only: a single area is one flat fill (area-opacity); stacked
    // bands are fully solid with no top line, divided by a thin background-coloured
    // separator (area-separator, drawn after all fills so every edge shows).
    const pointsOf = (pts: Pt[], c: string) => pts.map((q) => {
      const on = active?.key === keyOf(q.dv);
      if (!showPoints && !on) return nothing;
      return svg`<circle cx=${p.dpos(q.dv)} cy=${p.vpos(q.v1)} r=${on ? r + 2 : r}
        style="fill:${c};stroke:${token('mark-separator')};stroke-width:${on ? 2 : 1}"></circle>`;
    });
    const layers = [...out].map(([g, pts]) => {
      const c = this.colorOf(g);
      return svg`<g class=${this.markClass(g, undefined, {fade: true})}>
        ${this.fill === 'band' ? svg`<path class="band" d=${bandGen(pts) ?? ''}
          style="fill:${c};fill-opacity:${token('band-opacity')}"></path>` : nothing}
        ${this.fill === 'area' || stacked ? svg`<path class="area" d=${areaGen(pts) ?? ''}
          style=${stacked ? `fill:${c}` : `fill:${c};fill-opacity:${token('area-opacity')}`}></path>` : nothing}
        ${stacked ? nothing : svg`<path d=${lineGen(pts) ?? ''}
          style="fill:none;stroke:${c};stroke-width:2;stroke-linejoin:round;stroke-linecap:round"></path>`}
        ${stacked ? nothing : pointsOf(pts, c)}
      </g>`;
    });
    const separators = stacked ? [...out].map(([, pts]) => svg`<path class="area-separator" d=${lineGen(pts) ?? ''}
      style="fill:none;stroke:${token('mark-separator')};stroke-width:${token('area-separator')};stroke-linejoin:round;pointer-events:none"></path>`) : nothing;
    const stackedPoints = stacked
      ? [...out].map(([g, pts]) => svg`<g class="fade">${pointsOf(pts, this.colorOf(g))}</g>`) : nothing;

    const pois: Poi[] = keys.map((dv) => {
      const k = keyOf(dv);
      const items = [...out].flatMap(([g, pts]) => {
        const q = pts.find((x) => keyOf(x.dv) === k);
        if (!q || q.row.value === undefined) return [];
        const main = {label: g, value: this.valueText(q.v, g), color: this.colorOf(g), y: p.vpos(q.v1)};
        if (this.fill !== 'band' || q.lo === undefined || q.hi === undefined) return [main];
        const range = {label: out.size > 1 ? `${g} range` : 'Range',
          value: `${this.valueText(q.lo, g)} – ${this.valueText(q.hi, g)}`, color: '', y: Infinity};
        // (Infinity: the focus ring and tooltip anchor to line points, not the band edge.)
        return [main, range];
      });
      if (this.fill === 'stacked' && items.length > 1) {
        const total = [...out].reduce((s, [, pts]) => s + (pts.find((x) => keyOf(x.dv) === k)?.v ?? 0), 0);
        items.push({label: 'Total', value: this.valueText(total), color: '', y: Infinity});
      }
      const title = this.domainLabel(dv);
      return {
        x: p.dpos(dv), y: Math.min(...items.map((i) => i.y), p.h), title, key: k,
        items: items.map(({label, value, color}) => ({label, value, color})),
        label: `${title}: ${items.map((i) => `${i.label} ${i.value}`).join(', ')}`,
      };
    });

    return {content: svg`<g>${layers}${separators}${stackedPoints}</g>`, pois};
  }
}

/** `<m3-line-chart>`: one line per group over a category or time axis. */
export class M3LineChart extends LineChartBase {}

/** `<m3-area-chart>`: filled line(s) from the baseline; overlapping groups are translucent. */
export class M3AreaChart extends LineChartBase {
  protected override readonly chartType = 'Area chart';
  protected override fill: Fill = 'area';
  protected override includeZero = true;
}

/** `<m3-stacked-area-chart>`: groups stacked to show the total and each part. */
export class M3StackedAreaChart extends LineChartBase {
  protected override readonly chartType = 'Stacked area chart';
  protected override fill: Fill = 'stacked';
  protected override includeZero = true;
}

customElements.define('m3-line-chart', M3LineChart);
customElements.define('m3-area-chart', M3AreaChart);
customElements.define('m3-stacked-area-chart', M3StackedAreaChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-line-chart': M3LineChart;
    'm3-area-chart': M3AreaChart;
    'm3-stacked-area-chart': M3StackedAreaChart;
  }
}
