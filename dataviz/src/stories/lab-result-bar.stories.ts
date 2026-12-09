import {html, nothing, render} from 'lit';
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import '@material/web/labs/card/outlined-card.js';
import '../index.js';
import type {M3LabResultBar, Zone} from '../index.js';

interface Args {
  label: string;
  unit: string;
  value: number;
  min?: number;
  max?: number;
  low?: number;
  high?: number;
  thresholds?: number[];
  zones?: Zone[];
}

const z = (s: string): Zone[] =>
  s.split(',').map((p) => { const [label, tone] = p.split(':'); return {label, tone: tone as Zone['tone']}; });

const num = (x?: number) => (typeof x === 'number' && !Number.isNaN(x) ? x : nothing);

/** One result in a card. */
const card = (a: Args) => html`<md-outlined-card style="padding:18px 20px 16px;min-width:0">
  <m3-lab-result-bar label=${a.label} unit=${a.unit} value=${a.value} min=${num(a.min)} max=${num(a.max)}
    low=${num(a.low)} high=${num(a.high)} .thresholds=${a.thresholds} .zones=${a.zones}></m3-lab-result-bar>
</md-outlined-card>`;

const stepStyle = 'display:grid;grid-template-columns:120px minmax(0,1fr);gap:12px;padding:8px 0;border-top:1px solid var(--md-sys-color-outline-variant,#cac4d0)';
const mono = 'font:400 13px/20px "Roboto Mono",ui-monospace,Menlo,monospace;overflow-wrap:anywhere';
const nat = (x: number) => String(+x.toFixed(6));
const pct = (x: number) => `${x.toFixed(1)}%`;

/** The math, with the real numbers, read from the element's own model. */
function mathFor(el: M3LabResultBar | null) {
  const m = el?.model;
  if (!m) return html`<p>No range: the card shows the value only.</p>`;
  const rows: Array<[string, string]> = [];
  if (m.rule === 1) {
    const ends = m.autoMin || m.autoMax
      ? `default: W = ${nat(m.w)}${m.autoMin ? `, min = max(0, ${nat(m.edges[1])} − W)` : ''}${m.autoMax ? `, max = ${nat(m.edges[m.edges.length - 2])} + W` : ''}`
      : 'sent by the lab';
    rows.push(['Bar ends', `min = ${nat(m.min)}, max = ${nat(m.max)} · ${ends}`]);
    rows.push(['Span', `${nat(m.max)} − ${nat(m.min)} = ${nat(m.span)}`]);
    rows.push(['Dividers', m.edges.slice(1, -1).map((e, k) => `(${nat(e)} − ${nat(m.min)}) ÷ ${nat(m.span)} = ${pct(m.cuts[k + 1])}`).join('\n')]);
    rows.push(['Marker', `(${nat(el!.value!)} − ${nat(m.min)}) ÷ ${nat(m.span)} = ${pct(m.raw)}${m.pinned ? ` → pinned at the ${m.pinned}` : ''}`]);
    rows.push(['Status', m.status === 'within' ? 'within the limits (limits count as within)'
      : `${m.status}, distance |${nat(el!.value!)} − ${nat(m.limit!)}| = ${m.distance!.toFixed(m.decimals)}`]);
  } else {
    rows.push(['Divisions', `n = ${m.n} → each 100 ÷ ${m.n} = ${pct(m.width)}`]);
    rows.push(['Edges', `${m.edges.map(nat).join(' | ')}  (min | thresholds | max)`]);
    rows.push(['Which division', `${nat(el!.value!)} is in ${nat(m.a)}–${nat(m.b)} (${m.zones[m.index].label}) → i = ${m.index}`]);
    rows.push(['Inside it', `f = (${nat(el!.value!)} − ${nat(m.a)}) ÷ (${nat(m.b)} − ${nat(m.a)}) = ${m.f.toFixed(2)}`]);
    rows.push(['Marker', `(${m.index} + ${m.f.toFixed(2)}) × ${pct(m.width)} = ${pct(m.marker)}${m.pinned ? ` (pinned at the ${m.pinned})` : ''}`]);
    rows.push(['Status', `${m.zones[m.index].label} · ${m.zones[m.index].tone}`]);
  }
  return rows.map(([k, v]) => html`<div style=${stepStyle}><span>${k}</span><span style="${mono};white-space:pre-line">${v}</span></div>`);
}

/** Card plus the live math underneath: the playground. */
const playground = (a: Args) => {
  const id = `lab-${Math.random().toString(36).slice(2)}`;
  // The model is read after the element has its properties, i.e. on the next frame.
  requestAnimationFrame(() => {
    const host = document.getElementById(id);
    if (!host) return;
    render(mathFor(host.querySelector('m3-lab-result-bar')), host.querySelector<HTMLElement>('.math')!);
  });
  return html`<div id=${id} style="display:grid;gap:16px;max-width:560px;font:400 14px/20px Roboto,sans-serif;color:var(--md-sys-color-on-surface,#1d1b20)">
    ${card(a)}
    <div class="math"></div>
  </div>`;
};

const gallery = (items: Array<[Args, string]>) => html`<div
  style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;font:400 13px/18px Roboto,sans-serif;color:var(--md-sys-color-on-surface-variant,#49454f)">
  ${items.map(([a, note]) => html`<div style="display:grid;gap:8px;align-content:start;min-width:0">${card(a)}<span>${note}</span></div>`)}
</div>`;

const meta: Meta<Args> = {
  title: 'Charts/Lab result bar',
  component: 'm3-lab-result-bar',
  render: playground,
  argTypes: {
    value: {control: 'number'},
    min: {control: 'number', description: 'Bar start. Rule 1: optional. Rule 2: required.'},
    max: {control: 'number', description: 'Bar end. Rule 1: optional. Rule 2: required.'},
    low: {control: 'number', description: 'Standard range low limit (rule 1).'},
    high: {control: 'number', description: 'Standard range high limit (rule 1).'},
    thresholds: {control: 'object', description: 'Ascending thresholds (rule 2), one fewer than zones.'},
    zones: {control: 'object', description: '`{label, tone}` low to high. Tone: `good | caution | low | crit`.'},
  },
  parameters: {
    docs: {
      description: {
        component: `One lab result with a segmented zone bar. \`<m3-lab-result-bar>\`

**When to use:** a numeric lab result in a list or detail page. It replaces the gauge: the zones read at a
glance and the value sits on a true ruler. No card around it; the stories wrap it in \`md-outlined-card\`.

**Two rules, picked from the data.**

| Lab sends | Rule | Divisions | Widths |
|---|---|---|---|
| A standard range only (\`low\` and/or \`high\`) | 1 | 3 (2 if one limit) | true to scale |
| \`thresholds\` + \`zones\` | 2 | 2–5 | equal |
| Nothing numeric to compare | none | no bar, "No reference range" | |

**Rule 1, true to scale.** \`position % = (x − min) ÷ (max − min) × 100\`, for both dividers (x = low, high)
and the marker (x = value). With no \`min\`/\`max\`: W = high − low (one limit: W = limit), min = max(0, low − W),
max = high + W, so green is the middle third. Status: below if value < low, above if value > high, otherwise within
(limits count as within). Sub line: distance = |value − nearest limit|.

**Rule 2, equal width.** Each division is \`100 ÷ n %\`. The value sits in division *i* (from 0) with edges *a*, *b*;
\`f = (value − a) ÷ (b − a)\` and \`position % = (i + f) × 100 ÷ n\`. The first division starts at \`min\`, the last ends
at \`max\`. A value on a boundary goes to the side nearer green. Status = that division's label and tone. Green must
match the standard range; if they disagree, the range wins. With two green zones, the last green is darker
(\`--m3-chart-zone-good-dark\`).

**Both rules:** a value outside min–max pins the marker to that end with an arrow.

**Tokens:** \`--m3-chart-zone-{good|caution|low|crit}\` (bar), \`…-container\` and \`--m3-chart-zone-on-…-container\`
(chip), \`--m3-chart-zone-caution-text\` (yellow value text), \`--m3-chart-range-marker\`, \`--m3-chart-mark-separator\`.
Red uses \`md.sys.color.error\` / \`error-container\` / \`on-error-container\`.

**Maths in code:** \`rangeBar()\` and \`thresholdBar()\` in \`src/internal/lab-bar.ts\` (also exported). The
element's \`model\` getter returns the numbers it draws; the playground stories print them.

**Accessibility:** \`role="img"\` with a label such as "Glucose, fasting: 108 mg/dL, Above. 9 mg/dL above range."`,
      },
    },
  },
};
export default meta;
type Story = StoryObj<Args>;

const GLUCOSE: Args = {label: 'Glucose, fasting', unit: 'mg/dL', value: 108, min: 40, max: 160, low: 70, high: 99};
const VITAMIN_D: Args = {
  label: 'Vitamin D, 25-OH', unit: 'ng/mL', value: 21.9, min: 0, max: 140,
  thresholds: [12, 20, 30, 100], zones: z('Deficient:crit,Low:low,Borderline:caution,Ideal:good,High:low'),
};

export const RangePlayground: Story = {
  name: 'Rule 1 · Playground',
  args: GLUCOSE,
  argTypes: {thresholds: {table: {disable: true}}, zones: {table: {disable: true}}},
  parameters: {docs: {description: {story: `Standard range only. Change the controls: clear \`low\` or \`high\` for 2 divisions,
clear \`min\`/\`max\` for the default ends, or push \`value\` past an end to see the marker pin. The math under the card
uses the element's own numbers. Worked example: dividers at 25.0% and 49.2%, marker at 56.7%, 9 mg/dL above range.`}}},
};

export const RangeVariants: Story = {
  name: 'Rule 1 · Variants',
  render: () => gallery([
    [{label: 'Hemoglobin', unit: 'g/dL', value: 13.8, low: 12.0, high: 15.5}, 'Two limits, within. 3 divisions, default ends.'],
    [{label: 'Hemoglobin', unit: 'g/dL', value: 10.9, low: 12.0, high: 15.5}, 'Two limits, below. Distance to the low limit.'],
    [{label: 'Potassium', unit: 'mmol/L', value: 5.6, min: 2.5, max: 6.5, low: 3.5, high: 5.1}, 'Two limits, above. Lab sent min/max.'],
    [{label: 'HDL cholesterol', unit: 'mg/dL', value: 34, low: 40}, 'Low limit only. 2 divisions; bar 0 to 2 × limit.'],
    [{label: 'Triglycerides', unit: 'mg/dL', value: 182, high: 150}, 'High limit only. 2 divisions.'],
    [{label: 'CRP', unit: 'mg/L', value: 14, high: 5}, 'Beyond the bar: 14 > max 10, the marker pins with an arrow.'],
  ]),
  parameters: {controls: {disable: true}, docs: {description: {story: 'Only two shapes: 3 divisions with two limits, 2 with one.'}}},
};

export const ThresholdPlayground: Story = {
  name: 'Rule 2 · Playground',
  args: VITAMIN_D,
  argTypes: {low: {table: {disable: true}}, high: {table: {disable: true}}},
  parameters: {docs: {description: {story: `Thresholds present. Edit \`thresholds\` and \`zones\` (one more zone than thresholds,
2–5 zones). Worked example: 5 divisions of 20%, 21.9 is in 20–30 (i = 2), f = 0.19, marker at 43.8%.`}}},
};

export const ThresholdVariants: Story = {
  name: 'Rule 2 · Variants',
  render: () => gallery([
    [{label: 'Total cholesterol', unit: 'mg/dL', value: 214, min: 120, max: 300, thresholds: [200, 240],
      zones: z('Desirable:good,Borderline:caution,High:crit')}, '3 divisions. Green at one end.'],
    [{label: 'HbA1c', unit: '%', value: 6.1, min: 3, max: 10, thresholds: [4, 5.7, 6.5],
      zones: z('Low:low,Normal:good,Prediabetes:caution,Diabetes:crit')}, '4 divisions. Green in the second band.'],
    [{...VITAMIN_D}, '5 divisions. A narrow band (20–30) is as wide as a wide one (30–100).'],
    [{label: 'LDL cholesterol', unit: 'mg/dL', value: 112, min: 40, max: 250, thresholds: [100, 130, 160, 190],
      zones: z('Optimal:good,Near optimal:good,Borderline:caution,High:low,Very high:crit')},
      '5 divisions, two greens: the last green is a darker green.'],
  ]),
  parameters: {controls: {disable: true}, docs: {description: {story: '3, 4 and 5 divisions: the same rule for all.'}}},
};
