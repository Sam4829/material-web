import {LitElement, PropertyValues, TemplateResult, css, html, nothing, svg} from 'lit';
import {property, query, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';

import '@material/web/button/text-button.js';
import '@material/web/dialog/dialog.js';
import '@material/web/icon/icon.js';
import '@material/web/iconbutton/icon-button.js';

import {motion, seriesColor, tk, typescale} from '../tokens/tokens.js';
import {BAR_RULES} from '../tokens/bar-rules.js';
import {formatAny} from './format.js';
import {ICON_TABLE} from './icons.js';
import type {ChartOptions, DataRow, Poi} from './types.js';

export type HoverMode = 'mark' | 'nearest-x' | 'nearest-y' | 'nearest' | 'none';

export interface DrawResult {
  content: TemplateResult;
  pois: Poi[];
}

/**
 * Shared chart shell. Owns: data normalisation, sizing, the panel (container
 * fill + padding), title, toolbar (table view; CSV export via `exportCsv()`),
 * legend (dot + label buttons, bottom/top/left), tooltip, keyboard
 * navigation across points of interest, highlight/dim state, loading and
 * empty states, and a screen-reader data table.
 *
 * Subclasses implement `draw(width, height)` and return SVG content plus the
 * list of points of interest (POIs) that hover and arrow keys move through.
 */
export abstract class BaseChart extends LitElement {
  /** Carbon-style tabular data. */
  @property({attribute: false}) data: DataRow[] = [];
  /** Chart options (a simplified subset of carbon's options). */
  @property({attribute: false}) options: ChartOptions = {};

  @state() protected width = 0;
  @state() protected disabledGroups = new Set<string>();
  @state() protected hoveredGroup: string | null = null;
  @state() protected activeIndex = -1;
  @state() private keyboardActive = false;

  @query('.plot') private plotEl!: HTMLElement;
  /** Element whose width the plot fills (the panel minus a left legend). */
  private observed?: Element;
  @query('md-dialog') private dialogEl!: HTMLElement & {show(): void; close(): void};

  /** Human-readable chart type used in the accessible summary. */
  protected abstract readonly chartType: string;
  protected hoverMode: HoverMode = 'mark';
  protected hasLegend = true;
  /** Whether the toolbar shows when `options.toolbar.enabled` is unset. */
  protected toolbarDefault = true;
  protected pois: Poi[] = [];
  private resizeObserver?: ResizeObserver;

  static override styles = css`
    /* Panel (Figma template): container fill, 16px padding, sections 16px apart
       (8px when axis titles are shown). options.container = false gives a bare chart. */
    :host {
      ${motion}
      display: block;
      position: relative;
      box-sizing: border-box;
      padding: 16px;
      background: ${tk('container')};
      color: ${tk('label')};
      ${typescale('label-small')}
    }
    :host([bare]) { padding: 0; background: none; }
    :host([hidden]) { display: none; }
    .stack { display: flex; flex-direction: column; gap: 16px; }
    .stack.tight { gap: 8px; }
    .row { display: flex; align-items: flex-start; gap: 8px; }
    .plot-box { flex: 1; min-width: 0; }
    .header { display: flex; align-items: center; gap: 8px; height: 40px;
      box-sizing: border-box; padding-bottom: 8px; }
    .title { flex: 1; margin: 0; color: ${tk('title')}; ${typescale('title-medium-emphasized')} }
    .toolbar { display: flex; margin-inline-start: auto; position: relative; }
    md-icon-button { --md-icon-button-icon-color: ${tk('label')};
      --md-icon-button-icon-size: 20px;
      --md-icon-button-state-layer-width: 32px; --md-icon-button-state-layer-height: 32px;
      width: 32px; height: 32px; }

    /* Legend: dot + label, no hover styling. Click toggles the series. */
    .legend { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; }
    .legend.center { justify-content: center; }
    .legend.vertical { flex-direction: column; flex-wrap: nowrap; flex: none; }
    .legend-item { appearance: none; border: 0; margin: 0; background: none; cursor: pointer;
      display: inline-flex; align-items: center; gap: 8px; height: 24px; padding: 4px;
      box-sizing: border-box; border-radius: var(--md-sys-shape-corner-extra-small, 4px);
      color: ${tk('label')}; ${typescale('label-small')} white-space: nowrap; }
    .legend-item:focus-visible { outline: 2px solid ${tk('focus')}; outline-offset: 0; }
    .legend-item .dot { width: 14px; height: 14px; flex: none; box-sizing: border-box;
      border-radius: 50%; border: 2px solid var(--_c); background: var(--_c); }
    .legend-item[aria-pressed='false'] .dot { background: none; }
    .legend-item[aria-pressed='false'] .text { text-decoration: line-through; }

    .plot { position: relative; outline: none; border-radius: 4px; }
    .plot:focus-visible { box-shadow: 0 0 0 2px ${tk('focus')}; }
    svg.chart { display: block; overflow: visible; }

    /* chart chrome */
    /* Plot frame: left + bottom edges solid grid colour; top + right edges and
       gridlines at grid-opacity. The darker axis colour is for the zero line and ruler. */
    .axis-line { stroke: ${tk('grid')}; stroke-width: 1; shape-rendering: crispEdges; }
    .zero-line { stroke: ${tk('axis')}; stroke-width: 1; shape-rendering: crispEdges; }
    .grid-line, .frame-edge { stroke: ${tk('grid')}; stroke-opacity: ${tk('grid-opacity')};
      stroke-width: 1; shape-rendering: crispEdges; }
    .tick { fill: ${tk('label')}; ${typescale('label-small')} }
    .axis-title { fill: ${tk('title')}; ${typescale('label-small-emphasized')} }
    .threshold { stroke-width: 1.5; stroke-dasharray: 4 4; }
    .threshold-label { ${typescale('label-small')} }
    .ruler { stroke: ${tk('axis')}; stroke-width: 1; stroke-dasharray: 2 2; pointer-events: none; }
    .center-number { fill: ${tk('title')}; ${typescale('display-small')} }
    .center-number.small { ${typescale('headline-small')} }
    .center-label { fill: ${tk('label')}; ${typescale('label-medium')} }
    .focus-marker { fill: none; stroke: ${tk('focus')}; stroke-width: 2; pointer-events: none; }

    /* marks */
    /* Hover darkens the hovered mark (solid result); nothing else fades. */
    .mark { transition: filter var(--_update-duration) var(--_update-easing); }
    .hover { filter: brightness(${tk('hover-brightness')}); }
    .grow { transform-box: fill-box;
      animation: m3-grow var(--_enter-duration) var(--_enter-easing) both; }
    .fade { animation: m3-fade var(--_enter-duration) var(--_enter-easing) both; }
    @keyframes m3-grow { from { transform: scale(var(--_sx, 1), var(--_sy, 0)); } }
    @keyframes m3-fade { from { opacity: 0; } }
    :host([no-animate]) .grow, :host([no-animate]) .fade { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .grow, .fade, .mark { animation: none !important; transition: none !important; }
    }

    /* tooltip: M3 plain tooltip (inverse surface), extended for multi-series */
    .tooltip { position: absolute; z-index: 2; pointer-events: none; min-width: 64px;
      max-width: 240px; padding: 6px 8px; border-radius: var(--md-sys-shape-corner-extra-small, 4px);
      background: ${tk('tooltip-container')}; color: ${tk('tooltip-text')};
      ${typescale('body-small')} }
    .tooltip .tt-title { ${typescale('label-medium')} margin-bottom: 2px; }
    .tooltip .row { display: flex; align-items: center; gap: 8px; }
    .tooltip .row .dot { width: 8px; height: 8px; border-radius: 2px; flex: none; }
    .tooltip .row .value { margin-inline-start: auto; font-variant-numeric: tabular-nums; padding-inline-start: 12px; }

    /* states */
    .state { display: grid; place-items: center; color: ${tk('label')}; ${typescale('body-medium')} }
    /* Loading: a flat colour that pulses (no gradients anywhere). */
    .skeleton { border-radius: var(--md-sys-shape-corner-medium, 12px); background: ${tk('skeleton')};
      animation: m3-pulse 1.2s ease-in-out infinite alternate; }
    @keyframes m3-pulse { to { opacity: 0.6; } }
    @media (prefers-reduced-motion: reduce) { .skeleton { animation: none; } }

    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden;
      clip: rect(0 0 0 0); white-space: nowrap; }
    table.data { border-collapse: collapse; width: 100%; color: var(--md-sys-color-on-surface, #1d1b20);
      ${typescale('body-medium')} }
    table.data th { text-align: start; ${typescale('title-small')}
      border-bottom: 1px solid ${tk('grid')}; padding: 8px 12px; }
    table.data td { border-bottom: 1px solid ${tk('grid')}; padding: 8px 12px; }
    table.data td.num { text-align: end; font-variant-numeric: tabular-nums; }
  `;

  override connectedCallback() {
    super.connectedCallback();
    this.resizeObserver = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      if (w !== this.width) this.width = w;
    });
    this.observed = undefined;
    this.requestUpdate();
  }

  protected override updated() {
    // The plot fills .plot-box (the panel minus padding and any left legend).
    const box = this.renderRoot.querySelector('.plot-box');
    if (box && box !== this.observed) {
      if (this.observed) this.resizeObserver?.unobserve(this.observed);
      this.resizeObserver?.observe(box);
      this.observed = box;
    }
  }

  override disconnectedCallback() {
    this.resizeObserver?.disconnect();
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('options')) {
      this.toggleAttribute('no-animate', this.options.animations === false);
      this.toggleAttribute('bare', this.options.container === false);
    }
    if (changed.has('data')) this.activeIndex = -1;
    this.radii = undefined;
  }

  // ---------- data helpers ----------

  /** Rows with dates parsed and a group filled in. */
  protected get rows(): DataRow[] {
    return this.data.map((d) => ({
      ...d,
      group: d.group ?? 'Dataset',
      date: d.date === undefined || d.date instanceof Date ? d.date : new Date(d.date),
    }));
  }

  /** All groups in first-seen order (including toggled-off ones). */
  protected get groups(): string[] {
    return [...new Set(this.rows.map((d) => d.group as string))];
  }

  protected get visibleGroups(): string[] {
    return this.groups.filter((g) => !this.disabledGroups.has(g));
  }

  protected get visibleRows(): DataRow[] {
    return this.rows.filter((d) => !this.disabledGroups.has(d.group as string));
  }

  /** Token colour for a group; stable across toggling. */
  protected colorOf(group: string): string {
    const custom = this.options.color?.scale?.[group];
    if (custom) return custom;
    const i = this.groups.indexOf(group);
    return seriesColor(i < 0 ? 0 : i);
  }

  protected get plotHeight(): number {
    const h = this.options.height;
    return typeof h === 'number' ? h : h ? parseInt(h, 10) || 320 : 320;
  }

  protected get activePoi(): Poi | undefined {
    return this.pois[this.activeIndex];
  }

  /**
   * Class map for a mark given its group/key. The hovered mark gets `hover`
   * (slightly darker); every other mark keeps its full colour.
   * A hovered legend item darkens its whole series. A hovered point darkens the
   * marks matching its group (if set) and key (if set); marks drawn without a key
   * (a whole line or area layer) only match points that carry no key.
   */
  protected markClass(group: string, key?: string, extra: Record<string, boolean> = {}) {
    const poi = this.activePoi;
    const legend = this.hoveredGroup && !this.disabledGroups.has(this.hoveredGroup) ? this.hoveredGroup : null;
    let hover = false;
    if (legend) hover = legend === group;
    else if (poi && (poi.group !== undefined || poi.key !== undefined)) {
      hover = (poi.group === undefined || poi.group === group) &&
        (poi.key === undefined || poi.key === key);
    }
    return classMap({mark: true, hover, ...extra});
  }

  /** Whether axis titles are shown (tightens the panel's section gap). */
  protected get hasAxisTitles(): boolean {
    return false;
  }

  protected valueText(v: number, label?: string) {
    return this.options.tooltip?.valueFormatter?.(v, label) ?? formatAny(v);
  }

  // ---------- shape ----------

  /** First CSS custom property (in px) that is set on this element, else `fallback`. */
  protected cssPx(names: string[], fallback: number): number {
    const style = getComputedStyle(this);
    for (const n of names) {
      const v = parseFloat(style.getPropertyValue(n));
      if (Number.isFinite(v)) return v;
    }
    return fallback;
  }

  /** Shape values read once per update (getComputedStyle is too costly per mark). */
  private radii?: {bar: number; full: number};
  private get shapes() {
    return (this.radii ??= {
      bar: this.cssPx(['--m3-chart-bar-shape', '--md-sys-shape-corner-extra-small'], BAR_RULES.radius),
      full: this.cssPx(['--md-sys-shape-corner-full'], Infinity),
    });
  }

  /** Bar data-end radius: --m3-chart-bar-shape, then md.sys.shape.corner.extra-small (bar-rules.ts). */
  protected get barRadius(): number {
    return this.shapes.bar;
  }

  /** md.sys.shape.corner.full in px (pill ends); Infinity when unset, so callers clamp to half the thickness. */
  protected get fullRadius(): number {
    return this.shapes.full;
  }

  // ---------- interaction ----------

  protected activate(i: number) {
    this.keyboardActive = false;
    this.activeIndex = i;
  }

  protected deactivate() {
    this.activeIndex = -1;
  }

  private onPointerMove(e: PointerEvent) {
    if (this.hoverMode === 'mark' || this.hoverMode === 'none' || !this.pois.length) return;
    const svgEl = this.plotEl.querySelector('svg.chart');
    if (!svgEl) return;
    const r = svgEl.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    let best = -1;
    let bestD = Infinity;
    this.pois.forEach((p, i) => {
      const d =
        this.hoverMode === 'nearest-x' ? Math.abs(p.x - px)
        : this.hoverMode === 'nearest-y' ? Math.abs(p.y - py)
        : Math.hypot(p.x - px, p.y - py);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (this.hoverMode === 'nearest' && bestD > 32) best = -1;
    if (best !== this.activeIndex) {
      this.keyboardActive = false;
      this.activeIndex = best;
    }
  }

  private onKeyDown(e: KeyboardEvent) {
    const n = this.pois.length;
    if (!n) return;
    let i = this.activeIndex;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': i = i < 0 ? 0 : Math.min(n - 1, i + 1); break;
      case 'ArrowLeft': case 'ArrowUp': i = i < 0 ? 0 : Math.max(0, i - 1); break;
      case 'Home': i = 0; break;
      case 'End': i = n - 1; break;
      case 'Escape': i = -1; break;
      default: return;
    }
    e.preventDefault();
    this.keyboardActive = i >= 0;
    this.activeIndex = i;
  }

  private toggleGroup(group: string, selected: boolean) {
    const next = new Set(this.disabledGroups);
    if (selected) next.delete(group);
    else next.add(group);
    this.disabledGroups = next;
    this.activeIndex = -1;
    // Hovered chip is now on (highlight it) or off (clear the highlight).
    this.hoveredGroup = selected ? group : null;
    this.dispatchEvent(new CustomEvent('legend-toggle', {
      detail: {group, active: selected}, bubbles: true, composed: true,
    }));
  }

  // ---------- toolbar actions ----------

  private get tableColumns(): string[] {
    const cols = new Set<string>();
    for (const r of this.data.slice(0, 200)) Object.keys(r).forEach((k) => cols.add(k));
    const order = ['group', 'key', 'date', 'value'];
    return [...cols].sort((a, b) => {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }

  /** Download the chart data as CSV. */
  exportCsv() {
    const cols = this.tableColumns;
    const esc = (v: unknown) => {
      const s = v instanceof Date ? v.toISOString() : v === undefined || v === null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [cols.join(','), ...this.data.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'}));
    a.download = `${(this.options.title ?? this.chartType).replace(/\s+/g, '-').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /** Open the data table dialog. */
  showTable() {
    this.dialogEl?.show();
  }

  // ---------- rendering ----------

  /** Draw the plot. Return SVG content and the POIs for hover/keyboard. */
  protected abstract draw(width: number, height: number): DrawResult;

  protected summary(): string {
    const g = this.visibleGroups.length;
    return this.options.ariaLabel ??
      `${this.options.title ? this.options.title + ', ' : ''}${this.chartType} with ${this.visibleRows.length} data points` +
      (g > 1 ? ` across ${g} groups` : '') +
      '. Use arrow keys to explore values.';
  }

  private renderToolbar() {
    if (!(this.options.toolbar?.enabled ?? this.toolbarDefault)) return nothing;
    return html`<div class="toolbar">
      <md-icon-button aria-label="Show as table" title="Show as table" @click=${this.showTable}>
        <md-icon>${ICON_TABLE}</md-icon>
      </md-icon-button>
    </div>`;
  }

  private get showLegend(): boolean {
    // Shown for 2+ series by default; `legend.enabled: true` also shows a single series.
    const enabled = this.options.legend?.enabled;
    return this.hasLegend && (enabled === true || (enabled !== false && this.groups.length >= 2));
  }

  /** Legend: a 14px dot + label per series. No hover styling; hovering darkens the series. */
  private renderLegend(vertical = false) {
    const center = !vertical && this.options.legend?.alignment === 'center';
    return html`<div class=${classMap({legend: true, vertical, center})} role="group" aria-label="Legend: toggle series">
      ${this.groups.map((g) => {
        const on = !this.disabledGroups.has(g);
        return html`<button type="button" class="legend-item" aria-pressed=${on ? 'true' : 'false'}
          style=${styleMap({'--_c': this.colorOf(g)})}
          @click=${() => this.toggleGroup(g, !on)}
          @mouseenter=${() => { if (on) this.hoveredGroup = g; }}
          @mouseleave=${() => { this.hoveredGroup = null; }}
          @focus=${() => { if (on) this.hoveredGroup = g; }}
          @blur=${() => { this.hoveredGroup = null; }}>
          <span class="dot"></span><span class="text">${g}</span>
        </button>`;
      })}
    </div>`;
  }

  private renderTooltip() {
    const poi = this.activePoi;
    if (!poi || this.options.tooltip?.enabled === false) return nothing;
    const flip = poi.x > this.width * 0.6;
    const style = styleMap({
      left: flip ? 'auto' : `${poi.x + 12}px`,
      right: flip ? `${this.width - poi.x + 12}px` : 'auto',
      top: `${Math.max(0, poi.y - 12)}px`,
    });
    return html`<div class="tooltip" role="presentation" style=${style}>
      ${poi.title ? html`<div class="tt-title">${poi.title}</div>` : nothing}
      ${poi.items.map((it) => html`<div class="row">
        ${it.color ? html`<span class="dot" style=${styleMap({background: it.color})}></span>` : nothing}
        <span>${it.label}</span><span class="value">${it.value}</span>
      </div>`)}
    </div>`;
  }

  private renderTable() {
    const cols = this.tableColumns;
    return html`<table class="data">
      <thead><tr>${cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
      <tbody>${this.data.map((r) => html`<tr>${cols.map((c) =>
        html`<td class=${typeof r[c] === 'number' ? 'num' : ''}>${formatAny(r[c])}</td>`)}</tr>`)}</tbody>
    </table>`;
  }

  private renderPlot() {
    const h = this.plotHeight;
    if (this.options.data?.loading) {
      return html`<div class="skeleton" style="height:${h}px" aria-busy="true" aria-label="Loading chart"></div>`;
    }
    if (!this.data.length) return html`<div class="state" style="height:${h}px">No data to display</div>`;
    if (!this.visibleRows.length) {
      return html`<div class="state" style="height:${h}px">All series are hidden. Select a legend item to show it.</div>`;
    }
    if (this.width <= 0) return html`<div style="height:${h}px"></div>`;

    const {content, pois} = this.draw(this.width, h);
    this.pois = pois;
    const poi = this.activePoi;
    return html`
      <div class="plot" tabindex=${pois.length ? 0 : -1} role="group"
        aria-roledescription="chart" aria-label=${this.summary()}
        @pointermove=${this.onPointerMove} @pointerleave=${this.deactivate}
        @keydown=${this.onKeyDown} @blur=${() => { if (this.keyboardActive) this.deactivate(); }}>
        <svg class="chart" width=${this.width} height=${h} role="presentation">
          ${content}
          ${poi && this.keyboardActive
            ? svg`<circle class="focus-marker" cx=${poi.x} cy=${poi.y} r="8"></circle>` : nothing}
        </svg>
        ${this.renderTooltip()}
      </div>
      <div class="sr-only" aria-live="polite">${poi && this.keyboardActive ? poi.label : ''}</div>`;
  }

  override render() {
    const pos = this.options.legend?.position ?? 'bottom';
    const legend = this.showLegend;
    const toolbar = this.renderToolbar();
    const plot = html`<div class="plot-box">${this.renderPlot()}</div>`;
    return html`
      ${this.options.title || toolbar !== nothing ? html`<div class="header">
        ${this.options.title ? html`<h3 class="title">${this.options.title}</h3>` : nothing}
        ${toolbar}
      </div>` : nothing}
      <div class=${classMap({stack: true, tight: this.hasAxisTitles})}>
        ${legend && pos === 'left'
          ? html`<div class="row">${this.renderLegend(true)}${plot}</div>`
          : html`${legend && pos === 'top' ? this.renderLegend() : nothing}
            ${plot}
            ${legend && pos === 'bottom' ? this.renderLegend() : nothing}`}
      </div>
      <md-dialog aria-label="Chart data">
        <div slot="headline">${this.options.title ?? this.chartType} data</div>
        <div slot="content">${this.renderTable()}</div>
        <div slot="actions"><md-text-button @click=${() => this.dialogEl.close()}>Close</md-text-button></div>
      </md-dialog>`;
  }
}
