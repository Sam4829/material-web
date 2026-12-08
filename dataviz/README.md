# m3-charts

Material 3 data visualization components, built with Lit and `@material/web`. The chart types follow
[Carbon Charts](https://charts.carbondesignsystem.com/). This is a separate package inside the
material-web repo, and is excluded from the root build and publish. Contributors (and LLMs) should read
`CLAUDE.md` for decisions, architecture, conventions and gotchas.

- **Charts:** bar (simple, grouped, stacked, range; vertical or horizontal), lollipop, dumbbell, bullet,
  compact range bar, lab result bar, meter, combo (bars plus lines), line, range line, area, stacked area (and 100% stacked bar
  and area), histogram, scatter, bubble, radar, pie, donut and gauge.
- **Theme:** M3 baseline light only, with no dark mode. Every colour is a token reference that falls back
  through `--m3-chart-*` → `--md-sys-color-*` / `--m3-ext-*` → the baseline value.
- **Chart template:** every chart sits in a panel with a fixed plot frame, header and dot + label legend
  (bottom-left, bottom-centre or left). Options turn parts on and off; layout and colours stay the same.
  `container: false` renders a bare chart. Solid colours only; hover darkens the hovered mark.
- **Chart controls:** dot + label legend buttons, an `md-icon-button` "Show as table" toolbar, `md-dialog` data table.
- **Data:** carbon format, `{group, key | date, value}`.

## Scripts

| Command | What it does |
|---|---|
| `npm run storybook` | Storybook dev server on :6006 (component docs and demos) |
| `npm run build-storybook` | Static Storybook in `storybook-static/` |
| `npm run palette` | Regenerate and validate the extended palette (`src/tokens/extended-colors.ts`) |
| `npm run palette -- --seed '#hex'` | Validate the series palette against a themed scheme (no write) |
| `npm run brands` | Rebuild the Storybook **Brand** toolbar themes from the Polaris token exports (`../../tokens`; `-- --tokens <dir>` to override) |
| `npm run typecheck` / `npm run build` | Type-check / compile the library to `dist/` |
| `npm run verify` | Browser checks against `storybook-static/` (smoke, interaction, bar rules). Set `CHROMIUM_PATH` to use an existing Chromium |
| `npm run figma-plugin` | Build the Figma kit builder plugin (`figma-plugin/`, see its README) |

## Layout

```
src/
  tokens/      tokens.ts (chart token layer), extended-colors.ts (generated)
  internal/    base-chart.ts (shell, legend, tooltip, keyboard, toolbar), cartesian-chart.ts (scales, axes)
  charts/      bar, lollipop, dumbbell, bullet, meter, combo, line/area, histogram, scatter/bubble, radar, pie/donut, gauge
  stories/     Storybook stories and docs
scripts/       generate-palette.mjs, color-check.mjs (contrast and colour-blindness checks), verify.mjs (browser checks)
```

## Bar rules

Bar thickness, gaps and corners are defined once in `src/tokens/bar-rules.ts` and explained on the
Storybook page **Foundations → Bar rules**. In short:
- A bar takes at most two-thirds of its slot, up to **16px** (single or grouped; grouped bars sit 2px apart), and never under 4px.
- Round only the data end, at **4px**. Stacked bars round only the outer segment, range bars round both ends,
  and bars under 8px become pills.
- The radius is themeable: `--m3-chart-bar-shape`, else `--md-sys-shape-corner-extra-small` (4px baseline).
  Compact bars and gauge ends follow `--md-sys-shape-corner-full`.
- Lollipop and dumbbell marks use a **2px** stem and a **12px** dot. Bullet bands are 16px with an 8px measure bar,
  and meters are 8px pills.

## Palette

The series order is primary, teal, amber, blue, pink, green, sky, tertiary. Series 2–7 are extended
colours harmonized to the primary. Each passes 3:1 contrast against `surface`, and the closest pair is at
least ΔE 8 apart under deuteranopia and protanopia simulation. If you theme with a new seed, re-run
`npm run palette -- --seed`, because a seed near an extended hue (for example teal) collides with that series.
