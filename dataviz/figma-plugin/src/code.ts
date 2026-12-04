/**
 * m3-charts kit builder (Figma development plugin).
 *
 * Builds the Figma data-viz kit from the same numbers the web components use:
 * BAR_RULES / barLayout() and the extended palette are imported from src/tokens,
 * and the bar-rules docs text comes from src/stories/BarRules.mdx (see build.mjs).
 *
 * Every fill, stroke, radius and opacity is bound to a variable in the "Chart"
 * collection, which aliases the file's own BrandColors / Primitives roles.
 * Each step tags what it builds with plugin data and only ever replaces its own nodes.
 */
import {BAR_RULES, barLayout} from '../../src/tokens/bar-rules.js';
import {EXTENDED_COLORS} from '../../src/tokens/extended-colors.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const figma: any;
declare const __html__: string;
declare const BAR_RULES_DOC: string;

const TAG = 'm3kit';
/** The Data_Viz_v2 section in the Polaris library file, and fallbacks. */
const SECTION_ID = '115798:1685';
const SECTION_NAME = 'Data_Viz_v2';
/** Existing library components that are reused as-is. */
const LIB = {
  filterChip: {id: '53923:28270', name: 'Filter chip'},
  iconButton: {id: '57994:9704', name: '.Building Blocks/Icon Button/Small/Standard'},
  iconsPage: '55594:2483',
};

// ---------------------------------------------------------------------------
// Variables

const ALIAS = (id: string) => ({type: 'VARIABLE_ALIAS', id});
const hex = (h: string) => ({r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255});

type VarSpec = {name: string; type: 'COLOR' | 'FLOAT'; scopes: string[]; css?: string; desc?: string;
  alias?: string; chartAlias?: string; value?: any};

const FILLS = ['ALL_FILLS'];
const VAR_SPECS: VarSpec[] = [
  {name: 'Series/1', type: 'COLOR', scopes: FILLS, css: 'series-1', desc: 'Primary role. Categorical series 1.', alias: 'Schemes/Primary'},
  ...(['teal', 'amber', 'blue', 'pink', 'green', 'sky'] as const).map((k, i): VarSpec => ({
    name: `Series/${i + 2}`, type: 'COLOR', scopes: FILLS, css: `series-${i + 2}`,
    desc: `Extended colour ${k} (baseline).`, value: hex(EXTENDED_COLORS[k].color)})),
  {name: 'Series/8', type: 'COLOR', scopes: FILLS, css: 'series-8', desc: 'Tertiary role.', alias: 'Schemes/Tertiary'},
  ...([
    ['Surface', 'Schemes/Background', ['FRAME_FILL', 'SHAPE_FILL'], 'surface'],
    ['Mark separator', 'Schemes/Background', ['FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR'], 'mark-separator'],
    ['Axis', 'Schemes/Outline', ['STROKE_COLOR', 'SHAPE_FILL'], 'axis'],
    ['Grid', 'Schemes/Outline Variant', ['STROKE_COLOR', 'SHAPE_FILL'], 'grid'],
    ['Label', 'Schemes/On Surface Variant', ['TEXT_FILL'], 'label'],
    ['Title', 'Schemes/On Surface', ['TEXT_FILL'], 'title'],
    ['Tooltip container', 'Schemes/Inverse Surface', ['FRAME_FILL', 'SHAPE_FILL'], 'tooltip-container'],
    ['Tooltip text', 'Schemes/Inverse On Surface', ['TEXT_FILL'], 'tooltip-text'],
    ['Skeleton', 'Schemes/Surface Container Highest', ['FRAME_FILL', 'SHAPE_FILL'], 'skeleton'],
    ['Skeleton highlight', 'Schemes/Surface Container', ['FRAME_FILL', 'SHAPE_FILL'], 'skeleton-highlight'],
    ['Threshold', 'Schemes/Error', ['STROKE_COLOR', 'SHAPE_FILL'], 'threshold'],
    ['Track', 'Schemes/Primary Fixed', ['FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR'], 'track'],
    ['Gauge indicator', 'Schemes/Primary', ['SHAPE_FILL', 'STROKE_COLOR'], 'gauge-indicator'],
    ['Focus', 'Schemes/Secondary', ['STROKE_COLOR', 'SHAPE_FILL'], 'focus'],
    ['Range marker', 'Schemes/On Surface', ['SHAPE_FILL', 'STROKE_COLOR'], 'range-marker'],
    ['Status/Bad', 'Schemes/Error', FILLS, 'status-bad'],
    ['Legend selected container', 'Schemes/Primary Container', ['FRAME_FILL', 'SHAPE_FILL'], 'legend-selected-container'],
    ['Legend selected text', 'Schemes/On Primary Container', ['TEXT_FILL'], 'legend-selected-text'],
  ] as [string, string, string[], string][]).map(([name, alias, scopes, css]): VarSpec =>
    ({name, type: 'COLOR', scopes, css, alias})),
  {name: 'Status/Good', type: 'COLOR', scopes: FILLS, css: 'status-good', desc: 'Series 6 (green).', chartAlias: 'Series/6'},
  {name: 'Status/Warn', type: 'COLOR', scopes: FILLS, css: 'status-warn', desc: 'Series 3 (amber).', chartAlias: 'Series/3'},
  {name: 'Bar/Max thickness', type: 'FLOAT', scopes: ['WIDTH_HEIGHT'], desc: 'Thickest any bar may be.', value: BAR_RULES.maxThickness},
  {name: 'Bar/Min thickness', type: 'FLOAT', scopes: ['WIDTH_HEIGHT'], desc: 'Thinnest a bar may be.', value: BAR_RULES.minThickness},
  {name: 'Bar/Category gap %', type: 'FLOAT', scopes: [], desc: 'Share of the slot left as gap (percent).', value: Math.round(BAR_RULES.slotGap * 100)},
  {name: 'Bar/Group gap', type: 'FLOAT', scopes: ['GAP'], desc: 'Gap between bars inside a group.', value: BAR_RULES.groupGap},
  {name: 'Bar/Segment gap', type: 'FLOAT', scopes: ['GAP'], desc: 'Gap between stacked segments.', value: BAR_RULES.segmentGap},
  {name: 'Bar/Touching gap', type: 'FLOAT', scopes: ['GAP'], desc: 'Gap between histogram bins.', value: BAR_RULES.touchingGap},
  {name: 'Bar/Touching radius', type: 'FLOAT', scopes: ['CORNER_RADIUS'], desc: 'Histogram bar radius.', value: BAR_RULES.touchingRadius},
  {name: 'Bar/Compact thickness', type: 'FLOAT', scopes: ['WIDTH_HEIGHT'], desc: 'Compact range bar thickness.', value: BAR_RULES.compactThickness},
  {name: 'Bar/Radius', type: 'FLOAT', scopes: ['CORNER_RADIUS'], css: 'bar-shape', desc: 'Data-end radius = Primitives/Corner/Extra-small.', alias: 'Corner/Extra-small'},
  {name: 'Bar/Compact radius', type: 'FLOAT', scopes: ['CORNER_RADIUS'], desc: 'Compact bars and gauge ends = Primitives/Corner/Full.', alias: 'Corner/Full'},
  // Figma reads an opacity variable as a percentage (30 = 30%); the CSS tokens use 0–1.
  ...([['Opacity/Dim', 0.3, 'dim-opacity'], ['Opacity/Area', 0.3, 'area-opacity'], ['Opacity/Stacked area', 0.7, 'stacked-area-opacity'],
    ['Opacity/Band', 0.2, 'band-opacity'], ['Opacity/Bubble', 0.6, 'bubble-opacity']] as [string, number, string][])
    .map(([name, value, css]): VarSpec => ({name, type: 'FLOAT', scopes: ['OPACITY'], css, value: Math.round(value * 100),
      desc: `Percent in Figma; ${value} in CSS.`})),
];

const VARS: Record<string, any> = {};

async function ensureVariables(): Promise<string> {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  let chart = cols.find((c: any) => c.name === 'Chart');
  const lookup: Record<string, any> = {};
  for (const c of cols.filter((c: any) => c.name === 'BrandColors' || c.name === 'Primitives')) {
    for (const id of c.variableIds) { const v = await figma.variables.getVariableByIdAsync(id); lookup[v.name] = v; }
  }
  let created = 0;
  let updated = 0;
  if (!chart) {
    chart = figma.variables.createVariableCollection('Chart');
    chart.renameMode(chart.modes[0].modeId, 'Baseline');
  }
  const mode = chart.modes[0].modeId;
  const existing: Record<string, any> = {};
  for (const id of chart.variableIds) { const v = await figma.variables.getVariableByIdAsync(id); existing[v.name] = v; }
  for (const s of VAR_SPECS) {
    const have = existing[s.name];
    if (have) {
      // Keep raw numbers in step with the code (bar rules, opacities); aliases and colours are left alone.
      if (s.type === 'FLOAT' && s.value !== undefined && have.valuesByMode[mode] !== s.value) {
        have.setValueForMode(mode, s.value);
        if (s.desc) have.description = s.desc;
        updated++;
      }
      continue;
    }
    let value = s.value;
    if (s.alias) {
      if (!lookup[s.alias]) throw new Error(`The file has no variable "${s.alias}" to alias for ${s.name}`);
      value = ALIAS(lookup[s.alias].id);
    }
    if (s.chartAlias) value = ALIAS(existing[s.chartAlias].id);
    const v = figma.variables.createVariable(s.name, chart, s.type);
    v.scopes = s.scopes;
    if (s.css) v.setVariableCodeSyntax('WEB', `var(--m3-chart-${s.css})`);
    if (s.desc) v.description = s.desc;
    v.setValueForMode(mode, value);
    existing[s.name] = v;
    created++;
  }
  Object.assign(VARS, existing);
  return `Chart collection: ${Object.keys(existing).length} variables (${created} new, ${updated} updated).`;
}

function V(name: string) {
  const v = VARS[name];
  if (!v) throw new Error(`Missing Chart variable "${name}". Run step 1 again.`);
  return v;
}

/** The variable's resolved colour, used as the paint's base so an unresolved alias never shows black. */
function baseColor(v: any, n?: any) {
  try {
    const c = n && v.resolveForConsumer ? v.resolveForConsumer(n).value : null;
    if (c && typeof c.r === 'number') return {r: c.r, g: c.g, b: c.b};
  } catch (_) { /* not resolvable yet: fall back */ }
  return {r: 0, g: 0, b: 0};
}
const paint = (name: string, n?: any) =>
  figma.variables.setBoundVariableForPaint({type: 'SOLID', color: baseColor(V(name), n)}, 'color', V(name));
/** Already bound to this variable (e.g. an instance inheriting Series/1): leave it, re-binding an alias renders black. */
const boundTo = (paints: any, name: string) =>
  Array.isArray(paints) && paints.length === 1 && paints[0].boundVariables?.color?.id === V(name).id;
const fill = (n: any, name: string) => { if (!boundTo(n.fills, name)) n.fills = [paint(name, n)]; };
const stroke = (n: any, name: string, weight: number, align = 'INSIDE') => {
  if (!boundTo(n.strokes, name)) n.strokes = [paint(name, n)];
  n.strokeWeight = weight; n.strokeAlign = align;
};
const bind = (n: any, field: string, name: string) => n.setBoundVariable(field, V(name));
const noFill = (n: any) => { n.fills = []; };

/** Auto-layout frame that hugs its content on both axes (plain Plugin API, no helpers). */
function al(direction = 'HORIZONTAL', props: Record<string, any> = {}) {
  const f = figma.createFrame();
  f.layoutMode = direction;
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = 'AUTO';
  f.fills = [];
  f.clipsContent = false;
  Object.assign(f, props);
  return f;
}

/** Turn a component/frame into auto layout. Size first: resize() resets sizing modes. */
function layout(n: any, direction: string, opts: {gap?: number; w?: number; h?: number; primary?: string; counter?: string; align?: string} = {}) {
  if (opts.w !== undefined || opts.h !== undefined) n.resize(opts.w ?? n.width, opts.h ?? n.height);
  n.layoutMode = direction;
  n.itemSpacing = opts.gap ?? 0;
  n.primaryAxisSizingMode = opts.primary ?? 'AUTO';
  n.counterAxisSizingMode = opts.counter ?? 'AUTO';
  if (opts.align) n.counterAxisAlignItems = opts.align;
}
const CORNERS = ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'];

// ---------------------------------------------------------------------------
// Text

const TYPE: Record<string, {w: string; s: number; lh: number}> = {
  'label-small': {w: 'Medium', s: 11, lh: 16},
  'label-medium': {w: 'Medium', s: 12, lh: 16},
  'body-small': {w: 'Regular', s: 12, lh: 16},
  'body-medium': {w: 'Regular', s: 14, lh: 20},
  'title-small': {w: 'Medium', s: 14, lh: 20},
  'title-medium': {w: 'Medium', s: 16, lh: 24},
  'headline-small': {w: 'Regular', s: 24, lh: 32},
  'display-small': {w: 'Regular', s: 36, lh: 44},
};
let FONT = 'Roboto';
const STYLES: Record<string, any> = {};

async function loadText() {
  try {
    await figma.loadFontAsync({family: 'Roboto', style: 'Regular'});
    await figma.loadFontAsync({family: 'Roboto', style: 'Medium'});
  } catch {
    FONT = 'Inter';
    await figma.loadFontAsync({family: 'Inter', style: 'Regular'});
    await figma.loadFontAsync({family: 'Inter', style: 'Medium'});
  }
  // Reuse the file's own M3 text styles when their names match the role.
  const styles = await figma.getLocalTextStylesAsync();
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
  for (const role of Object.keys(TYPE)) {
    const want = norm(role);
    const st = styles.find((s: any) => norm(s.name).endsWith(want)) ?? styles.find((s: any) => norm(s.name).includes(want) && !/emph/i.test(s.name));
    if (st) {
      try { await figma.loadFontAsync(st.fontName); STYLES[role] = st; } catch { /* keep inline type */ }
    }
  }
}

async function text(chars: string, role: string, color: string, name?: string) {
  const t = figma.createText();
  const ty = TYPE[role];
  t.fontName = {family: FONT, style: ty.w};
  t.fontSize = ty.s;
  t.lineHeight = {unit: 'PIXELS', value: ty.lh};
  t.characters = chars;
  if (STYLES[role]) await t.setTextStyleIdAsync(STYLES[role].id);
  fill(t, color);
  if (name) t.name = name;
  return t;
}

// ---------------------------------------------------------------------------
// Placement

async function section() {
  let sec = await figma.getNodeByIdAsync(SECTION_ID);
  if (!sec || sec.type !== 'SECTION') {
    sec = figma.currentPage.findChild((n: any) => n.type === 'SECTION' && n.name === SECTION_NAME);
  }
  if (!sec) {
    sec = figma.createSection();
    sec.name = SECTION_NAME;
    const right = Math.max(0, ...figma.currentPage.children.map((n: any) => n.x + n.width));
    sec.x = right + 200; sec.y = 0;
    sec.resizeWithoutConstraints(2000, 1000);
    return sec;
  }
  let p = sec.parent;
  while (p && p.type !== 'PAGE') p = p.parent;
  if (p && p !== figma.currentPage) await figma.setCurrentPageAsync(p);
  return sec;
}

/** A tagged, auto-layout frame for one step, replacing that step's previous frame. */
async function stepFrame(sec: any, key: string, title: string, intro: string) {
  const old = sec.children.find((n: any) => n.getPluginData(TAG) === key);
  const f = al('VERTICAL', {name: `Kit / ${title}`, itemSpacing: 32,
    paddingTop: 40, paddingBottom: 40, paddingLeft: 40, paddingRight: 40});
  fill(f, 'Surface');
  stroke(f, 'Grid', 1);
  CORNERS.forEach((c) => (f[c] = 16));
  f.setPluginData(TAG, key);
  sec.appendChild(f);
  if (old) { f.x = old.x; f.y = old.y; old.remove(); } else {
    const others = sec.children.filter((n: any) => n !== f);
    f.x = 32;
    f.y = Math.max(0, ...others.map((n: any) => n.y + n.height)) + 80;
  }
  f.appendChild(await text(title, 'headline-small', 'Title'));
  const p = await text(intro, 'body-medium', 'Label');
  f.appendChild(p);
  p.layoutSizingHorizontal = 'FIXED';
  p.resize(900, p.height);
  p.textAutoResize = 'HEIGHT';
  return f;
}

/** Stack the kit frames in build order so a frame that grew never overlaps the next one. */
function restack(sec: any) {
  const kit = ORDER.map((k) => sec.children.find((n: any) => n.getPluginData(TAG) === k)).filter(Boolean);
  if (!kit.length) return;
  let y = Math.min(...kit.map((n: any) => n.y));
  for (const n of kit) { n.y = y; y += n.height + 80; }
}

function fitSection(sec: any) {
  const kids = sec.children;
  const w = Math.max(sec.width, ...kids.map((n: any) => n.x + n.width + 64));
  const h = Math.max(sec.height, ...kids.map((n: any) => n.y + n.height + 64)); // only ever grow
  sec.resizeWithoutConstraints(w, h);
}

/** A labelled group inside a step frame. */
async function group(parent: any, label: string, direction = 'HORIZONTAL') {
  const wrap = al('VERTICAL', {name: label, itemSpacing: 12});
  noFill(wrap);
  wrap.appendChild(await text(label, 'title-small', 'Title'));
  const row = al(direction, {name: `${label} / items`, itemSpacing: 32});
  noFill(row);
  row.counterAxisAlignItems = 'CENTER';
  wrap.appendChild(row);
  parent.appendChild(wrap);
  return row;
}

/** Combine components into a set that lays itself out (no variants stacked at 0,0). */
function variants(components: any[], parent: any, name: string, desc: string, columns?: number) {
  const set = figma.combineAsVariants(components, parent);
  set.name = name;
  set.description = desc;
  set.layoutMode = 'HORIZONTAL';
  set.layoutWrap = 'WRAP';
  set.itemSpacing = 24;
  set.counterAxisSpacing = 24;
  set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 24;
  set.primaryAxisSizingMode = 'FIXED';
  set.counterAxisSizingMode = 'AUTO';
  set.counterAxisAlignItems = 'CENTER';
  noFill(set);
  if (columns) {
    const w = Math.max(...components.map((c) => c.width));
    set.resize(48 + columns * w + (columns - 1) * 24, set.height);
  } else {
    set.resize(Math.min(1400, 48 + components.reduce((s, c) => s + c.width + 24, 0)), set.height);
  }
  // resize() fixes both axes; let the height hug the wrapped rows again.
  set.primaryAxisSizingMode = 'FIXED';
  set.counterAxisSizingMode = 'AUTO';
  return set;
}

function component(name: string, desc?: string) {
  const c = figma.createComponent();
  c.name = name;
  if (desc) c.description = desc;
  noFill(c);
  return c;
}

/** Key of a component property by its display name (keys carry a #id suffix). */
const propKey = (node: any, name: string) =>
  Object.keys(node.componentProperties ?? node.componentPropertyDefinitions ?? {}).find((k) => k.split('#')[0] === name);

function setProp(inst: any, name: string, value: any) {
  const k = propKey(inst, name);
  if (k) inst.setProperties({[k]: value});
}

/** Find a part component (or variant) built by step 2 or 3. */
async function part(sec: any, setName: string, variant?: Record<string, string>) {
  const frames = sec.children.filter((n: any) => ['parts', 'compact'].includes(n.getPluginData(TAG)));
  for (const f of frames) {
    const node = f.findOne((n: any) => (n.type === 'COMPONENT_SET' || n.type === 'COMPONENT') && n.name === setName &&
      !(n.parent && n.parent.type === 'COMPONENT_SET'));
    if (!node) continue;
    if (node.type === 'COMPONENT') return node;
    if (!variant) return node.defaultVariant;
    const want = Object.entries(variant).map(([k, v]) => `${k}=${v}`);
    const hit = node.children.find((c: any) => want.every((w) => c.name.split(', ').includes(w)));
    if (hit) return hit;
  }
  throw new Error(`Part "${setName}" not found. Run step 2 (and 3) first.`);
}

// ---------------------------------------------------------------------------
// Step 2: parts

const SAMPLE_SERIES = ['Series/1', 'Series/2', 'Series/3', 'Series/4'];

function bar(orientation: string, end: string, state: string) {
  const vert = orientation === 'Vertical';
  const c = component(`Orientation=${orientation}, End=${end}, State=${state}`);
  c.resize(vert ? BAR_RULES.maxThickness : 96, vert ? 96 : BAR_RULES.maxThickness);
  bind(c, vert ? 'width' : 'height', 'Bar/Max thickness');
  fill(c, 'Series/1');
  const dataEnd = vert ? ['topLeftRadius', 'topRightRadius'] : ['topRightRadius', 'bottomRightRadius'];
  const corners = end === 'Data end' ? dataEnd : end === 'None' ? [] : CORNERS;
  for (const k of corners) bind(c, k, end === 'Pill' ? 'Bar/Compact radius' : 'Bar/Radius');
  if (state === 'Dimmed') bind(c, 'opacity', 'Opacity/Dim');
  if (state === 'Active') stroke(c, 'Focus', 2, 'OUTSIDE');
  return c;
}

async function buildParts(sec: any) {
  const f = await stepFrame(sec, 'parts', 'Chart parts',
    'Building blocks for every chart. All fills, strokes, radii and opacities are bound to the Chart variables. ' +
    `Bars are ${BAR_RULES.maxThickness}px (Bar/Max thickness) with a ${BAR_RULES.radius}px data-end radius (Bar/Radius); ` +
    'swap the fill to another Series variable for other groups.');

  // Bars
  const bars: any[] = [];
  for (const o of ['Vertical', 'Horizontal']) for (const e of ['Data end', 'Both', 'None', 'Pill'])
    for (const s of ['Default', 'Dimmed', 'Active']) bars.push(bar(o, e, s));
  const barRow = await group(f, 'Bar');
  const barSet = variants(bars, barRow, 'Chart/Bar',
    'Bar mark for m3-bar-chart, m3-grouped-bar-chart, m3-stacked-bar-chart and m3-range-bar-chart. ' +
    'Data end: single and grouped bars (round the end away from zero). Both: range bars. None: inner stacked segments. ' +
    'Pill: bars under 8px. Dimmed: legend hover / active point on another series. Active: keyboard focus.');
  // A fixed grid reads better than wrapping: one row per End, columns are Vertical × State then Horizontal × State.
  barSet.layoutMode = 'NONE';
  const PAD = 24, GAP = 32, CELL = 96;
  const ENDS = ['Data end', 'Both', 'None', 'Pill'];
  const STATES = ['Default', 'Dimmed', 'Active'];
  const vCol = BAR_RULES.maxThickness + GAP;
  const hX0 = PAD + STATES.length * vCol + GAP;
  bars.forEach((b, i) => {
    const vert = i < 12;
    const e = Math.floor((i % 12) / 3), s = i % 3;
    b.x = vert ? PAD + s * vCol : hX0 + s * (CELL + GAP);
    b.y = PAD + e * (CELL + GAP) + (vert ? 0 : (CELL - BAR_RULES.maxThickness) / 2);
  });
  barSet.resize(hX0 + STATES.length * (CELL + GAP) - GAP + PAD, PAD * 2 + ENDS.length * (CELL + GAP) - GAP);

  // Axis label (text property)
  const lab = component('Chart/Axis label', 'Tick label (label-small, Chart/Label). Left-axis labels align right, 8px from the plot; bottom labels centre under the tick, 16px below.');
  layout(lab, 'HORIZONTAL');
  const labT = await text('100', 'label-small', 'Label', 'Label');
  lab.appendChild(labT);
  labT.componentPropertyReferences = {characters: lab.addComponentProperty('Label', 'TEXT', '100')};

  // Axis line and gridline
  const line = (o: string, color: string) => {
    const c = component(`Orientation=${o}`);
    c.resize(o === 'Horizontal' ? 240 : 1, o === 'Horizontal' ? 1 : 160);
    fill(c, color);
    return c;
  };
  const lines = await group(f, 'Axis and grid');
  lines.appendChild(lab);
  variants([line('Horizontal', 'Axis'), line('Vertical', 'Axis')], lines, 'Chart/Axis line',
    'Domain axis line, 1px Chart/Axis. Also the zero line when values go negative.');
  variants([line('Horizontal', 'Grid'), line('Vertical', 'Grid')], lines, 'Chart/Gridline',
    'Value gridline at each tick, 1px Chart/Grid.');

  // Threshold
  const th = component('Chart/Threshold', 'Threshold line (options.thresholds): 1.5px dashed 4/4 in Chart/Threshold, label right-aligned above.');
  layout(th, 'VERTICAL', {gap: 2, w: 240, counter: 'FIXED', align: 'MAX'});
  const thT = await text('Target', 'label-small', 'Label', 'Label');
  fill(thT, 'Threshold');
  th.appendChild(thT);
  thT.componentPropertyReferences = {characters: th.addComponentProperty('Label', 'TEXT', 'Target')};
  const dash = figma.createLine();
  dash.name = 'Line';
  th.appendChild(dash);
  dash.layoutSizingHorizontal = 'FILL';
  stroke(dash, 'Threshold', 1.5, 'CENTER');
  dash.dashPattern = [4, 4];
  const misc = await group(f, 'Threshold, markers, focus');
  misc.appendChild(th);

  // Point marker
  const dot = (state: string) => {
    const c = component(`State=${state}`);
    const r = state === 'Active' ? 5 : 3;
    c.resize(r * 2, r * 2);
    const e = figma.createEllipse();
    e.name = 'Point'; e.resize(r * 2, r * 2);
    fill(e, 'Series/1');
    stroke(e, 'Mark separator', state === 'Active' ? 2 : 1, 'OUTSIDE');
    c.appendChild(e);
    return c;
  };
  variants([dot('Default'), dot('Active')], misc, 'Chart/Point marker',
    'Line and area point (radius 3, active 5) with a Chart/Mark separator outline.');

  // Focus ring
  const fr = component('Chart/Focus ring', 'Keyboard focus marker: radius 8, 2px Chart/Focus, no fill.');
  fr.resize(16, 16);
  const ring = figma.createEllipse();
  ring.name = 'Ring'; ring.resize(16, 16); noFill(ring);
  stroke(ring, 'Focus', 2, 'CENTER');
  fr.appendChild(ring);
  misc.appendChild(fr);

  // Tooltip row + tooltip
  const row = component('Chart/Tooltip row', 'One series in the tooltip: 8px dot, label, value right-aligned.');
  layout(row, 'HORIZONTAL', {gap: 8, w: 160, h: 16, primary: 'FIXED', align: 'CENTER'});
  const swatch = figma.createRectangle();
  swatch.name = 'Dot'; swatch.resize(8, 8);
  CORNERS.forEach((k) => bind(swatch, k, 'Bar/Touching radius'));
  fill(swatch, 'Series/1');
  row.appendChild(swatch);
  const rowL = await text('Series 1', 'body-small', 'Tooltip text', 'Label');
  row.appendChild(rowL);
  rowL.layoutSizingHorizontal = 'FILL';
  const rowV = await text('42', 'body-small', 'Tooltip text', 'Value');
  row.appendChild(rowV);
  rowL.componentPropertyReferences = {characters: row.addComponentProperty('Label', 'TEXT', 'Series 1')};
  rowV.componentPropertyReferences = {characters: row.addComponentProperty('Value', 'TEXT', '42')};

  const tip = component('Chart/Tooltip', 'Chart tooltip (inverse surface, extra-small corner). Title in label-medium, rows in body-small.');
  layout(tip, 'VERTICAL', {gap: 2});
  tip.paddingTop = tip.paddingBottom = 6; tip.paddingLeft = tip.paddingRight = 8;
  fill(tip, 'Tooltip container');
  CORNERS.forEach((k) => bind(tip, k, 'Bar/Radius'));
  const tipT = await text('March', 'label-medium', 'Tooltip text', 'Title');
  tip.appendChild(tipT);
  tipT.componentPropertyReferences = {characters: tip.addComponentProperty('Title', 'TEXT', 'March')};
  for (let i = 0; i < 2; i++) {
    const r = row.createInstance();
    tip.appendChild(r);
    setProp(r, 'Label', `Series ${i + 1}`);
    setProp(r, 'Value', i ? '35' : '42');
    // Row 1 keeps the main component's Series/1; only later rows get an override.
    const d = i ? r.findOne((n: any) => n.name === 'Dot') : null;
    if (d) fill(d, SAMPLE_SERIES[i]);
  }
  const tips = await group(f, 'Tooltip');
  tips.appendChild(tip);
  // The row's text is Tooltip text (light), so show the main component on the tooltip colour.
  const rowBg = al('HORIZONTAL', {name: 'Tooltip row preview'});
  rowBg.paddingTop = rowBg.paddingBottom = 6; rowBg.paddingLeft = rowBg.paddingRight = 8;
  fill(rowBg, 'Tooltip container');
  CORNERS.forEach((k) => bind(rowBg, k, 'Bar/Radius'));
  tips.appendChild(rowBg);
  rowBg.appendChild(row);

  // Legend: the library's Filter chip with a swatch in its icon slot.
  const sw = (selected: boolean) => {
    const c = component(`Selected=${selected ? 'On' : 'Off'}`);
    c.resize(12, 12);
    CORNERS.forEach((k) => bind(c, k, 'Bar/Touching radius'));
    stroke(c, 'Series/1', 2, 'INSIDE');
    if (selected) fill(c, 'Series/1');
    return c;
  };
  const legend = await group(f, 'Legend');
  const swSet = variants([sw(true), sw(false)], legend, 'Chart/Legend swatch',
    'Legend swatch in the chip icon slot: 12px, 2px border, filled when the series is shown.');
  const note = await legendItem(legend, swSet);
  return {frame: f, note};
}

/** Wraps the library Filter chip (reused as-is) with the legend swatch in its icon slot. */
async function legendItem(parent: any, swSet: any) {
  const notes: string[] = [];
  let chipSet = await figma.getNodeByIdAsync(LIB.filterChip.id);
  if (!chipSet) {
    const page = await figma.getNodeByIdAsync('55141:14174');
    if (page) { await page.loadAsync(); chipSet = page.findOne((n: any) => n.type === 'COMPONENT_SET' && n.name === LIB.filterChip.name); }
  }
  if (!chipSet) throw new Error('Filter chip component not found in this file.');
  const defs = chipSet.componentPropertyDefinitions;
  const on = swSet.children.find((c: any) => c.name === 'Selected=On');

  const c = component('Chart/Legend item',
    'Legend entry for every chart with a legend: the library Filter chip (reused as-is, selected = series shown) ' +
    'with Chart/Legend swatch in its icon slot. Maps to md-filter-chip inside md-chip-set.');
  layout(c, 'HORIZONTAL', {gap: 4, align: 'CENTER'});
  const chip = chipSet.defaultVariant.createInstance();
  chip.name = 'Filter chip';
  c.appendChild(chip);

  // Selected variant + leading icon on, via whatever the library calls them.
  const props: Record<string, any> = {};
  for (const [k, d] of Object.entries<any>(defs)) {
    const n = k.split('#')[0].toLowerCase();
    if (d.type === 'VARIANT' && /select/.test(n)) {
      const opt = d.variantOptions.find((o: string) => /^(on|true|yes|selected)$/i.test(o));
      if (opt) props[k] = opt;
    }
    if (d.type === 'VARIANT' && /^state$/.test(n)) {
      const opt = d.variantOptions.find((o: string) => /^enabled$|^default$/i.test(o));
      if (opt) props[k] = opt;
    }
    if (d.type === 'BOOLEAN' && /(lead|icon)/.test(n) && !/trail/.test(n)) props[k] = true;
  }
  try { chip.setProperties(props); notes.push(`chip props: ${Object.keys(props).map((k) => k.split('#')[0]).join(', ') || 'none'}`); }
  catch (e: any) { notes.push(`chip variant not set (${e.message})`); }

  // Label text
  const textKey = Object.keys(chip.componentProperties).find((k) => chip.componentProperties[k].type === 'TEXT');
  if (textKey) chip.setProperties({[textKey]: 'Series 1'});
  else {
    const t = chip.findOne((n: any) => n.type === 'TEXT');
    if (t) { await figma.loadFontAsync(t.fontName); t.characters = 'Series 1'; }
  }

  // Icon slot -> swatch
  const swapKey = Object.keys(chip.componentProperties).find((k) => chip.componentProperties[k].type === 'INSTANCE_SWAP' &&
    /(lead|icon)/i.test(k) && !/trail/i.test(k));
  let swapped = false;
  if (swapKey) {
    try { chip.setProperties({[swapKey]: on.id}); swapped = true; } catch (e: any) { notes.push(`icon swap refused (${e.message})`); }
  }
  if (!swapped) {
    const icon = chip.findOne((n: any) => n.type === 'INSTANCE' && n.visible && /icon|check/i.test(n.name) && n.width <= 24);
    if (icon) { try { icon.swapComponent(on); swapped = true; } catch { /* nested swap not allowed */ } }
  }
  if (!swapped) {
    // Fallback: swatch beside the chip, inside the wrapper.
    const s = on.createInstance();
    c.insertChild(0, s);
    notes.push('chip has no swappable icon slot: swatch placed beside the chip');
  } else notes.push('swatch placed in the chip icon slot');
  chip.isExposedInstance = true;
  parent.appendChild(c);
  return notes.join('; ');
}

// ---------------------------------------------------------------------------
// Step 3: compact range bar

async function buildCompact(sec: any) {
  const f = await stepFrame(sec, 'compact', 'Compact range bar',
    `m3-compact-range-bar: one low–high span on an ${BAR_RULES.compactThickness}px pill track, with an optional marker ` +
    'for the current value and optional "low – high" text. For table cells, lists and KPI cards. ' +
    'Toggle Show marker / Show values; pick a Status.');
  const T = BAR_RULES.compactThickness;
  const make = async (status: string) => {
    const c = component(`Status=${status}`);
    layout(c, 'HORIZONTAL', {gap: 12, w: 240, h: 24, primary: 'FIXED', align: 'CENTER'});
    // Auto layout only. Instances can't move or resize inner layers, but they can override padding, so:
    //   Track row: padding left = low, padding right = (max − high), Range fills between.
    //   Marker row: padding left = value. It overlaps the track (negative gap) so the 16px marker centres on it.
    const MH = 16;
    const W = 240 - 12 - 56; // component width − gap − values column
    // Bar = the 16px Marker row (in flow, sets the height) with the 8px Track pinned behind it at
    // y = 4, stretched to full width. The marker centres on the track by construction.
    const bar = al('VERTICAL', {name: 'Bar'});
    c.appendChild(bar);
    bar.layoutSizingHorizontal = 'FILL';
    const mrow = al('HORIZONTAL', {name: 'Marker row', paddingLeft: Math.round(W * 0.55 - 1)});
    bar.appendChild(mrow);
    mrow.layoutSizingHorizontal = 'FILL';
    const marker = figma.createRectangle();
    marker.name = 'Marker'; mrow.appendChild(marker);
    marker.resize(2, MH);
    CORNERS.forEach((k) => (marker[k] = 1));
    fill(marker, 'Range marker');
    stroke(marker, 'Mark separator', 1.5, 'OUTSIDE');
    const track = al('HORIZONTAL', {name: 'Track'});
    bar.insertChild(0, track); // behind the marker
    track.layoutPositioning = 'ABSOLUTE';
    track.primaryAxisSizingMode = 'FIXED';
    track.counterAxisSizingMode = 'FIXED';
    CORNERS.forEach((k) => bind(track, k, 'Bar/Compact radius'));
    fill(track, 'Track');
    track.paddingLeft = Math.round(W * 0.3);
    track.paddingRight = Math.round(W * 0.3);
    const range = figma.createRectangle();
    range.name = 'Range'; track.appendChild(range);
    range.resize(W * 0.4, T);
    range.layoutSizingHorizontal = 'FILL';
    bind(range, 'height', 'Bar/Compact thickness');
    CORNERS.forEach((k) => bind(range, k, 'Bar/Compact radius'));
    fill(range, {Default: 'Series/1', Good: 'Status/Good', Warn: 'Status/Warn', Bad: 'Status/Bad'}[status]!);
    const values = await text('12 – 28', 'label-medium', 'Label', 'Values');
    c.appendChild(values);
    values.textAutoResize = 'HEIGHT';
    values.resize(56, values.height);
    values.layoutSizingHorizontal = 'FIXED';
    track.resize(bar.width, T);
    track.x = 0; track.y = (MH - T) / 2;
    bind(track, 'height', 'Bar/Compact thickness');
    track.constraints = {horizontal: 'STRETCH', vertical: 'CENTER'};
    return c;
  };
  const comps = [];
  for (const s of ['Default', 'Good', 'Warn', 'Bad']) comps.push(await make(s));
  const row = await group(f, 'Component');
  const set = variants(comps, row, 'Chart/Compact range bar',
    'Maps to <m3-compact-range-bar>. Status → status="good|warn|bad" (Default = series 1). ' +
    'Show marker → value; Show values → show-values. Set low/high with the Track left/right padding and the value with the Marker row left padding (px along the track).', 1);
  const mk = set.addComponentProperty('Show marker', 'BOOLEAN', true);
  const vk = set.addComponentProperty('Show values', 'BOOLEAN', true);
  const tk = set.addComponentProperty('Values', 'TEXT', '12 – 28');
  for (const c of set.children) {
    c.findOne((n: any) => n.name === 'Marker').componentPropertyReferences = {visible: mk};
    c.findOne((n: any) => n.name === 'Values').componentPropertyReferences = {visible: vk, characters: tk};
  }

  // In a table column: equal-width bars whatever the text.
  const ex = await group(f, 'Example: table column', 'VERTICAL');
  ex.itemSpacing = 8;
  const rows: [string, string, number, number, number][] = [
    // [status, label, low, high − low, value] on a 0–100 scale; the bar matches the label.
    ['Default', '12 – 28', 0.12, 0.16, 0.2], ['Good', '40 – 65', 0.4, 0.25, 0.5],
    ['Warn', '5 – 9', 0.05, 0.04, 0.07], ['Bad', '70 – 98', 0.7, 0.28, 0.9],
  ];
  const sizeMisses: string[] = [];
  for (const [s, v, x, w, m] of rows) {
    const inst = set.children.find((c: any) => c.name === `Status=${s}`).createInstance();
    ex.appendChild(inst);
    setProp(inst, 'Values', v);
    const tr = inst.findOne((n: any) => n.name === 'Track');
    const mr = inst.findOne((n: any) => n.name === 'Marker row');
    const W = tr.width;
    const pad = (n: any, side: string, v: number) => {
      const want = Math.max(0, Math.round(v));
      n[side] = want;
      if (n[side] !== want) sizeMisses.push(`${s}/${n.name}.${side} ${n[side]}≠${want}`);
    };
    pad(tr, 'paddingLeft', W * x);
    pad(tr, 'paddingRight', W * (1 - x - Math.max(w, 4 / W)));
    pad(mr, 'paddingLeft', W * m - 1);
  }
  return {frame: f, note: '4 status variants, Show marker / Show values / Values properties; example widths ' +
    (sizeMisses.length ? `NOT applied: ${sizeMisses.join(', ')}` : 'applied')};
}

// ---------------------------------------------------------------------------
// Chart scaffolding shared by templates and examples

let ICONS: {table?: any; more?: any} | null = null;
async function icons() {
  if (ICONS) return ICONS;
  ICONS = {};
  const page = await figma.getNodeByIdAsync(LIB.iconsPage);
  if (page) {
    await page.loadAsync();
    const comps = page.findAllWithCriteria({types: ['COMPONENT']});
    const by = (re: RegExp) => comps.find((c: any) => re.test(c.name));
    ICONS.table = by(/(^|[/= ])table[_ ]?(chart|view|rows)?$/i) ?? by(/table/i);
    ICONS.more = by(/(^|[/= ])more[_ ]?vert(ical)?$/i) ?? by(/more[_ ]?vert/i);
  }
  return ICONS;
}

async function iconButton(icon: any, label: string) {
  let set = await figma.getNodeByIdAsync(LIB.iconButton.id);
  if (!set) throw new Error('Icon button component not found in this file.');
  const inst = (set.type === 'COMPONENT_SET' ? set.defaultVariant : set).createInstance();
  inst.name = label;
  if (icon) {
    const key = Object.keys(inst.componentProperties).find((k) => inst.componentProperties[k].type === 'INSTANCE_SWAP');
    if (key) { try { inst.setProperties({[key]: icon.id}); } catch { /* keep default */ } }
    else {
      const nested = inst.findOne((n: any) => n.type === 'INSTANCE');
      if (nested) { try { nested.swapComponent(icon); } catch { /* keep default */ } }
    }
  }
  return inst;
}

/** Header: title (title-medium) + table / more icon buttons (md-icon-button). */
async function header(title: string, toolbar = true) {
  const h = al('HORIZONTAL', {name: 'Header', itemSpacing: 8});
  noFill(h);
  h.counterAxisAlignItems = 'CENTER';
  h.minHeight = 40;
  const t = await text(title, 'title-medium', 'Title', 'Title');
  h.appendChild(t);
  t.layoutSizingHorizontal = 'FILL';
  if (toolbar) {
    const ic = await icons();
    const tb = al('HORIZONTAL', {name: 'Toolbar', itemSpacing: 0});
    noFill(tb);
    tb.appendChild(await iconButton(ic.table, 'Show as table'));
    tb.appendChild(await iconButton(ic.more, 'More options'));
    h.appendChild(tb);
  }
  return h;
}

async function legendRow(sec: any, names: string[]) {
  const item = await part(sec, 'Chart/Legend item');
  const row = al('HORIZONTAL', {name: 'Legend', itemSpacing: 8});
  noFill(row);
  row.layoutWrap = 'WRAP';
  row.counterAxisSpacing = 8;
  for (let i = 0; i < names.length; i++) {
    const inst = item.createInstance();
    row.appendChild(inst);
    const chip = inst.findOne((n: any) => n.name === 'Filter chip');
    if (chip) {
      const tk = Object.keys(chip.componentProperties).find((k) => chip.componentProperties[k].type === 'TEXT');
      if (tk) chip.setProperties({[tk]: names[i]});
      else {
        const t = chip.findOne((n: any) => n.type === 'TEXT');
        if (t) { await figma.loadFontAsync(t.fontName); t.characters = names[i]; }
      }
    }
    // Recolour the swatch (fill + border) to this series. Found by its Series/1 binding, not its size:
    // the chip's icon slot resizes it. Series 1 itself needs no override.
    if (i) for (const n of [inst, ...inst.findAll(() => true)]) {
      if ('fills' in n && boundTo(n.fills, 'Series/1')) fill(n, `Series/${i + 1}`);
      if ('strokes' in n && boundTo(n.strokes, 'Series/1')) n.strokes = [paint(`Series/${i + 1}`, n)];
    }
  }
  return row;
}

/** Chart shell: bare (Chart/Surface), header, plot frame, legend. */
async function shell(parent: any, name: string, title: string, plotW: number, plotH: number, asComponent: boolean, toolbar = true) {
  const c = asComponent ? component(name) : figma.createFrame();
  if (!asComponent) c.name = name;
  layout(c, 'VERTICAL', {gap: 8, w: plotW, counter: 'FIXED'});
  fill(c, 'Surface');
  parent.appendChild(c);
  const h = await header(title, toolbar);
  c.appendChild(h);
  h.layoutSizingHorizontal = 'FILL';
  const plot = figma.createFrame();
  plot.name = 'Plot'; noFill(plot); plot.clipsContent = false;
  plot.resize(plotW, plotH);
  c.appendChild(plot);
  return {root: c, plot, header: h};
}

/** Value axis 0..max: gridlines + left labels. Returns the y scale. */
async function valueAxis(sec: any, plot: any, m: {l: number; t: number; w: number; h: number}, max: number, horizontal = false) {
  const grid = await part(sec, 'Chart/Gridline', {Orientation: horizontal ? 'Vertical' : 'Horizontal'});
  const label = await part(sec, 'Chart/Axis label');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const pos = (v: number) => horizontal ? m.l + (v / max) * m.w : m.t + m.h * (1 - v / max);
  for (const v of ticks) {
    const g = grid.createInstance();
    plot.appendChild(g);
    const l = label.createInstance();
    plot.appendChild(l);
    setProp(l, 'Label', String(v));
    if (horizontal) {
      g.resize(1, m.h); g.x = Math.round(pos(v)); g.y = m.t;
      l.x = Math.round(pos(v) - l.width / 2); l.y = m.t + m.h + 4;
    } else {
      g.resize(m.w, 1); g.x = m.l; g.y = Math.round(pos(v));
      l.x = m.l - 8 - l.width; l.y = Math.round(pos(v) - l.height / 2);
    }
  }
  return pos;
}

/** Domain axis: axis line + category labels at band centres. */
async function domainAxis(sec: any, plot: any, m: {l: number; t: number; w: number; h: number}, cats: string[], horizontal = false) {
  const axis = await part(sec, 'Chart/Axis line', {Orientation: horizontal ? 'Vertical' : 'Horizontal'});
  const label = await part(sec, 'Chart/Axis label');
  const a = axis.createInstance();
  plot.appendChild(a);
  if (horizontal) { a.resize(1, m.h); a.x = m.l; a.y = m.t; } else { a.resize(m.w, 1); a.x = m.l; a.y = m.t + m.h; }
  // d3 scaleBand with paddingInner = slotGap, paddingOuter = slotGap / 2 (as cartesian-chart.ts).
  const len = horizontal ? m.h : m.w;
  const pi = BAR_RULES.slotGap, po = pi / 2;
  const step = len / Math.max(1, cats.length - pi + po * 2);
  const band = step * (1 - pi);
  const start = (horizontal ? m.t : m.l) + step * po;
  const at = (i: number) => start + i * step;
  cats.forEach((c, i) => {
    const l = label.createInstance();
    plot.appendChild(l);
    setProp(l, 'Label', c);
    if (horizontal) { l.x = m.l - 8 - l.width; l.y = Math.round(at(i) + band / 2 - l.height / 2); }
    else { l.x = Math.round(at(i) + band / 2 - l.width / 2); l.y = m.t + m.h + 4; }
  });
  return {at, band};
}

function placeBar(plot: any, comp: any, series: number, x: number, y: number, w: number, h: number) {
  const b = comp.createInstance();
  plot.appendChild(b);
  // Thickness comes from barLayout(), so release the Max thickness binding on the instance.
  b.setBoundVariable('width', null);
  b.setBoundVariable('height', null);
  b.resize(Math.max(0.01, w), Math.max(0.01, h));
  b.x = x; b.y = y;
  fill(b, `Series/${series}`);
  return b;
}

// ---------------------------------------------------------------------------
// Step 4: bar chart templates

const CATS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const DATA = [[42, 58, 35, 71, 64, 50], [30, 44, 52, 38, 47, 61], [18, 22, 15, 27, 20, 25]];

async function buildBars(sec: any) {
  const f = await stepFrame(sec, 'bars', 'Bar chart templates',
    'Bare charts (no card): header with md-icon-button toolbar, plot, md-filter-chip legend. Bar thickness, gaps and corners ' +
    `come from barLayout() in bar-rules.ts: ${Math.round(BAR_RULES.slotGap * 100)}% category gap, max ${BAR_RULES.maxThickness}px, ` +
    `${BAR_RULES.groupGap}px inside a group, ${BAR_RULES.segmentGap}px between stacked segments.`);
  const row = await group(f, 'Templates');
  const W = 560, H = 260;
  const m = {l: 40, t: 8, w: W - 48, h: H - 8 - 24};
  const comps: any[] = [];
  const types = ['Simple', 'Grouped', 'Stacked', 'Horizontal', 'Range'];
  for (const type of types) {
    const {root, plot} = await shell(row, `Type=${type}`, `${type} bar chart`, W, H, true);
    const horizontal = type === 'Horizontal';
    const vert = (end: string) => part(sec, 'Chart/Bar', {Orientation: horizontal ? 'Horizontal' : 'Vertical', End: end, State: 'Default'});
    const groups = type === 'Grouped' || type === 'Stacked' ? 3 : 1;
    const max = type === 'Stacked' ? 160 : 100;
    const mm = horizontal ? {l: 48, t: 8, w: W - 56, h: H - 8 - 24} : m;
    const vpos = await valueAxis(sec, plot, mm, max, horizontal);
    const cats = horizontal ? CATS.slice(0, 5) : CATS;
    const {at, band} = await domainAxis(sec, plot, mm, cats, horizontal);
    const dataEnd = await vert('Data end');
    if (type === 'Simple' || type === 'Grouped' || horizontal) {
      const lay = barLayout(band, groups);
      for (let gi = 0; gi < groups; gi++) cats.forEach((_, i) => {
        const v = DATA[gi][i];
        const off = at(i) + lay.offset(gi);
        if (horizontal) placeBar(plot, dataEnd, gi + 1, mm.l, off, vpos(v) - mm.l, lay.thickness);
        else placeBar(plot, dataEnd, gi + 1, off, vpos(v), lay.thickness, vpos(0) - vpos(v));
      });
    } else if (type === 'Stacked') {
      const none = await vert('None');
      const lay = barLayout(band, 1);
      cats.forEach((_, i) => {
        let acc = 0;
        for (let gi = 0; gi < 3; gi++) {
          const v = DATA[gi][i];
          const y0 = vpos(acc), y1 = vpos(acc + v);
          // Segments below the top one leave a segmentGap (surface colour) above themselves.
          const gap = gi < 2 ? BAR_RULES.segmentGap : 0;
          placeBar(plot, gi === 2 ? dataEnd : none, gi + 1, at(i) + lay.offset(0), y1 + gap, lay.thickness, y0 - y1 - gap);
          acc += v;
        }
      });
    } else {
      const both = await vert('Both');
      const lay = barLayout(band, 1);
      cats.forEach((_, i) => {
        const lo = DATA[2][i], hi = DATA[0][i] + 20;
        placeBar(plot, both, 1, at(i) + lay.offset(0), vpos(hi), lay.thickness, vpos(lo) - vpos(hi));
      });
    }
    const names = groups === 1 ? ['Revenue'] : ['North', 'South', 'West'];
    const leg = await legendRow(sec, names);
    root.appendChild(leg);
    leg.layoutSizingHorizontal = 'FILL';
    comps.push(root);
  }
  const set = variants(comps, row, 'Chart/Bar chart',
    'Bar family template. Type=Simple → m3-bar-chart; Grouped → m3-grouped-bar-chart; Stacked → m3-stacked-bar-chart; ' +
    'Horizontal → m3-bar-chart with axes.left.scaleType "labels"; Range → m3-range-bar-chart. ' +
    'Bars are instances of Chart/Bar sized with barLayout().', 2);
  await titleAndToggles(set);
  return {frame: f, note: `${types.length} variants`};
}

/** Set-level properties shared by chart templates: Title text, Show toolbar, Show legend. */
async function titleAndToggles(set: any, legend = true, toolbar = true) {
  const tk = set.addComponentProperty('Title', 'TEXT', 'Chart title');
  const tb = toolbar ? set.addComponentProperty('Show toolbar', 'BOOLEAN', true) : null;
  const lg = legend ? set.addComponentProperty('Show legend', 'BOOLEAN', true) : null;
  for (const c of set.children) {
    const t = c.findOne((n: any) => n.name === 'Title' && n.type === 'TEXT');
    if (t) t.componentPropertyReferences = {characters: tk};
    const bar = c.findOne((n: any) => n.name === 'Toolbar');
    if (bar && tb) bar.componentPropertyReferences = {visible: tb};
    const l = c.findOne((n: any) => n.name === 'Legend');
    if (l && lg) l.componentPropertyReferences = {visible: lg};
  }
}

// ---------------------------------------------------------------------------
// Step 5: pie, donut, gauge (ellipse arcs)

const TAU = Math.PI * 2;
/** d3 angles start at 12 o'clock; Figma arcs start at 3 o'clock, both clockwise. */
const fa = (a: number) => a - Math.PI / 2;

function arcNode(cx: number, cy: number, r: number, a0: number, a1: number, innerRatio: number, color: string) {
  const e = figma.createEllipse();
  e.resize(r * 2, r * 2);
  e.x = cx - r; e.y = cy - r;
  e.arcData = {startingAngle: fa(a0), endingAngle: fa(a1), innerRadius: innerRatio};
  fill(e, color);
  return e;
}

async function buildArcs(sec: any) {
  const f = await stepFrame(sec, 'arcs', 'Pie, donut, gauge',
    'Built from ellipse arcs. Slices are separated by a 1px Chart/Mark separator stroke. ' +
    'Donut inner radius is 62% (as M3DonutChart). Gauge: 16px ring on Chart/Track; the indicator uses Chart/Gauge indicator or a status colour.');
  const row = await group(f, 'Pie and donut');
  const W = 360, H = 280;
  const slices = [40, 30, 20, 10];
  const names = ['Direct', 'Search', 'Social', 'Email'];
  const comps: any[] = [];
  for (const type of ['Pie', 'Donut']) {
    const {root, plot} = await shell(row, `Type=${type}`, `${type} chart`, W, H, true);
    const r = Math.min(W, H) / 2 - 32, cx = W / 2, cy = H / 2;
    const inner = type === 'Donut' ? 0.62 : 0;
    const total = slices.reduce((s, v) => s + v, 0);
    let a = 0;
    const label = await part(sec, 'Chart/Axis label');
    slices.forEach((v, i) => {
      const a1 = a + (v / total) * TAU;
      const e = arcNode(cx, cy, r, a, a1, inner, `Series/${i + 1}`);
      e.name = names[i];
      stroke(e, 'Mark separator', 1, 'CENTER');
      plot.appendChild(e);
      // Percentage label on an arc at r + 16 (labels under 3% are dropped in code).
      const mid = (a + a1) / 2;
      const l = label.createInstance();
      plot.appendChild(l);
      setProp(l, 'Label', `${Math.round((v / total) * 100)}%`);
      const lx = cx + Math.sin(mid) * (r + 16), ly = cy - Math.cos(mid) * (r + 16);
      l.x = Math.round(lx < cx - 4 ? lx - l.width : lx > cx + 4 ? lx : lx - l.width / 2);
      l.y = Math.round(ly - l.height / 2);
      a = a1;
    });
    if (type === 'Donut') {
      const big = r * inner > 70;
      const n = await text('1,240', big ? 'display-small' : 'headline-small', 'Title', 'Center number');
      const t = await text('Total', 'label-medium', 'Label', 'Center label');
      plot.appendChild(n); plot.appendChild(t);
      n.x = cx - n.width / 2; n.y = cy - n.height + 6;
      t.x = cx - t.width / 2; t.y = cy + 8;
    }
    const leg = await legendRow(sec, names);
    root.appendChild(leg);
    leg.layoutSizingHorizontal = 'FILL';
    comps.push(root);
  }
  const pieSet = variants(comps, row, 'Chart/Pie chart',
    'Type=Pie → m3-pie-chart; Type=Donut → m3-donut-chart (centre total, options.donut.center). Slices sorted by value, series colours in order.', 2);
  await titleAndToggles(pieSet);

  // Gauges
  const grow = await group(f, 'Gauge');
  const gcomps: any[] = [];
  for (const type of ['Semi', 'Full']) for (const status of ['Default', 'Good', 'Warn', 'Bad']) {
    const full = type === 'Full';
    const W2 = full ? 240 : 280, H2 = full ? 240 : 180;
    const {root, plot} = await shell(grow, `Type=${type}, Status=${status}`, 'Utilization', W2, H2, true, false);
    const thick = 16;
    const r = full ? Math.min(W2, H2) / 2 - 4 : Math.min(W2 / 2 - 4, H2 - 8);
    const cx = W2 / 2, cy = full ? H2 / 2 : r + 4;
    const [a0, a1] = full ? [0, TAU] : [-Math.PI / 2, Math.PI / 2];
    const t = 0.62;
    const color = status === 'Default' ? 'Gauge indicator' : `Status/${status}`;
    const inner = (r - thick) / r;
    const track = arcNode(cx, cy, r, a0, a1, inner, 'Track'); track.name = 'Track';
    const value = arcNode(cx, cy, r, a0, a0 + (a1 - a0) * t, inner, color); value.name = 'Indicator';
    plot.appendChild(track); plot.appendChild(value);
    // Round ends (corner-full). Hide the Cap layers for square-cornered brands.
    const cap = (a: number, c: string, n: string) => {
      const e = figma.createEllipse();
      e.name = n; e.resize(thick, thick);
      const rr = r - thick / 2;
      e.x = cx + Math.sin(a) * rr - thick / 2; e.y = cy - Math.cos(a) * rr - thick / 2;
      fill(e, c);
      plot.appendChild(e);
    };
    if (!full) cap(a1, 'Track', 'Cap / track end');
    cap(a0, color, 'Cap / start');
    cap(a0 + (a1 - a0) * t, color, 'Cap / indicator end');
    const big = r - thick > 70;
    const num = await text('62%', big ? 'display-small' : 'headline-small', 'Title', 'Value');
    plot.appendChild(num);
    const numY = full ? 8 : -(r - thick) * 0.25;
    num.x = cx - num.width / 2; num.y = cy + numY - num.height * 0.75;
    const cap2 = await text('of capacity', 'label-small', 'Label', 'Caption');
    plot.appendChild(cap2);
    cap2.x = cx - cap2.width / 2; cap2.y = full ? cy + numY + 14 : cy + 4;
    gcomps.push(root);
  }
  const gset = variants(gcomps, grow, 'Chart/Gauge',
    'Maps to m3-gauge-chart. Type → options.gauge.type (semi | full); Status → options.gauge.status. ' +
    'Ring 16px (arcWidth) on Chart/Track; ends rounded with Cap layers (hide them when Bar/Compact radius is 0).', 4);
  const tk = gset.addComponentProperty('Value', 'TEXT', '62%');
  for (const c of gset.children) {
    const v = c.findOne((n: any) => n.name === 'Value' && n.type === 'TEXT');
    if (v) v.componentPropertyReferences = {characters: tk};
  }
  return {frame: f, note: 'pie/donut set (2) + gauge set (8)'};
}

// ---------------------------------------------------------------------------
// Step 6: line, area, range line (component set made of part instances)

function path(plot: any, pts: [number, number][], close: string | null, name: string) {
  const v = figma.createVector();
  v.name = name;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0] - x0} ${p[1] - y0}`).join(' ') + (close ? ' Z' : '');
  v.vectorPaths = [{windingRule: close ? 'NONZERO' : 'NONE', data: d}];
  plot.appendChild(v);
  v.x = x0; v.y = y0;
  return v;
}

async function buildLines(sec: any) {
  const f = await stepFrame(sec, 'lines', 'Line, area, range line',
    'Templates for m3-line-chart, m3-area-chart and m3-range-line-chart. ' +
    'Lines are 2px with round joins; points use Chart/Point marker; area fill uses Opacity/Area; the range variant draws an independent stepped reference band (Status/Good, Opacity/Band) behind a plain value line. Show points toggles the markers. ' +
    'Show active point toggles the keyboard-focus ring and tooltip.');
  const row = await group(f, 'Templates');
  const comps: any[] = [];
  const W = 560, H = 260;
  const m = {l: 40, t: 8, w: W - 48, h: H - 8 - 24};
  const marker = await part(sec, 'Chart/Point marker', {State: 'Default'});
  const xs = (n: number) => Array.from({length: n}, (_, i) => m.l + (i + 0.5) * (m.w / n));
  for (const kind of ['Line', 'Area', 'Range line']) {
    const groups = kind === 'Line' ? 2 : 1;
    const {root, plot} = await shell(row, `Type=${kind}`, `${kind} chart`, W, H, true);
    const vpos = await valueAxis(sec, plot, m, 100);
    const axis = await part(sec, 'Chart/Axis line', {Orientation: 'Horizontal'});
    const a = axis.createInstance(); plot.appendChild(a); a.resize(m.w, 1); a.x = m.l; a.y = m.t + m.h;
    const label = await part(sec, 'Chart/Axis label');
    const X = xs(CATS.length);
    CATS.forEach((c, i) => { const l = label.createInstance(); plot.appendChild(l); setProp(l, 'Label', c); l.x = Math.round(X[i] - l.width / 2); l.y = m.t + m.h + 4; });
    for (let gi = 0; gi < groups; gi++) {
      const pts = DATA[gi].map((v, i) => [X[i], vpos(v)] as [number, number]);
      const color = `Series/${gi + 1}`;
      if (kind === 'Area') {
        const ar = path(plot, [...pts, [X[X.length - 1], vpos(0)], [X[0], vpos(0)]], 'Z', 'Area');
        fill(ar, color); bind(ar, 'opacity', 'Opacity/Area');
      }
      if (kind === 'Range line') {
        // Reference range, independent of the series: stepped upper bound over a 0 floor (curve: 'step').
        const upper = [80, 80, 45, 45, 75, 50];
        const top: [number, number][] = [];
        upper.forEach((u, i) => { top.push([X[i], vpos(u)]); if (i < upper.length - 1) top.push([X[i + 1], vpos(u)]); });
        const band = path(plot, [...top, [X[X.length - 1], vpos(0)], [X[0], vpos(0)]], 'Z', 'Standard range');
        fill(band, 'Status/Good'); bind(band, 'opacity', 'Opacity/Band');
      }
      const ln = path(plot, pts, null, 'Line');
      ln.fills = [];
      stroke(ln, color, 2, 'CENTER');
      ln.strokeJoin = 'ROUND'; ln.strokeCap = 'ROUND';
      for (const [x, y] of pts) {
        const p = marker.createInstance(); plot.appendChild(p); p.name = 'Points / marker';
        p.x = x - p.width / 2; p.y = y - p.height / 2;
        const dot = p.findOne((n: any) => n.name === 'Point');
        if (dot) fill(dot, color);
      }
    }
    if (kind === 'Line') {
      // Active point with focus ring and tooltip, as on keyboard focus.
      const i = 2, x = X[i], y = vpos(DATA[0][i]);
      const ring = await part(sec, 'Chart/Focus ring');
      const fr = ring.createInstance(); plot.appendChild(fr); fr.x = x - 8; fr.y = y - 8; fr.name = 'Active point / ring';
      const tip = await part(sec, 'Chart/Tooltip');
      const t = tip.createInstance(); plot.appendChild(t); t.x = x + 12; t.y = y - t.height - 8; t.name = 'Active point / tooltip';
    }
    const leg = await legendRow(sec, kind === 'Range line' ? ['Your value', 'Standard range'] : groups === 2 ? ['North', 'South'] : ['North']);
    if (kind === 'Range line') {
      const bandItem = leg.children[1];
      for (const n of [bandItem, ...bandItem.findAll(() => true)]) {
        if ('fills' in n && boundTo(n.fills, 'Series/2')) fill(n, 'Status/Good');
        if ('strokes' in n && boundTo(n.strokes, 'Series/2')) n.strokes = [paint('Status/Good', n)];
      }
    }
    root.appendChild(leg);
    leg.layoutSizingHorizontal = 'FILL';
    comps.push(root);
  }
  const set = variants(comps, row, 'Chart/Line chart',
    'Type=Line → m3-line-chart; Area → m3-area-chart; Range line → m3-range-line-chart. ' +
    'Range line: stepped reference range (0 to an upper bound) with the series as a line, like a lab-results history. Lines, points and bands are bound to Chart variables; points are Chart/Point marker instances.', 3);
  await titleAndToggles(set);
  const ap = set.addComponentProperty('Show active point', 'BOOLEAN', true);
  for (const c of set.children)
    for (const n of c.findAll((n: any) => n.name.startsWith('Active point /'))) n.componentPropertyReferences = {visible: ap};
  const sp = set.addComponentProperty('Show points', 'BOOLEAN', true);
  for (const c of set.children)
    for (const n of c.findAll((n: any) => n.name === 'Points / marker')) n.componentPropertyReferences = {visible: sp};
  return {frame: f, note: `${comps.length} variants`};
}

// ---------------------------------------------------------------------------
// Step 7: docs

const ELEMENTS: [string, string][] = [
  ['Chart/Bar chart · Simple / Horizontal', '<m3-bar-chart>'],
  ['Chart/Bar chart · Grouped', '<m3-grouped-bar-chart>'],
  ['Chart/Bar chart · Stacked', '<m3-stacked-bar-chart>'],
  ['Chart/Bar chart · Range', '<m3-range-bar-chart>'],
  ['Chart/Compact range bar', '<m3-compact-range-bar>'],
  ['Chart/Line chart · Line', '<m3-line-chart>'],
  ['Chart/Line chart · Area', '<m3-area-chart>'],
  ['Chart/Line chart · Range line', '<m3-range-line-chart>'],
  ['Chart/Pie chart · Pie', '<m3-pie-chart>'],
  ['Chart/Pie chart · Donut', '<m3-donut-chart>'],
  ['Chart/Gauge', '<m3-gauge-chart>'],
  ['Chart/Legend item', 'md-filter-chip in md-chip-set (legend)'],
  ['Header toolbar', 'md-icon-button + md-menu (table view, CSV export)'],
];

async function buildDocs(sec: any) {
  const f = await stepFrame(sec, 'docs', 'Data visualization: docs',
    'Text from the Storybook docs (src/stories/BarRules.mdx) and the map from Figma components to the web components. ' +
    'Variables in the Chart collection carry the matching CSS custom property as their web code syntax.');
  const col = al('VERTICAL', {name: 'Bar rules', itemSpacing: 8});
  noFill(col);
  f.appendChild(col);
  const lines = BAR_RULES_DOC.split('\n');
  let table: string[][] = [];
  const flushTable = async () => {
    if (!table.length) return;
    const tb = al('VERTICAL', {name: 'Quick reference', itemSpacing: 0});
    noFill(tb);
    for (const [ri, cells] of table.entries()) {
      const r = al('HORIZONTAL', {name: `Row ${ri}`, itemSpacing: 0});
      noFill(r);
      for (const cell of cells) {
        const cf = al('HORIZONTAL', {name: 'Cell', paddingTop: 8, paddingBottom: 8, paddingLeft: 12, paddingRight: 12});
        noFill(cf);
        cf.strokes = [paint('Grid')]; cf.strokeBottomWeight = 1; cf.strokeTopWeight = 0; cf.strokeLeftWeight = 0; cf.strokeRightWeight = 0;
        const t = await text(cell || ' ', ri === 0 ? 'title-small' : 'body-medium', 'Title');
        cf.appendChild(t);
        r.appendChild(cf);
        cf.layoutSizingHorizontal = 'FIXED';
        cf.resize(200, cf.height);
      }
      tb.appendChild(r);
    }
    col.appendChild(tb);
    table = [];
  };
  for (const raw of lines) {
    const l = raw.trimEnd();
    if (/^\|/.test(l)) {
      if (/^\|[-| ]+\|$/.test(l)) continue;
      table.push(l.split('|').slice(1, -1).map((s) => s.trim().replace(/\*\*/g, '').replace(/`/g, '')));
      continue;
    }
    await flushTable();
    if (!l.trim()) continue;
    const clean = l.replace(/\*\*/g, '').replace(/`/g, '');
    const role = /^# /.test(l) ? 'headline-small' : /^## /.test(l) ? 'title-medium' : 'body-medium';
    const t = await text(clean.replace(/^#+ /, ''), role, role === 'body-medium' ? 'Label' : 'Title');
    col.appendChild(t);
    if (role === 'body-medium') { t.layoutSizingHorizontal = 'FIXED'; t.resize(900, t.height); t.textAutoResize = 'HEIGHT'; }
  }
  await flushTable();

  const map = al('VERTICAL', {name: 'Element map', itemSpacing: 4});
  noFill(map);
  f.appendChild(map);
  map.appendChild(await text('Figma → code', 'title-medium', 'Title'));
  for (const [fig, code] of ELEMENTS) map.appendChild(await text(`${fig}  →  ${code}`, 'body-medium', 'Label'));
  return {frame: f, note: 'bar rules + element map'};
}

// ---------------------------------------------------------------------------
// Runner

async function run(step: string, sec: any): Promise<string> {
  switch (step) {
    case 'variables': return ensureVariables();
    case 'parts': { const r = await buildParts(sec); return `Parts built (${r.note}).`; }
    case 'compact': { const r = await buildCompact(sec); return `Compact range bar built (${r.note}).`; }
    case 'bars': { const r = await buildBars(sec); return `Bar templates built (${r.note}).`; }
    case 'arcs': { const r = await buildArcs(sec); return `Pie/donut/gauge built (${r.note}).`; }
    case 'lines': { const r = await buildLines(sec); return `Line templates built (${r.note}).`; }
    case 'docs': { const r = await buildDocs(sec); return `Docs built (${r.note}).`; }
  }
  throw new Error(`Unknown step ${step}`);
}

const ORDER = ['variables', 'parts', 'compact', 'bars', 'arcs', 'lines', 'docs'];

figma.showUI(__html__, {width: 340, height: 520});
figma.ui.onmessage = async (msg: {step: string}) => {
  const out: string[] = [];
  try {
    const sec = await section();
    await loadText();
    const steps = msg.step === 'all' ? ORDER : [msg.step];
    for (const s of steps) {
      figma.ui.postMessage({text: [...out, `Running ${s}…`].join('\n')});
      // Every run syncs the variables first, so a single step never builds on stale values.
      if (s !== 'variables' && !Object.keys(VARS).length) out.push(await ensureVariables());
      out.push(await run(s, sec));
      restack(sec);
      fitSection(sec);
    }
    const last = sec.children.find((n: any) => n.getPluginData(TAG) === steps[steps.length - 1]);
    figma.viewport.scrollAndZoomIntoView([last ?? sec]);
    figma.ui.postMessage({text: out.join('\n') + '\nDone.', done: true});
  } catch (e: any) {
    figma.ui.postMessage({text: [...out, `Error: ${e && e.message ? e.message : e}`].join('\n'), done: true});
  }
};
