/**
 * Chart token layer.
 *
 * Components never use raw colours. Every visual value is read through a
 * `--m3-chart-*` custom property whose fallback is an M3 system token
 * (`--md-sys-*`), whose own fallback is the baseline light value. That gives
 * three theming levels:
 *   1. Set `--md-sys-color-*` (e.g. from a generated M3 theme): charts follow.
 *   2. Set `--m3-ext-<name>` to re-theme an extended colour.
 *   3. Set `--m3-chart-*` to override a single chart token.
 */
import {css, unsafeCSS} from 'lit';
import {EXTENDED_COLORS, SERIES_ORDER} from './extended-colors.js';

const sys = (name: string, fallback: string) => `var(--md-sys-color-${name}, ${fallback})`;
const ext = (name: keyof typeof EXTENDED_COLORS) =>
  `var(--m3-ext-${name}, ${EXTENDED_COLORS[name].color})`;

/** Baseline-light system colours used by charts. */
const SYS = {
  primary: sys('primary', '#6750a4'),
  tertiary: sys('tertiary', '#7d5260'),
  error: sys('error', '#b3261e'),
  surface: sys('surface', '#fef7ff'),
  onSurface: sys('on-surface', '#1d1b20'),
  onSurfaceVariant: sys('on-surface-variant', '#49454f'),
  outline: sys('outline', '#79747e'),
  outlineVariant: sys('outline-variant', '#cac4d0'),
  inverseSurface: sys('inverse-surface', '#322f35'),
  inverseOnSurface: sys('inverse-on-surface', '#f5eff7'),
  surfaceContainerLow: sys('surface-container-low', '#f7f2fa'),
  surfaceContainer: sys('surface-container', '#f3edf7'),
  surfaceContainerHighest: sys('surface-container-highest', '#e6e0e9'),
  primaryFixed: sys('primary-fixed', '#eaddff'),
};

/** Token name -> default value (an M3 system or extended token). */
export const CHART_TOKENS = {
  'surface': SYS.surface,
  /** Chart panel fill (the Figma template's background). */
  'container': SYS.surfaceContainerLow,
  'axis': SYS.outline,
  'grid': SYS.outlineVariant,
  'label': SYS.onSurfaceVariant,
  'title': SYS.onSurface,
  'tooltip-container': SYS.inverseSurface,
  'tooltip-text': SYS.inverseOnSurface,
  'skeleton': SYS.surfaceContainerHighest,
  'skeleton-highlight': SYS.surfaceContainer,
  'threshold': SYS.error,
  'track': SYS.primaryFixed,
  'gauge-indicator': SYS.primary,
  'focus': sys('secondary', '#625b71'),
  'mark-separator': SYS.surface,
  'range-marker': SYS.onSurface,
  'status-good': ext('green'),
  'status-warn': ext('amber'),
  'status-bad': SYS.error,

  // Lab result bar zones. Each tone has a bar colour (≥ 3:1 on surface), a chip container and
  // the chip text. Red uses the M3 error roles; the others have no M3 role.
  'zone-good': '#2e7d4f',
  'zone-good-dark': '#005232', // last green when a test has two green zones
  'zone-good-container': '#cdeed6',
  'zone-on-good-container': '#0c4b26',
  'zone-caution': '#b58900',
  'zone-caution-container': '#fff0b3',
  'zone-on-caution-container': '#5c4500',
  'zone-caution-text': '#8a6800',
  'zone-low': '#c4590a',
  'zone-low-container': '#ffe0c2',
  'zone-on-low-container': '#7a3a00',
  'zone-crit': SYS.error,
  'zone-crit-container': sys('error-container', '#f9dedc'),
  'zone-on-crit-container': sys('on-error-container', '#8c1d18'),
  'dim-opacity': '0.3',

  /** Gridlines and the top/right plot edges. */
  'grid-opacity': '0.5',
  /** Hovered mark: brightness filter (0.85 = 15% darker). Other marks stay at full colour. */
  'hover-brightness': '0.85',
  /** Flat area fill (single area; never a gradient). Stacked areas are fully solid. */

  'area-opacity': '0.3',
  /** Background-coloured gap between stacked area bands. */
  'area-separator': '0.5px',
  'band-opacity': '0.2',
  'bubble-opacity': '0.6',
  'bar-shape': 'var(--md-sys-shape-corner-extra-small, 4px)',
} as const;

export type ChartToken = keyof typeof CHART_TOKENS;

/** `var(--m3-chart-<name>, <default>)` for use in styles. */
export function token(name: ChartToken): string {
  return `var(--m3-chart-${name}, ${CHART_TOKENS[name]})`;
}

/** Default value of each categorical series token, in order. */
export const SERIES_DEFAULTS: string[] = SERIES_ORDER.map((n) =>
  n === 'primary' ? SYS.primary : n === 'tertiary' ? SYS.tertiary : ext(n),
);

/** CSS colour for the nth group (0-based). Always a token reference. */
export function seriesColor(index: number): string {
  const i = index % SERIES_DEFAULTS.length;
  return `var(--m3-chart-series-${i + 1}, ${SERIES_DEFAULTS[i]})`;
}

const TYPESCALE = {
  'label-small': ['500', '11px', '16px', '0.5px'],
  'label-small-emphasized': ['600', '11px', '16px', '0.5px'],
  'label-medium': ['500', '12px', '16px'],
  'body-small': ['400', '12px', '16px'],
  'body-medium': ['400', '14px', '20px'],
  'title-small': ['500', '14px', '20px'],
  'title-medium': ['500', '16px', '24px', '0.15px'],
  'title-medium-emphasized': ['600', '16px', '24px', '0.15px'],
  'headline-small': ['400', '24px', '32px'],
  'display-small': ['400', '36px', '44px'],
} as const satisfies Record<string, readonly string[]>;

/** CSS declarations for an M3 typescale role, reading md.sys.typescale tokens. */
export function typescale(role: keyof typeof TYPESCALE) {
  const [w, s, lh, ls = '0'] = TYPESCALE[role] as readonly string[];
  const v = `--md-sys-typescale-${role}`;
  return unsafeCSS(`
    font-family: var(${v}-font, var(--md-ref-typeface-plain, Roboto, system-ui, sans-serif));
    font-weight: var(${v}-weight, ${w});
    font-size: var(${v}-size, ${s});
    line-height: var(${v}-line-height, ${lh});
    letter-spacing: var(${v}-tracking, ${ls});`);
}

/** Lit `css` helper for a token. */
export const tk = (name: ChartToken) => unsafeCSS(token(name));

/** M3 motion tokens (emphasized decelerate for entry, standard for updates). */
export const motion = css`
  --_enter-easing: var(--md-sys-motion-easing-emphasized-decelerate, cubic-bezier(0.05, 0.7, 0.1, 1));
  --_enter-duration: var(--md-sys-motion-duration-long2, 500ms);
  --_update-easing: var(--md-sys-motion-easing-standard, cubic-bezier(0.2, 0, 0, 1));
  --_update-duration: var(--md-sys-motion-duration-short4, 200ms);
`;
