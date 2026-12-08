import {TemplateResult, svg} from 'lit';
import {line} from 'd3-shape';
import {barLayout} from '../tokens/bar-rules.js';
import {token} from '../tokens/tokens.js';
import {Plot, keyOf} from '../internal/cartesian-chart.js';
import type {ChartOptions, DataRow, Poi} from '../internal/types.js';
import {BarChartBase, BarVariant, barPath} from './bar-chart.js';

export interface ComboOptions extends ChartOptions {
  combo?: {
    /** Groups drawn as lines over the bars. Every other group is a bar. */
    lineGroups?: string[];
  };
}

/**
 * `<m3-combo-chart>`: bars and lines on one shared value axis, e.g. revenue as bars with a target line.
 * Data and axes are those of `<m3-bar-chart>`; `combo.lineGroups` picks the groups drawn as lines
 * (default: the last group). Vertical only. Bars follow the bar rules and are grouped when there are several.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3ComboChart extends BarChartBase {
  protected override readonly chartType = 'Combo chart';
  protected override variant: BarVariant = 'grouped';
  declare options: ComboOptions;

  private isLine(g: string) {
    const lines = this.options.combo?.lineGroups ?? this.groups.slice(-1);
    return lines.includes(g);
  }

  protected override drawSeries(p: Plot): {content: TemplateResult; pois: Poi[]} {
    const rows = this.visibleRows;
    const barGroups = this.visibleGroups.filter((g) => !this.isLine(g));
    const layout = barLayout(p.band, barGroups.length);
    const pois: Poi[] = [];
    const bars: TemplateResult[] = [];
    const lines = new Map<string, Array<{row: DataRow; x: number; y: number; poi: number}>>();
    const r = this.barRadius;

    for (const row of rows) {
      const g = row.group as string;
      const dv = p.domainOf(row);
      const v = p.valueOf(row);
      const c = this.colorOf(g);
      const title = this.domainLabel(dv);
      const idx = pois.length;
      if (this.isLine(g)) {
        const x = p.dpos(dv), y = p.vpos(v);
        pois.push({x, y, title, group: g, items: [{label: g, value: this.valueText(v, g), color: c}], label: `${title}, ${g}: ${this.valueText(v, g)}`});
        lines.set(g, [...(lines.get(g) ?? []), {row, x, y, poi: idx}]);
        continue;
      }
      const x0 = p.dpos(dv) - p.band / 2 + layout.offset(barGroups.indexOf(g));
      const a = p.vpos(0), b = p.vpos(v);
      const neg = v < 0;
      pois.push({
        x: x0 + layout.thickness / 2, y: b, title, group: g, key: keyOf(dv),
        items: [{label: g, value: this.valueText(v, g), color: c}], label: `${title}, ${g}: ${this.valueText(v, g)}`,
      });
      bars.push(svg`<path d=${barPath(x0, Math.min(a, b), layout.thickness, Math.abs(a - b), neg ? 'bottom' : 'top', r)}
        class=${this.markClass(g, keyOf(dv), {grow: true})}
        style="fill:${c};--_sx:1;--_sy:0;transform-origin:${neg ? 'top' : 'bottom'}"
        @pointerenter=${() => this.activate(idx)}></path>`);
    }

    const path = line<{x: number; y: number}>().x((q) => q.x).y((q) => q.y);
    const overlays = [...lines].map(([g, pts]) => {
      const c = this.colorOf(g);
      return svg`<g class=${this.markClass(g)}>
        <path d=${path(pts) ?? ''} style="fill:none;stroke:${c};stroke-width:2;stroke-linejoin:round;stroke-linecap:round;pointer-events:none"></path>
        ${pts.map((q) => svg`<circle cx=${q.x} cy=${q.y} r=${this.activeIndex === q.poi ? 5 : 3}
          style="fill:${c};stroke:${token('mark-separator')};stroke-width:1"
          @pointerenter=${() => this.activate(q.poi)}></circle>`)}
      </g>`;
    });
    return {content: svg`<g>${bars}${overlays}</g>`, pois};
  }
}

customElements.define('m3-combo-chart', M3ComboChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-combo-chart': M3ComboChart;
  }
}
