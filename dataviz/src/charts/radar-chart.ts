import {svg} from 'lit';
import {scaleLinear} from 'd3-scale';
import {token} from '../tokens/tokens.js';
import {BaseChart, DrawResult} from '../internal/base-chart.js';
import {formatTick, textWidth} from '../internal/format.js';
import type {ChartOptions, DataRow, Poi} from '../internal/types.js';

export interface RadarOptions extends ChartOptions {
  radar?: {
    /** Value at the outer ring (default: the largest value, rounded up to a tidy number). */
    max?: number;
    /** Fill each polygon with its series colour at `--m3-chart-area-opacity` (default true). */
    fill?: boolean;
  };
}

/**
 * `<m3-radar-chart>`: several measures per group on spokes around a centre (carbon `radar`).
 * Data: `{group, key, value}`, where `key` is the spoke. Keep to about 3–8 spokes and 2–4 groups,
 * because polygons are hard to compare beyond that; use grouped bars otherwise.
 * The scale starts at 0 on every spoke and the rings are evenly spaced.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3RadarChart extends BaseChart {
  protected readonly chartType = 'Radar chart';
  declare options: RadarOptions;

  private get spokes(): string[] {
    return [...new Set(this.rows.map((r) => String(r.key ?? '')))];
  }

  protected draw(width: number, height: number): DrawResult {
    const spokes = this.spokes;
    const n = spokes.length;
    if (n < 3) return {content: svg``, pois: []};
    const rows = this.visibleRows;
    const rawMax = this.options.radar?.max ?? Math.max(0, ...rows.map((r) => Number(r.value ?? 0)));
    const scale = scaleLinear().domain([0, rawMax || 1]).nice(4);
    const max = scale.domain()[1];
    const rings = scale.ticks(4).filter((t) => t > 0);

    const labelW = Math.max(...spokes.map((s) => textWidth(s)));
    const R = Math.max(20, Math.min((width - 2 * (labelW + 16)) / 2, (height - 2 * 28) / 2));
    const cx = width / 2, cy = height / 2;
    const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const at = (i: number, v: number): [number, number] => {
      const rr = (Math.max(0, v) / max) * R;
      return [cx + rr * Math.cos(angle(i)), cy + rr * Math.sin(angle(i))];
    };
    const ring = (t: number) => spokes.map((_, i) => at(i, t).join(',')).join(' ');

    const grid = svg`<g aria-hidden="true">
      ${rings.map((t) => svg`<polygon class="grid-line" points=${ring(t)} style="fill:none"></polygon>`)}
      ${spokes.map((_, i) => { const [x, y] = at(i, max); return svg`<line class="grid-line" x1=${cx} y1=${cy} x2=${x} y2=${y}></line>`; })}
      ${rings.map((t) => { const [x, y] = at(0, t); return svg`<text class="tick" x=${x - 4} y=${y + 3} text-anchor="end" style="paint-order:stroke;stroke:${token('surface')};stroke-width:3px">${formatTick(t)}</text>`; })}
      ${spokes.map((s, i) => {
        const a = angle(i), [x, y] = [cx + (R + 10) * Math.cos(a), cy + (R + 10) * Math.sin(a)];
        const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
        return svg`<text class="tick" x=${x} y=${y} dy=${Math.sin(a) > 0.2 ? '0.8em' : Math.sin(a) < -0.2 ? '-0.2em' : '0.32em'} text-anchor=${anchor}>${s}</text>`;
      })}
    </g>`;

    const pois: Poi[] = [];
    const filled = this.options.radar?.fill ?? true;
    const layers = this.visibleGroups.map((g) => {
      const c = this.colorOf(g);
      const byKey = new Map<string, DataRow>(rows.filter((r) => r.group === g).map((r) => [String(r.key ?? ''), r]));
      const pts = spokes.map((s, i) => {
        const row = byKey.get(s);
        const v = Number(row?.value ?? 0);
        return {s, i, v, has: !!row, p: at(i, v)};
      });
      const dots = pts.filter((q) => q.has).map((q) => {
        const idx = pois.length;
        pois.push({
          x: q.p[0], y: q.p[1], title: q.s, group: g, items: [{label: g, value: this.valueText(q.v, g), color: c}],
          label: `${q.s}, ${g}: ${this.valueText(q.v, g)}`,
        });
        return svg`<circle cx=${q.p[0]} cy=${q.p[1]} r=${this.activeIndex === idx ? 5 : 3}
          style="fill:${c};stroke:${token('mark-separator')};stroke-width:1"></circle>
          <circle cx=${q.p[0]} cy=${q.p[1]} r="10" style="fill:transparent" @pointerenter=${() => this.activate(idx)}></circle>`;
      });
      const poly = pts.map((q) => q.p.join(',')).join(' ');
      return svg`<g class=${this.markClass(g)}>
        <polygon points=${poly} style="fill:${filled ? c : 'none'};fill-opacity:${token('area-opacity')};stroke:${c};stroke-width:2;stroke-linejoin:round"></polygon>
        ${dots}
      </g>`;
    });
    return {content: svg`${grid}${layers}`, pois};
  }
}

customElements.define('m3-radar-chart', M3RadarChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-radar-chart': M3RadarChart;
  }
}
