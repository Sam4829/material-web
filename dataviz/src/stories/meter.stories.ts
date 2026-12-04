import {meters} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Meter',
  ...chartMeta('m3-meter-chart', `
One value against a full track, one row per group. \`<m3-meter-chart>\`

**When to use:** usage and quota (storage, memory), progress, scores out of 100. For a single value in a
table row use \`<m3-compact-range-bar>\`; for a circular version use \`<m3-gauge-chart>\`.

**Data:** \`[{group: 'Storage', value: 62}]\`. Options: \`meter.max\` (default 100, shown as a percentage) and
\`meter.status.ranges\` (carbon's status ranges) to colour the bar good, warning or critical by value.

**Rules:** the track and bar are **8px** pills (\`BAR_RULES.compactThickness\`, \`--md-sys-shape-corner-full\`).

**Tokens:** \`--m3-chart-track\`; status colours \`--m3-chart-status-good|warn|bad\`.`),
};

export const Default: Story = {
  args: {data: meters, options: {title: 'Capacity'}},
};

export const WithStatus: Story = {
  args: {
    data: meters,
    options: {
      title: 'Capacity',
      meter: {status: {ranges: [{range: [0, 60], status: 'good'}, {range: [60, 90], status: 'warn'}, {range: [90, 100], status: 'bad'}]}},
    },
  },
  parameters: describe('Status is paired with the value text and a Status row in the tooltip, so it is not colour alone.'),
};

export const CustomMax: Story = {
  args: {data: [{group: 'Seats used', value: 38}, {group: 'Projects', value: 7}], options: {title: 'Plan usage', meter: {max: 50}}},
};
