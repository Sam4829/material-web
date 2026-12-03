// Builds the Storybook brand themes from the Polaris Figma token exports.
//
// For each brand it reads:
//   BrandColors/Brand/<brand>.tokens.json        -> Schemes/* as --md-sys-color-*
//   StylePreset/[Brand/]<brand> (Web).tokens.json -> Component/Corner Radius/* as shape tokens
// and regenerates series 2–7 by harmonizing the extended sources to the brand's
// primary (same method as generate-palette.mjs), then validates the series
// against the brand's background (the chart canvas): contrast ≥ 3:1 and min ΔE ≥ 8 under normal,
// deuteranopia and protanopia. Failing brands are reported, not hidden.
//
// Usage: npm run brands [-- --tokens <dir>]   (default: ../../tokens)
// Output: src/stories/brands/brand-themes.ts (generated; Storybook only).
import {argbFromHex, hexFromArgb, Hct, Blend} from '@material/material-color-utilities';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join, resolve} from 'node:path';
import {closestPairs, contrast} from './color-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const tokArg = process.argv.indexOf('--tokens');
const TOKENS = resolve(tokArg > 0 ? process.argv[tokArg + 1] : join(here, '../../../tokens'));

const BRANDS = [
  'Amerigroup', 'AR Summit Community Care', 'Clear Health Alliance', 'Final Anthem', 'Healthy Blue',
  'Healthy Blue NC', 'Simply Healthcare', 'Sydney', 'UniCare', 'Wellpoint',
];

// Keep in sync with SOURCES / SERIES in generate-palette.mjs.
const SOURCES = {
  teal: ['#00897b', 45],
  amber: ['#e09b00', 60],
  blue: ['#1e88e5', 30],
  pink: ['#e91e63', 55],
  green: ['#43a047', 30],
  sky: ['#29b6f6', 60],
};
const SERIES = ['primary', 'teal', 'amber', 'blue', 'pink', 'green', 'sky', 'tertiary'];
const MIN_CONTRAST = 3;
const MIN_DELTA_E = 8;

const kebab = (s) => s.trim().toLowerCase().replace(/\s+/g, '-');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const roleAt = (argb, tone) => {
  const h = Hct.fromInt(argb);
  return hexFromArgb(Hct.from(h.hue, Math.max(h.chroma, 40), tone).toInt());
};

function presetPath(brand) {
  const a = join(TOKENS, 'StylePreset/Brand', `${brand} (Web).tokens.json`);
  return existsSync(a) ? a : join(TOKENS, 'StylePreset', `${brand} (Web).tokens.json`);
}

/** Brand component radii -> M3 shape scale + material-web component shapes. */
function shapeVars(radius) {
  const px = (name) => {
    const v = radius[name]?.$value;
    if (typeof v !== 'number') throw new Error(`Missing Corner Radius/${name}`);
    return `${v}px`;
  };
  const xl = radius['Expanded Search'].$value;
  return {
    // M3 scale used by the charts. Text field is Corner/Extra-small in the baseline,
    // Chip is Corner/Small, Expanded Search is Corner/Extra-large, Button is Corner/Full.
    // Medium/large have no brand source; they're capped by the brand's extra-large.
    '--md-sys-shape-corner-extra-small': px('Text field'),
    '--md-sys-shape-corner-small': px('Chip'),
    '--md-sys-shape-corner-medium': `${Math.min(12, xl)}px`,
    '--md-sys-shape-corner-large': `${Math.min(16, xl)}px`,
    '--md-sys-shape-corner-extra-large': px('Expanded Search'),
    '--md-sys-shape-corner-full': px('Button'),
    // material-web components used by the charts (legend, toolbar, table dialog).
    '--md-filter-chip-container-shape': px('Chip'),
    '--md-icon-button-state-layer-shape': px('Icon button'),
    '--md-text-button-container-shape': px('Button'),
  };
}

const themes = [];
let anyFailed = false;
for (const brand of BRANDS) {
  const schemes = read(join(TOKENS, 'BrandColors/Brand', `${brand}.tokens.json`)).Schemes;
  const colors = {};
  for (const [name, t] of Object.entries(schemes)) colors[kebab(name)] = t.$value.hex.toLowerCase();
  const radius = read(presetPath(brand)).Component['Corner Radius'];

  const primary = argbFromHex(colors.primary);
  const vars = {};
  for (const [k, hex] of Object.entries(colors)) vars[`--md-sys-color-${k}`] = hex;
  // Charts sit on the brand background (Polaris `Surface` is a tinted brand surface).
  const canvas = colors.background;

  // Series slots. Series 1 (brand primary) never changes. Extended colours start at
  // the generator's tone; tertiary starts as the brand role and is only replaced
  // (via --m3-chart-series-8, leaving --md-sys-color-tertiary alone) if it fails.
  const slots = SERIES.map((name) => {
    if (name === 'primary') return {name, hex: colors.primary, fixed: true};
    if (name === 'tertiary') return {name, hex: colors.tertiary, hue: argbFromHex(colors.tertiary), keepChroma: true, changed: false};
    const [src, tone] = SOURCES[name];
    const hue = Blend.harmonize(argbFromHex(src), primary);
    return {name, hue, hex: roleAt(hue, tone)};
  });
  const at = (s, t) => {
    if (!s.keepChroma) return roleAt(s.hue, t);
    const h = Hct.fromInt(s.hue);
    return hexFromArgb(Hct.from(h.hue, h.chroma, t).toInt());
  };
  const score = () => Math.min(...closestPairs(slots).map((p) => p.deltaE));
  const failing = () => {
    const bad = new Set(slots.filter((s) => contrast(s.hex, canvas) < MIN_CONTRAST).map((s) => s.name));
    for (const p of closestPairs(slots)) if (p.deltaE < MIN_DELTA_E) { bad.add(p.a); bad.add(p.b); }
    return slots.filter((s) => !s.fixed && bad.has(s.name));
  };
  // Bounded greedy repair: for each failing slot, pick the tone (25–60, ≥ 3:1 on
  // the canvas) that maximizes the palette's minimum ΔE across vision modes.
  for (let pass = 0; pass < 3; pass++) {
    const bad = failing();
    if (!bad.length) break;
    for (const s of bad) {
      let best = {hex: s.hex, score: contrast(s.hex, canvas) >= MIN_CONTRAST ? score() : -1};
      for (let t = 25; t <= 60; t += 5) {
        const hex = at(s, t);
        if (contrast(hex, canvas) < MIN_CONTRAST) continue;
        const prev = s.hex;
        s.hex = hex;
        const sc = score();
        s.hex = prev;
        if (sc > best.score) best = {hex, score: sc};
      }
      if (best.hex !== s.hex) { s.hex = best.hex; if (s.name === 'tertiary') s.changed = true; }
    }
  }
  for (const s of slots) {
    if (s.name === 'tertiary' && s.changed) vars['--m3-chart-series-8'] = s.hex;
    else if (!s.fixed && s.name !== 'tertiary') vars[`--m3-ext-${s.name}`] = s.hex;
  }
  vars['--m3-chart-surface'] = canvas;
  vars['--m3-chart-mark-separator'] = canvas;
  Object.assign(vars, shapeVars(radius));

  const series = slots.map(({name, hex}) => ({name, hex}));
  const lowContrast = series.filter((s) => contrast(s.hex, canvas) < MIN_CONTRAST).map((s) => s.name);
  const pairs = closestPairs(series).map((p) => ({...p, deltaE: Math.round(p.deltaE * 10) / 10}));
  const ok = lowContrast.length === 0 && pairs.every((p) => p.deltaE >= MIN_DELTA_E);
  if (!ok) anyFailed = true;

  console.log(`${ok ? 'PASS' : 'FAIL'}  ${brand}  primary ${colors.primary}  canvas ${canvas}  radius ${vars['--md-sys-shape-corner-extra-small']}` +
    (vars['--m3-chart-series-8'] ? `  series-8 ${vars['--m3-chart-series-8']}` : ''));
  if (lowContrast.length) console.log(`      below ${MIN_CONTRAST}:1 on canvas: ${lowContrast.join(', ')}`);
  for (const p of pairs) if (p.deltaE < MIN_DELTA_E) console.log(`      ${p.mode}: ΔE ${p.deltaE} (${p.a} / ${p.b})`);

  const id = brand.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  themes.push({id, name: brand, vars, check: {ok, lowContrast, pairs}});
}

const out = join(here, '../src/stories/brands/brand-themes.ts');
mkdirSync(dirname(out), {recursive: true});
writeFileSync(out, [
  '// GENERATED by scripts/brand-themes.mjs from the Polaris token exports. Do not edit by hand.',
  '// Storybook only: not part of the published package.',
  '',
  'export interface BrandTheme {',
  '  id: string;',
  '  name: string;',
  '  /** CSS custom properties to set on :root. */',
  '  vars: Record<string, string>;',
  '  /** Series palette validation against the brand background (chart canvas). */',
  '  check: {ok: boolean; lowContrast: string[]; pairs: {mode: string; deltaE: number; a: string; b: string}[]};',
  '}',
  '',
  `export const BRAND_THEMES: BrandTheme[] = ${JSON.stringify(themes, null, 2)};`,
  '',
].join('\n'));
console.log(`Wrote ${out}${anyFailed ? ' (some brands fail the series check, see above)' : ''}`);
