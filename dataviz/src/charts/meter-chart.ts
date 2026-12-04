import {svg} from 'lit';
import {BAR_RULES} from '../tokens/bar-rules.js';
import {token} from '../tokens/tokens.js';
import {BaseChart, DrawResult} from '../internal/base-chart.js';
import type {ChartOptions, Poi} from '../internal/types.js';

export type MeterStatus = 'good' | 'warn' | 'bad';

export interface MeterOptions extends ChartOptions {
  meter?: {
    /** Value that fills the track (default 100, shown as a percentage). */
    max?: number;
    /** Colour the bar by where its value falls. Ranges are `[from, to)`, last one inclusive. */
    status?: {ranges: Array<{range: [number, number]; status: MeterStatus}>};
  };
}

const ROW = 40;
const LABEL: Record<MeterStatus, string> = {good: 'Good', warn: 'Warning', bad: 'Critical'};

/**
 * `<m3-meter-chart>`: one value against a full track, one row per group (carbon `meter`).
 * Data: `[{group: 'Storage', value: 62}]`. Tracks and bars are the 8px compact thickness with pill ends,
 * the same marks as `<m3-compact-range-bar>`, so a meter sits well beside table rows.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3MeterChart extends BaseChart {
  protected readonly chartType = 'Meter chart';
  protected override hasLegend = false;
  protected override toolbarDefault = false;
  declare options: MeterOptions;

  private get max() { return this.options.meter?.max ?? 100; }
  private get pct() { return this.max === 100; }
  private fmt(v: number) { return this.pct ? `${this.valueText(v)}%` : this.valueText(v); }

  private statusOf(v: number): MeterStatus | undefined {
    const ranges = this.options.meter?.status?.ranges ?? [];
    return ranges.find((r, i) => v >= r.range[0] && (v < r.range[1] || (i === ranges.length - 1 && v <= r.range[1])))?.status;
  }

  protected override get plotHeight() {
    return this.options.height !== undefined ? super.plotHeight : Math.max(1, this.visibleRows.length) * ROW;
  }

  protected draw(width: number): DrawResult {
    const t = BAR_RULES.compactThickness;
    const radius = Math.min(t / 2, this.fullRadius);
    const pois: Poi[] = [];
    const rows = this.visibleRows.map((row, i) => {
      const g = row.group as string;
      const v = Number(row.value ?? 0);
      const share = Math.max(0, Math.min(1, v / this.max));
      const status = this.statusOf(v);
      const color = status ? token(`status-${status}`) : this.colorOf(g);
      const y = i * ROW;
      pois.push({
        x: Math.max(8, width * share), y: y + 22, title: g, group: g,
        items: [{label: 'Value', value: this.fmt(v), color}, ...(status ? [{label: 'Status', value: LABEL[status]}] : [])],
        label: `${g}: ${this.fmt(v)}${status ? `, ${LABEL[status]}` : ''}`,
      });
      return svg`<g class=${this.markClass(g)} transform="translate(0,${y})" @pointerenter=${() => this.activate(i)}>
        <text class="tick" x="0" y="12">${g}</text>
        <text class="tick" x=${width} y="12" text-anchor="end">${this.fmt(v)}</text>
        <rect x="0" y="20" width=${width} height=${t} rx=${radius} style="fill:${token('track')}"></rect>
        ${share > 0 ? svg`<rect class="fade" x="0" y="20" width=${Math.max(share * width, t)} height=${t} rx=${radius} style="fill:${color}"></rect>` : null}
      </g>`;
    });
    return {content: svg`<g>${rows}</g>`, pois};
  }
}

customElements.define('m3-meter-chart', M3MeterChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-meter-chart': M3MeterChart;
  }
}
