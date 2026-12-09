import {LitElement, css, html, nothing} from 'lit';
import {property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';

import {tk, typescale} from '../tokens/tokens.js';
import {rangeBar, thresholdBar} from '../internal/lab-bar.js';
import type {BarModel, RangeModel, ThresholdModel, Zone, ZoneTone} from '../internal/lab-bar.js';

export type {Zone, ZoneTone} from '../internal/lab-bar.js';

const isNum = (x: unknown): x is number => typeof x === 'number' && !Number.isNaN(x);
/** Limits and thresholds are shown as the lab sent them (no padding to the value's decimals). */
const nat = (x: number) => String(+x.toFixed(6));

/**
 * `<m3-lab-result-bar>`: one lab result with a segmented zone bar. Shows the test name, a status chip,
 * the value in the zone colour, a sub line, the bar with a marker, tick labels and zone names.
 *
 * Two rules, picked from the data:
 * - **Rule 1, standard range only** (`low` and/or `high`): true to scale, 3 divisions (2 with one limit).
 * - **Rule 2, thresholds present** (`thresholds` + `zones`): equal-width divisions, 2–5.
 *
 * No card around it: wrap it in `md-outlined-card` or anything else.
 *
 * ```html
 * <m3-lab-result-bar label="Glucose, fasting" unit="mg/dL" value="108" min="40" max="160" low="70" high="99"></m3-lab-result-bar>
 * ```
 */
export class M3LabResultBar extends LitElement {
  /** Test name, e.g. "Glucose, fasting". */
  @property() label = '';
  /** Unit, e.g. "mg/dL". */
  @property() unit = '';
  /** The result. */
  @property({type: Number}) value?: number;
  /** Bar start. Optional for rule 1 (default max(0, low − W)); required for rule 2. */
  @property({type: Number}) min?: number;
  /** Bar end. Optional for rule 1 (default high + W); required for rule 2. */
  @property({type: Number}) max?: number;
  /** Standard range low limit (rule 1). */
  @property({type: Number}) low?: number;
  /** Standard range high limit (rule 1). */
  @property({type: Number}) high?: number;
  /** Ascending thresholds (rule 2), one fewer than `zones`. */
  @property({type: Array}) thresholds?: number[];
  /** Zones for rule 2, low to high: `{label, tone}` with tone `good | caution | low | crit`. */
  @property({type: Array}) zones?: Zone[];

  static override styles = css`
    :host { display: block; min-width: 0; color: ${tk('title')}; }
    :host([hidden]) { display: none; }
    .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .name { margin: 0; padding-top: 2px; color: ${tk('label')}; ${typescale('title-small')} }
    .chip { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 10px;
      border-radius: var(--md-sys-shape-corner-small, 8px); white-space: nowrap; ${typescale('label-medium')} }
    .chip.good { background: ${tk('zone-good-container')}; color: ${tk('zone-on-good-container')}; }
    .chip.caution { background: ${tk('zone-caution-container')}; color: ${tk('zone-on-caution-container')}; }
    .chip.low { background: ${tk('zone-low-container')}; color: ${tk('zone-on-low-container')}; }
    .chip.crit { background: ${tk('zone-crit-container')}; color: ${tk('zone-on-crit-container')}; }
    .val { margin-top: 4px; display: flex; align-items: baseline; gap: 6px; font-variant-numeric: tabular-nums; }
    .val b { ${typescale('display-small')}; font-weight: 500; }
    .val span { color: ${tk('label')}; ${typescale('body-medium')} }
    .val.good b { color: ${tk('zone-good')}; } .val.low b { color: ${tk('zone-low')}; }
    .val.caution b { color: ${tk('zone-caution-text')}; } .val.crit b { color: ${tk('zone-crit')}; }
    .val.good.dark b { color: ${tk('zone-good-dark')}; }
    .sub { margin: 2px 0 0; color: ${tk('label')}; ${typescale('body-medium')} }
    .scale { position: relative; margin: 24px 6px 0; height: 8px; }
    .seg { position: absolute; top: 0; height: 8px; border-radius: 2px; }
    .seg.first { border-top-left-radius: 4px; border-bottom-left-radius: 4px; }
    .seg.last { border-top-right-radius: 4px; border-bottom-right-radius: 4px; }
    .seg.good { background: ${tk('zone-good')}; } .seg.caution { background: ${tk('zone-caution')}; }
    .seg.low { background: ${tk('zone-low')}; } .seg.crit { background: ${tk('zone-crit')}; }
    .seg.good.dark { background: ${tk('zone-good-dark')}; }
    .marker { position: absolute; top: -15px; width: 16px; margin-left: -8px; }
    .marker svg { display: block; width: 16px; height: 11px; }
    .marker path { fill: ${tk('range-marker')}; }
    /* Tick across the bar, ringed in the surface colour so it reads on any zone. */
    .marker::after { content: ""; position: absolute; left: 7px; top: 8px; width: 2px; height: 16px;
      border-radius: 1px; background: ${tk('range-marker')}; box-shadow: 0 0 0 1.5px ${tk('mark-separator')}; }
    .pin { position: absolute; top: -2px; color: ${tk('range-marker')}; ${typescale('label-medium')} }
    .pin.start { right: 16px; } .pin.end { left: 16px; }
    .ticks, .names { position: relative; margin: 0 6px; color: ${tk('label')}; }
    .ticks { height: 16px; margin-top: 12px; font-variant-numeric: tabular-nums; ${typescale('body-small')} }
    .tick { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .tick.start { left: -6px; transform: none; } .tick.end { right: -6px; transform: none; }
    .names { height: 16px; margin-top: 4px; ${typescale('label-small')}; font-weight: 400; }
    .names span { position: absolute; transform: translateX(-50%); white-space: nowrap; overflow: hidden;
      text-overflow: ellipsis; text-align: center; }
    .names span.on { color: ${tk('title')}; font-weight: 500; }
  `;

  /** The model the bar is drawn from, or null when there is no range to draw. */
  get model(): RangeModel | ThresholdModel | null {
    if (!isNum(this.value)) return null;
    const {zones, thresholds} = this;
    if (zones?.length && thresholds && thresholds.length === zones.length - 1 && isNum(this.min) && isNum(this.max)) {
      return thresholdBar({value: this.value, min: this.min, max: this.max, thresholds, zones});
    }
    if (isNum(this.low) || isNum(this.high)) {
      return rangeBar({value: this.value, low: this.low, high: this.high, min: this.min, max: this.max});
    }
    return null;
  }

  private text(m: RangeModel | ThresholdModel) {
    const u = this.unit ? ` ${this.unit}` : '';
    if (m.rule === 1) {
      const chip = m.status === 'within' ? 'In range' : m.status === 'below' ? 'Below' : 'Above';
      const sub = m.status !== 'within'
        ? `${m.distance!.toFixed(m.decimals)}${u} ${m.status} range`
        : isNum(this.low) && isNum(this.high) ? `Within ${nat(this.low)}–${nat(this.high)}${u}`
        : isNum(this.low) ? `At or above ${nat(this.low)}${u}` : `At or below ${nat(this.high!)}${u}`;
      return {chip, sub, arrow: m.status === 'below' ? '▼' : m.status === 'above' ? '▲' : ''};
    }
    const g = m.zones[m.good], lo = m.edges[m.good], hi = m.edges[m.good + 1];
    const range = m.good === 0 ? `below ${nat(hi)}` : m.good === m.n - 1 ? `${nat(lo)} or more` : `${nat(lo)}–${nat(hi)}`;
    const zone = m.zones[m.index];
    const arrow = zone.tone === 'good' ? '' : m.index < m.good ? '▼' : '▲';
    return {chip: zone.label, sub: `${g.label} is ${range}${u}`, arrow};
  }

  private bar(m: BarModel) {
    const gap = 1.5, last = m.zones.length - 1;
    return html`
      <div class="scale">
        ${m.zones.map((z, k) => {
          const a = m.cuts[k], b = m.cuts[k + 1];
          const left = k === 0 ? `${a}%` : `calc(${a}% + ${gap}px)`;
          const width = `calc(${b - a}% - ${(k === 0 ? 0 : gap) + (k === last ? 0 : gap)}px)`;
          return html`<i class="seg ${z.tone} ${z.dark ? 'dark' : ''} ${k === 0 ? 'first' : ''} ${k === last ? 'last' : ''}"
            style=${styleMap({left, width})}></i>`;
        })}
        <span class="marker" style=${styleMap({left: `${m.marker}%`})}>
          ${m.pinned ? html`<span class="pin ${m.pinned}">${m.pinned === 'start' ? '◀' : '▶'}</span>` : nothing}
          <svg viewBox="0 0 16 11"><path d="M1 1h14L8 10z"/></svg>
        </span>
      </div>
      <div class="ticks">
        <span class="tick start">${nat(m.edges[0])}</span>
        ${m.edges.slice(1, -1).map((e, k) => html`<span class="tick" style=${styleMap({left: `${m.cuts[k + 1]}%`})}>${nat(e)}</span>`)}
        <span class="tick end">${nat(m.edges[m.edges.length - 1])}</span>
      </div>
      <div class="names">
        ${m.zones.map((z, k) => {
          const a = m.cuts[k], b = m.cuts[k + 1];
          return html`<span class=${k === m.index ? 'on' : ''}
            style=${styleMap({left: `${(a + b) / 2}%`, maxWidth: `${b - a}%`})}>${z.label}</span>`;
        })}
      </div>`;
  }

  override render() {
    const m = this.model;
    const value = isNum(this.value) ? this.value.toFixed(m?.decimals ?? 0) : '—';
    if (!m) {
      return html`<div role="group" aria-label=${`${this.label}: ${value} ${this.unit}`}>
        <div class="head"><p class="name">${this.label}</p></div>
        <div class="val"><b>${value}</b><span>${this.unit}</span></div>
        <p class="sub">No reference range</p></div>`;
    }
    const t = this.text(m);
    const zone = m.zones[m.index];
    const tone = `${zone.tone}${zone.dark ? ' dark' : ''}`;
    const aria = `${this.label}: ${value} ${this.unit}, ${t.chip}. ${t.sub}.`;
    return html`<div role="img" aria-label=${aria}>
      <div class="head" aria-hidden="true">
        <p class="name">${this.label}</p>
        <span class="chip ${tone}">${t.arrow ? `${t.arrow} ` : ''}${t.chip}</span>
      </div>
      <div class="val ${tone}" aria-hidden="true"><b>${value}</b><span>${this.unit}</span></div>
      <p class="sub" aria-hidden="true">${t.sub}</p>
      <div aria-hidden="true">${this.bar(m)}</div>
    </div>`;
  }
}

customElements.define('m3-lab-result-bar', M3LabResultBar);

declare global {
  interface HTMLElementTagNameMap {
    'm3-lab-result-bar': M3LabResultBar;
  }
}
