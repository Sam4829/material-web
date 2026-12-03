import {Fill, LineChartBase, LineOptions} from './line-area-chart.js';

export interface RangeLineOptions extends LineOptions {
  /** Row fields for the band (carbon `bounds`). Defaults: `min` / `max`. */
  bounds?: {lowerBoundMapsTo?: string; upperBoundMapsTo?: string};
}

/**
 * `<m3-range-line-chart>`: a line with a shaded low–high band, e.g. a forecast
 * with its confidence interval or an average with its min/max.
 * Data: `{group, date | key, value, min, max}`. Rows without bounds leave a gap in the band.
 * @fires legend-toggle {{group: string, active: boolean}}
 */
export class M3RangeLineChart extends LineChartBase {
  protected override readonly chartType = 'Range line chart';
  protected override fill: Fill = 'band';
  declare options: RangeLineOptions;

  protected override boundsKeys() {
    return {
      lower: this.options.bounds?.lowerBoundMapsTo ?? 'min',
      upper: this.options.bounds?.upperBoundMapsTo ?? 'max',
    };
  }
}

customElements.define('m3-range-line-chart', M3RangeLineChart);

declare global {
  interface HTMLElementTagNameMap {
    'm3-range-line-chart': M3RangeLineChart;
  }
}
