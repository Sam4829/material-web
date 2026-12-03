import {html, nothing} from 'lit';
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import '@material/web/labs/card/outlined-card.js';
import '../index.js';
import {temperatures} from './data.js';

interface Args {
  label: string;
  min: number;
  max: number;
  low: number;
  high: number;
  value?: number;
  showValues: boolean;
  status?: 'good' | 'warn' | 'bad';
}

const meta: Meta<Args> = {
  title: 'Charts/Bar/Compact range',
  component: 'm3-compact-range-bar',
  args: {label: 'Temperature', min: -10, max: 40, low: 12, high: 28, value: 21, showValues: true},
  argTypes: {
    status: {control: 'select', options: [undefined, 'good', 'warn', 'bad']},
    value: {control: 'number'},
  },
  render: (a) => html`<div style="max-width: 360px">
    <m3-compact-range-bar label=${a.label} min=${a.min} max=${a.max} low=${a.low} high=${a.high}
      value=${a.value ?? nothing} status=${a.status ?? nothing} ?show-values=${a.showValues}></m3-compact-range-bar>
  </div>`,
  parameters: {
    docs: {
      description: {
        component: `The compact form of the range bar: one low–high span on a track, with an optional marker
for the current value. \`<m3-compact-range-bar>\`

**When to use:** inside table cells, list items and KPI cards, where a full chart with axes would be too much.
Use the same \`min\` / \`max\` for every row in a table so the bars are comparable.

**Attributes:** \`min\` / \`max\` (scale, default 0–100), \`low\` / \`high\` (range), \`value\` (marker),
\`label\` (accessible name), \`show-values\` (the text gets a fixed width, \`--m3-compact-range-bar-values-width\`, so bars in a column line up), \`status\` (\`good\` | \`warn\` | \`bad\`), \`color\`.
The \`formatter\` property formats numbers.

**Visual:** styled like M3 linear progress. The track is an 8px pill in \`--m3-chart-track\`
(\`secondary-container\`), the range is \`--m3-chart-series-1\` (\`primary\`) or a status token, and the marker
is \`--m3-chart-range-marker\` (\`on-surface\`).

**Accessibility:** \`role="img"\` with a label such as "Temperature: 12 to 28, current 21, on a scale of −10
to 40". It is not focusable, because it's a static indicator.`,
      },
    },
  },
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const WithoutMarker: Story = {args: {value: undefined}};

export const Status: Story = {
  render: () => html`<div style="display:grid;gap:12px;max-width:360px">
    <m3-compact-range-bar label="Uptime" min="90" max="100" low="98.2" high="99.9" value="99.6" status="good" show-values></m3-compact-range-bar>
    <m3-compact-range-bar label="Budget" low="55" high="78" value="70" status="warn" show-values></m3-compact-range-bar>
    <m3-compact-range-bar label="CPU" low="72" high="96" value="91" status="bad" show-values></m3-compact-range-bar>
  </div>`,
  parameters: {docs: {description: {story: '`status` swaps the fill for the extended green / amber or `md.sys.color.error` token.'}}},
};

const july = temperatures.filter((d) => d.key === 'Jul');
const jan = temperatures.filter((d) => d.key === 'Jan');

export const InATable: Story = {
  render: () => html`
    <table style="border-collapse:collapse;font:14px/20px Roboto,sans-serif;color:#1d1b20;width:100%;max-width:560px">
      <thead><tr style="text-align:left;border-bottom:1px solid #cac4d0">
        <th style="padding:8px 12px;font-weight:500">City</th>
        <th style="padding:8px 12px;font-weight:500">January</th>
        <th style="padding:8px 12px;font-weight:500">July</th>
      </tr></thead>
      <tbody>${july.map((d, i) => {
        const [jl, jh] = jan[i].value as number[];
        const [l, h] = d.value as number[];
        return html`<tr style="border-bottom:1px solid #cac4d0">
          <td style="padding:8px 12px">${d.group}</td>
          <td style="padding:8px 12px;width:40%"><m3-compact-range-bar label="${d.group} January" min="-10" max="35"
            low=${jl} high=${jh} value=${jan[i].average as number} show-values></m3-compact-range-bar></td>
          <td style="padding:8px 12px;width:40%"><m3-compact-range-bar label="${d.group} July" min="-10" max="35"
            low=${l} high=${h} value=${d.average as number} show-values></m3-compact-range-bar></td>
        </tr>`;
      })}</tbody>
    </table>`,
  parameters: {docs: {description: {story: 'Every row shares one scale (−10 to 35 °C), so the bars line up and compare directly.'}}},
};

export const InAKpiCard: Story = {
  render: () => html`<div style="display:flex;gap:16px;flex-wrap:wrap">
    ${[
      {t: 'Response time', v: '182 ms', lo: 120, hi: 260, cur: 182, max: 400, s: undefined},
      {t: 'Error rate', v: '2.4%', lo: 0.8, hi: 3.1, cur: 2.4, max: 5, s: 'warn'},
    ].map((k) => html`<md-outlined-card style="padding:16px;width:240px;display:grid;gap:8px">
      <span style="font:500 14px/20px Roboto,sans-serif;color:#49454f">${k.t}</span>
      <span style="font:400 28px/36px Roboto,sans-serif;color:#1d1b20">${k.v}</span>
      <m3-compact-range-bar label="${k.t}, last 7 days" min="0" max=${k.max} low=${k.lo} high=${k.hi}
        value=${k.cur} status=${k.s ?? nothing}></m3-compact-range-bar>
      <span style="font:500 12px/16px Roboto,sans-serif;color:#49454f">7-day range ${k.lo} – ${k.hi}</span>
    </md-outlined-card>`)}
  </div>`,
  parameters: {docs: {description: {story: 'Inside an `md-outlined-card`, under the headline number.'}}},
};
