import {TemplateResult, svg} from 'lit';
import {BAR_RULES} from '../tokens/bar-rules.js';
import {token} from '../tokens/tokens.js';
import {M3RangeBarChart} from './range-bar-chart.js';
import {dotSize} from './lollipop-chart.js';

/**
 * `<m3-dumbbell-chart>`: the range bar drawn as two dots joined by a stem, for before/after or
 * start/end comparisons. Data and options are those of `<m3-range-bar-chart>`:
 * `{group, key, value: [low, high]}`.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3DumbbellChart extends M3RangeBarChart {
  protected override readonly chartType = 'Dumbbell chart';

  protected override rangeBody(m: {vertical: boolean; start: number; thick: number; a: number; b: number; v0: number; len: number; color: string}): TemplateResult {
    const r = dotSize(m.thick) / 2;
    const mid = m.start + m.thick / 2;
    const [x1, y1, x2, y2] = m.vertical ? [mid, m.a, mid, m.b] : [m.a, mid, m.b, mid];
    const dot = (cx: number, cy: number) => svg`<circle cx=${cx} cy=${cy} r=${r}
      style="fill:${m.color};stroke:${token('mark-separator')};stroke-width:1"></circle>`;
    return svg`<line x1=${x1} y1=${y1} x2=${x2} y2=${y2} style="stroke:transparent;stroke-width:${Math.max(r * 2, 12)}"></line>
      <line x1=${x1} y1=${y1} x2=${x2} y2=${y2} style="stroke:${m.color};stroke-width:${BAR_RULES.stemWidth}"></line>
      ${dot(x1, y1)}${dot(x2, y2)}`;
  }
}

customElements.define('m3-dumbbell-chart', M3DumbbellChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-dumbbell-chart': M3DumbbellChart;
  }
}
