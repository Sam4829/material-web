import {TemplateResult, nothing, svg} from 'lit';
import {barLayout} from '../tokens/bar-rules.js';
import {token} from '../tokens/tokens.js';
import {Plot} from '../internal/cartesian-chart.js';
import type {AxisOptions, ChartOptions, DataRow, Poi} from '../internal/types.js';
import {BarChartBase, barPath} from './bar-chart.js';

export interface RangeBarOptions extends ChartOptions {
  rangeBar?: {
    /** Field drawn as a marker across each bar (e.g. an average or current value). */
    markerMapsTo?: string;
    /** Tooltip label for the marker (default: the field name). */
    markerLabel?: string;
  };
}

/**
 * `<m3-range-bar-chart>`: floating bars spanning a low–high range per category.
 * Data follows carbon: `{group, key, value: [low, high]}`.
 * Orientation follows the axes: put the `labels` scale on `left` for horizontal bars.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3RangeBarChart extends BarChartBase {
  protected override readonly chartType: string = 'Range bar chart';
  protected override includeZero = false;
  declare options: RangeBarOptions;

  /** The axis that carries the `[low, high]` values. */
  private get valueConf(): AxisOptions {
    return this.orientation === 'horizontal' ? this.axes.bottom : this.axes.left;
  }

  /** `[low, high]` from a row (sorted), or null when the row has no valid range. */
  protected rangeOf(row: DataRow): [number, number] | null {
    const v = this.field(row, this.valueConf);
    if (!Array.isArray(v) || v.length !== 2) return null;
    const a = Number(v[0]), b = Number(v[1]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    return a <= b ? [a, b] : [b, a];
  }

  protected markerOf(row: DataRow): number | undefined {
    const f = this.options.rangeBar?.markerMapsTo;
    if (!f) return undefined;
    const m = Number(row[f]);
    return row[f] === undefined || row[f] === null || !Number.isFinite(m) ? undefined : m;
  }

  protected override valueExtent(rows: DataRow[]): [number, number] {
    let lo = Infinity, hi = -Infinity;
    for (const r of rows) {
      const range = this.rangeOf(r);
      if (range) { lo = Math.min(lo, range[0]); hi = Math.max(hi, range[1]); }
      const m = this.markerOf(r);
      if (m !== undefined) { lo = Math.min(lo, m); hi = Math.max(hi, m); }
    }
    return Number.isFinite(lo) ? [lo, hi] : [0, 1];
  }

  /**
   * The mark drawn for one range. `a` and `b` are the pixel positions of low and high along the value axis,
   * `v0`/`len` the sorted start and length, `start` the bar's offset across the slot. Dumbbell overrides this.
   */
  protected rangeBody(m: {vertical: boolean; start: number; thick: number; a: number; b: number; v0: number; len: number; color: string}): TemplateResult {
    const r = this.barRadius;
    const d = m.vertical ? barPath(m.start, m.v0, m.thick, m.len, 'all', r) : barPath(m.v0, m.start, m.len, m.thick, 'all', r);
    const origin = m.vertical ? '--_sx:1;--_sy:0;transform-origin:center' : '--_sx:0;--_sy:1;transform-origin:center';
    return svg`<path class="grow" d=${d} style="fill:${m.color};${origin}"></path>`;
  }

  protected override drawSeries(p: Plot): {content: TemplateResult; pois: Poi[]} {
    const vertical = p.orientation === 'vertical';
    const groups = this.visibleGroups;
    const multi = groups.length > 1;
    const layout = barLayout(p.band, groups.length);
    const markerLabel = this.options.rangeBar?.markerLabel ?? this.options.rangeBar?.markerMapsTo ?? 'Marker';
    const pois: Poi[] = [];
    const marks: TemplateResult[] = [];

    for (const row of this.visibleRows) {
      const range = this.rangeOf(row);
      if (!range) continue;
      const [lo, hi] = range;
      const g = row.group as string;
      const dv = p.domainOf(row);
      const thick = layout.thickness;
      const start = p.dpos(dv) - p.band / 2 + layout.offset(groups.indexOf(g));
      const a = p.vpos(lo), b = p.vpos(hi);
      const v0 = Math.min(a, b), len = Math.max(1, Math.abs(a - b));
      const c = this.colorOf(g);
      const m = this.markerOf(row);

      const items = [
        ...(multi ? [{label: g, value: '', color: c}] : []),
        {label: 'Low', value: this.valueText(lo, g), color: multi ? '' : c},
        {label: 'High', value: this.valueText(hi, g), color: ''},
        {label: 'Range', value: this.valueText(hi - lo, g), color: ''},
        ...(m !== undefined ? [{label: markerLabel, value: this.valueText(m, g), color: ''}] : []),
      ];
      const idx = pois.length;
      const title = this.domainLabel(dv);
      pois.push({
        ...(vertical ? {x: start + thick / 2, y: Math.min(a, b)} : {x: Math.max(a, b), y: start + thick / 2}),
        title, items, group: multi ? g : undefined, key: title,
        label: `${title}${multi ? `, ${g}` : ''}: ${this.valueText(lo, g)} to ${this.valueText(hi, g)}` +
          (m !== undefined ? `, ${markerLabel} ${this.valueText(m, g)}` : ''),
      });

      // Marker: a tick across the bar, with a surface halo so it reads on any fill.
      let marker: TemplateResult | typeof nothing = nothing;
      if (m !== undefined) {
        const at = p.vpos(m);
        const [x1, x2, y1, y2] = vertical ? [start - 3, start + thick + 3, at, at] : [at, at, start - 3, start + thick + 3];
        marker = svg`
          <line x1=${x1} x2=${x2} y1=${y1} y2=${y2} style="stroke:${token('mark-separator')};stroke-width:5;stroke-linecap:round;pointer-events:none"></line>
          <line x1=${x1} x2=${x2} y1=${y1} y2=${y2} style="stroke:${token('range-marker')};stroke-width:2;stroke-linecap:round;pointer-events:none"></line>`;
      }
      const body = this.rangeBody({vertical, start, thick, a, b, v0, len, color: c});
      marks.push(svg`<g class=${this.markClass(g, title)} @pointerenter=${() => this.activate(idx)}>${body}${marker}</g>`);
    }
    return {content: svg`<g>${marks}</g>`, pois};
  }
}

customElements.define('m3-range-bar-chart', M3RangeBarChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-range-bar-chart': M3RangeBarChart;
  }
}
