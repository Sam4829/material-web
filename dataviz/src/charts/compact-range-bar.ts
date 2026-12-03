import {LitElement, css, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';

import {seriesColor, tk, token, typescale} from '../tokens/tokens.js';
import {formatValue} from '../internal/format.js';
import {BAR_RULES} from '../tokens/bar-rules.js';

// Compact bars are pill-shaped: radius = half the thickness (bar rules), unless
// md.sys.shape.corner.full is themed (e.g. 0 for square brands).
const T = BAR_RULES.compactThickness;

export type RangeStatus = 'good' | 'warn' | 'bad';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * `<m3-compact-range-bar>`: a compact, single-row range indicator for table
 * cells, list items and KPI cards. Shows one low–high span on a track and an
 * optional marker for the current value. No axes, legend or toolbar.
 *
 * @cssprop --m3-compact-range-bar-values-width - Width reserved for the `show-values` text (default 8ch).
 *
 * ```html
 * <m3-compact-range-bar label="Temperature" min="-10" max="40" low="12" high="28" value="21" show-values></m3-compact-range-bar>
 * ```
 */
export class M3CompactRangeBar extends LitElement {
  /** Scale start (default 0). */
  @property({type: Number}) min = 0;
  /** Scale end (default 100). */
  @property({type: Number}) max = 100;
  /** Range start. */
  @property({type: Number}) low = 0;
  /** Range end. */
  @property({type: Number}) high = 0;
  /** Optional marker (e.g. the current value). */
  @property({type: Number}) value?: number;
  /** Accessible name, e.g. "Temperature". */
  @property() label = '';
  /** Show "low – high" text after the bar. */
  @property({type: Boolean, attribute: 'show-values'}) showValues = false;
  /** Colour the range with a status token. */
  @property({reflect: true}) status?: RangeStatus;
  /** Any CSS colour or token reference for the range (default series 1 / primary). */
  @property() color?: string;
  /** Number formatter for the text and accessible label. */
  @property({attribute: false}) formatter?: (n: number) => string;

  static override styles = css`
    :host { display: flex; align-items: center; gap: 12px; min-width: 64px;
      color: ${tk('label')}; ${typescale('label-medium')} }
    :host([hidden]) { display: none; }
    .bar { position: relative; flex: 1; height: 24px; }
    .track, .range { position: absolute; top: ${unsafeCSS((24 - T) / 2)}px; height: ${unsafeCSS(T)}px;
      border-radius: var(--md-sys-shape-corner-full, ${unsafeCSS(T / 2)}px); }
    .track { left: 0; right: 0; background: ${tk('track')}; }
    .range { min-width: 4px; }
    .marker { position: absolute; top: 4px; width: 2px; height: 16px; margin-left: -1px;
      border-radius: 1px; background: ${tk('range-marker')};
      box-shadow: 0 0 0 1.5px ${tk('mark-separator')}; }
    /* Fixed width so bars in a column stay the same length whatever the text. */
    .values { flex: none; min-width: var(--m3-compact-range-bar-values-width, 8ch);
      white-space: nowrap; font-variant-numeric: tabular-nums; }
  `;

  private fmt(n: number) {
    return this.formatter?.(n) ?? formatValue(n);
  }

  private get fill() {
    if (this.status) return token(`status-${this.status}`);
    return this.color ?? seriesColor(0);
  }

  override render() {
    const span = this.max - this.min || 1;
    const lo = Math.min(this.low, this.high), hi = Math.max(this.low, this.high);
    const pct = (v: number) => (clamp(v, this.min, this.max) - this.min) / span * 100;
    const hasValue = this.value !== undefined && this.value !== null && !Number.isNaN(this.value);
    const text = `${this.fmt(lo)} – ${this.fmt(hi)}`;
    const aria = `${this.label ? this.label + ': ' : ''}${this.fmt(lo)} to ${this.fmt(hi)}` +
      (hasValue ? `, current ${this.fmt(this.value!)}` : '') +
      `, on a scale of ${this.fmt(this.min)} to ${this.fmt(this.max)}`;
    return html`
      <div class="bar" role="img" aria-label=${aria} title=${aria}>
        <div class="track"></div>
        <div class="range" style=${styleMap({
          left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%`, background: this.fill,
        })}></div>
        ${hasValue ? html`<div class="marker" style=${styleMap({left: `${pct(this.value!)}%`})}></div>` : nothing}
      </div>
      ${this.showValues ? html`<span class="values" aria-hidden="true">${text}</span>` : nothing}`;
  }
}

customElements.define('m3-compact-range-bar', M3CompactRangeBar);

declare global {
  interface HTMLElementTagNameMap {
    'm3-compact-range-bar': M3CompactRangeBar;
  }
}
