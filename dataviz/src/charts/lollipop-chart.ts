import {TemplateResult, svg} from 'lit';
import {BAR_RULES, barLayout} from '../tokens/bar-rules.js';
import {token} from '../tokens/tokens.js';
import {Plot, keyOf} from '../internal/cartesian-chart.js';
import type {Poi} from '../internal/types.js';
import {BarChartBase, BarVariant} from './bar-chart.js';

/** Dot diameter for a bar slot: the rule value, but never wider than the bar thickness allows (min 4px). */
export function dotSize(thickness: number) {
  return Math.min(BAR_RULES.dotDiameter, Math.max(thickness, BAR_RULES.minThickness));
}

/**
 * `<m3-lollipop-chart>`: a bar drawn as a thin stem with a dot at the value, for many categories
 * or when bars would be too heavy. Same data, axes and orientation rules as `<m3-bar-chart>`;
 * several groups sit side by side like grouped bars.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3LollipopChart extends BarChartBase {
  protected override readonly chartType = 'Lollipop chart';
  protected override variant: BarVariant = 'grouped';

  protected override drawSeries(p: Plot): {content: TemplateResult; pois: Poi[]} {
    const vertical = p.orientation === 'vertical';
    const groups = this.visibleGroups;
    const layout = barLayout(p.band, groups.length);
    const r = dotSize(layout.thickness) / 2;
    const pois: Poi[] = [];
    const marks = this.visibleRows.map((row, i) => {
      const g = row.group as string;
      const dv = p.domainOf(row);
      const v = p.valueOf(row);
      const mid = p.dpos(dv) - p.band / 2 + layout.offset(groups.indexOf(g)) + layout.thickness / 2;
      const end = p.vpos(v);
      const [x1, y1, x2, y2] = vertical ? [mid, p.vpos(0), mid, end] : [p.vpos(0), mid, end, mid];
      const [cx, cy] = vertical ? [mid, end] : [end, mid];
      const c = this.colorOf(g);
      pois.push({
        x: cx, y: cy, title: this.domainLabel(dv), group: groups.length > 1 ? g : undefined, key: keyOf(dv),
        items: [{label: g, value: this.valueText(v, g), color: c}],
        label: `${this.domainLabel(dv)}, ${g}: ${this.valueText(v, g)}`,
      });
      return svg`<g class=${this.markClass(g, keyOf(dv))} @pointerenter=${() => this.activate(i)}>
        <line x1=${x1} y1=${y1} x2=${x2} y2=${y2} style="stroke:transparent;stroke-width:${Math.max(r * 2, 12)}"></line>
        <line x1=${x1} y1=${y1} x2=${x2} y2=${y2} style="stroke:${c};stroke-width:${BAR_RULES.stemWidth}"></line>
        <circle cx=${cx} cy=${cy} r=${r} style="fill:${c};stroke:${token('mark-separator')};stroke-width:1"></circle>
      </g>`;
    });
    return {content: svg`<g>${marks}</g>`, pois};
  }
}

customElements.define('m3-lollipop-chart', M3LollipopChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-lollipop-chart': M3LollipopChart;
  }
}
