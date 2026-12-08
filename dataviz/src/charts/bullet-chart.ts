import {TemplateResult, nothing, svg} from 'lit';
import {BAR_RULES, barLayout} from '../tokens/bar-rules.js';
import {token} from '../tokens/tokens.js';
import {Plot} from '../internal/cartesian-chart.js';
import type {AxisOptions, ChartOptions, DataRow, Poi} from '../internal/types.js';
import {BarChartBase, BarVariant, barPath} from './bar-chart.js';

export interface BulletOptions extends ChartOptions {
  bullet?: {
    /** Row field holding the target (default `marker`). */
    markerMapsTo?: string;
    /** Row field holding the cumulative range limits, e.g. `[50, 75, 100]` (default `ranges`). */
    rangesMapsTo?: string;
    /** Tooltip label for the target (default `Target`). */
    markerLabel?: string;
  };
}

/** Band tints, darkest first. They are opacities of the `track` token, so brands re-theme them. */
const BAND_OPACITY = [1, 0.6, 0.3];

/**
 * `<m3-bullet-chart>`: one measure against a target and qualitative ranges (poor / ok / good).
 * Data: `{group, key, value, marker, ranges: [a, b, c]}`, where `ranges` are cumulative upper limits.
 * Horizontal by default; put the `labels` scale on `bottom` for vertical.
 * The bands use the full bar cap (16px) and the measure bar the compact thickness (8px).
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3BulletChart extends BarChartBase {
  protected override readonly chartType = 'Bullet chart';
  protected override variant: BarVariant = 'simple';
  declare options: BulletOptions;

  protected override defaultAxes(): {left: AxisOptions; bottom: AxisOptions} {
    return {left: {mapsTo: 'key', scaleType: 'labels'}, bottom: {mapsTo: 'value', scaleType: 'linear'}};
  }

  private num(row: DataRow, field: string): number | undefined {
    const v = row[field];
    const n = Number(v);
    return v === undefined || v === null || !Number.isFinite(n) ? undefined : n;
  }

  private ranges(row: DataRow): number[] {
    const v = row[this.options.bullet?.rangesMapsTo ?? 'ranges'];
    return Array.isArray(v) ? v.map(Number).filter(Number.isFinite).sort((a, b) => a - b) : [];
  }

  protected override valueExtent(rows: DataRow[], p: {valueOf(r: DataRow): number}): [number, number] {
    let [min, max] = super.valueExtent(rows, p);
    for (const r of rows) {
      for (const n of [this.num(r, this.options.bullet?.markerMapsTo ?? 'marker'), ...this.ranges(r)]) {
        if (n !== undefined) { min = Math.min(min, n); max = Math.max(max, n); }
      }
    }
    return [min, max];
  }

  protected override drawSeries(p: Plot): {content: TemplateResult; pois: Poi[]} {
    const vertical = p.orientation === 'vertical';
    const layout = barLayout(p.band, 1);
    const band = layout.thickness;                                       // 16px cap
    const measure = Math.min(BAR_RULES.compactThickness, band);          // 8px
    const markerLabel = this.options.bullet?.markerLabel ?? 'Target';
    const markerField = this.options.bullet?.markerMapsTo ?? 'marker';
    const r = this.barRadius;
    const pois: Poi[] = [];

    const rect = (v0: number, v1: number, off: number, thick: number, end: 'none' | 'top' | 'right') => {
      const a = p.vpos(v0), b = p.vpos(v1);
      const lo = Math.min(a, b), len = Math.abs(a - b);
      return vertical ? barPath(off, lo, thick, len, end === 'right' ? 'top' : end, r) : barPath(lo, off, len, thick, end, r);
    };

    const marks = this.visibleRows.map((row, i) => {
      const g = row.group as string;
      const dv = p.domainOf(row);
      const v = p.valueOf(row);
      const m = this.num(row, markerField);
      const ranges = this.ranges(row);
      const start = p.dpos(dv) - p.band / 2 + layout.offset(0);
      const inner = start + (band - measure) / 2;
      const c = this.colorOf(g);
      const bands = ranges.map((hi, k) => {
        const lo = k ? ranges[k - 1] : 0;
        const opacity = BAND_OPACITY[Math.min(ranges.length - 1 - k, BAND_OPACITY.length - 1)];
        return svg`<path d=${rect(lo, hi, start, band, k === ranges.length - 1 ? 'right' : 'none')}
          style="fill:${token('track')};fill-opacity:${opacity}"></path>`;
      });
      const tip = vertical ? {x: start + band / 2, y: p.vpos(v)} : {x: p.vpos(v), y: start + band / 2};
      pois.push({
        ...tip, title: this.domainLabel(dv), group: undefined, key: this.domainLabel(dv),
        items: [
          {label: g, value: this.valueText(v, g), color: c},
          ...(m !== undefined ? [{label: markerLabel, value: this.valueText(m, g), color: ''}] : []),
        ],
        label: `${this.domainLabel(dv)}: ${this.valueText(v, g)}` + (m !== undefined ? `, ${markerLabel} ${this.valueText(m, g)}` : ''),
      });
      let marker: TemplateResult | typeof nothing = nothing;
      if (m !== undefined) {
        const at = p.vpos(m);
        const [x1, x2, y1, y2] = vertical ? [start - 2, start + band + 2, at, at] : [at, at, start - 2, start + band + 2];
        marker = svg`
          <line x1=${x1} x2=${x2} y1=${y1} y2=${y2} style="stroke:${token('mark-separator')};stroke-width:5;stroke-linecap:round;pointer-events:none"></line>
          <line x1=${x1} x2=${x2} y1=${y1} y2=${y2} style="stroke:${token('range-marker')};stroke-width:2;stroke-linecap:round;pointer-events:none"></line>`;
      }
      return svg`<g class=${this.markClass(g, this.domainLabel(dv))} @pointerenter=${() => this.activate(i)}>
        ${bands}
        <path d=${rect(0, v, inner, measure, 'right')} style="fill:${c}"></path>
        ${marker}
      </g>`;
    });
    return {content: svg`<g>${marks}</g>`, pois};
  }
}

customElements.define('m3-bullet-chart', M3BulletChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-bullet-chart': M3BulletChart;
  }
}
