# m3-charts kit builder (Figma plugin)

A Figma development plugin that builds the data-viz kit inside the Polaris M3 library file
(page **Data Visualisation**, section **Data_Viz_v2**). It does the same work as the Figma MCP
connector, but runs locally in Figma desktop, so the MCP tool-call limit doesn't apply.

The kit is generated from the code: `BAR_RULES` / `barLayout()` and the extended palette are
imported from `src/tokens/`, and the docs text comes from `src/stories/BarRules.mdx`. Rebuild
the plugin after changing any of them.

## Build and run

```
cd dataviz
npm run figma-plugin          # writes figma-plugin/dist/code.js
```

In **Figma desktop**: open the library file, then menu → Plugins → Development →
**Import plugin from manifest…** → pick `dataviz/figma-plugin/manifest.json`. Run it from
Plugins → Development → m3-charts kit builder. You only import it once; rebuild and re-run
after code changes.

## Steps

| Button | Builds |
|---|---|
| 1 · Chart variables | `Chart` collection (single mode, Baseline): series 1–8, roles aliasing `BrandColors/Schemes/*`, bar-rule numbers, radii aliasing `Primitives/Corner/*`, opacities. Adds only missing variables. |
| 2 · Parts | `Chart/Bar` (Orientation × End × State, 24), `Chart/Axis label`, `Chart/Axis line`, `Chart/Gridline`, `Chart/Threshold`, `Chart/Point marker`, `Chart/Focus ring`, `Chart/Tooltip` + row, `Chart/Legend swatch`, `Chart/Legend item` (the library **Filter chip** with the swatch in its icon slot). |
| 3 · Compact range bar | `Chart/Compact range bar`: Status variants, Show marker / Show values / Values properties, plus a table-column example. |
| 4 · Bar chart templates | `Chart/Bar chart`: Simple, Grouped, Stacked, Horizontal, Range. Header with the library **Icon button**s, plot sized with `barLayout()`, legend. Title / Show toolbar / Show legend properties. |
| 5 · Pie, donut, gauge | `Chart/Pie chart` (Pie, Donut) and `Chart/Gauge` (Semi/Full × status), from ellipse arcs. |
| 6 · Line, area, range line | `Chart/Line chart`: Line, Area, Range line, built from part instances. Title / Show toolbar / Show legend / Show active point properties. |
| 7 · Docs | Bar rules text and quick-reference table from `BarRules.mdx`, and the Figma → `m3-*` element map. |

**Build all** runs them in order. Each step tags its frame with plugin data and replaces only
that frame when you run it again. Later steps use instances of earlier parts, so after
rebuilding a step, rebuild the steps after it (or use Build all).

Every fill, stroke, radius and opacity is bound to a `Chart` variable. Text uses the file's own
M3 text styles where a name matches the role (for example `label small`), otherwise Roboto.

## Limits

- The account's plan allows one mode per new collection, so `Chart` has only Baseline. Brand
  series colours and 0px brand radii aren't in Figma yet (see `src/stories/brands/brand-themes.ts`).
- Gauge round ends are separate `Cap` layers (ellipse arcs can't round their ends). Hide them for
  square-cornered brands.
- Code Connect isn't set up by the plugin. Each component's description names its `m3-*` element.
