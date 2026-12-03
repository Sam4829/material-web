import {temperatures} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

const london = temperatures.filter((d) => d.group === 'London');

export default {
  title: 'Charts/Bar/Range',
  ...chartMeta('m3-range-bar-chart', `
Floating bars that span a low–high range per category. \`<m3-range-bar-chart>\`

**When to use:** spreads such as daily temperature, price ranges, schedules or tolerances, where both ends
matter more than a total. The value axis is not forced to start at zero.

**Data** follows carbon: \`{group, key, value: [low, high]}\`. Rows without a valid pair are skipped.

**Options:** \`rangeBar.markerMapsTo\` draws a marker across each bar (e.g. the average), with
\`rangeBar.markerLabel\` for its tooltip label. Orientation, thresholds, legend, table and CSV work as on
other bar charts.

**Tokens:** bars use the series colours with both ends rounded to \`md.sys.shape.corner.extra-small\`. The
marker uses \`--m3-chart-range-marker\` (\`on-surface\`) with a \`surface\` halo.

**Tooltip:** Low, High, Range and, if set, the marker value.`),
};

export const Vertical: Story = {
  args: {data: london, options: {title: 'London: monthly temperature range', axes: {left: {title: '°C'}}}},
};

export const Horizontal: Story = {
  args: {
    data: london,
    options: {
      title: 'London: monthly temperature range', height: 420,
      axes: {left: {mapsTo: 'key', scaleType: 'labels'}, bottom: {mapsTo: 'value', scaleType: 'linear', title: '°C'}},
    },
  },
};

export const MultipleGroups: Story = {
  args: {
    data: temperatures.filter((d) => ['Jan', 'Apr', 'Jul', 'Oct'].includes(d.key as string)),
    options: {title: 'Seasonal temperature range by city', axes: {left: {title: '°C'}}},
  },
  parameters: describe('Several groups sit side by side in each category, like a grouped bar chart.'),
};

export const WithMarker: Story = {
  args: {
    data: london,
    options: {title: 'London: range and average', rangeBar: {markerMapsTo: 'average', markerLabel: 'Average'}, axes: {left: {title: '°C'}}},
  },
  parameters: describe('`rangeBar.markerMapsTo: "average"` marks a value inside each range.'),
};

export const WithThreshold: Story = {
  args: {
    data: temperatures.filter((d) => d.group === 'Madrid'),
    options: {title: 'Madrid: days above 30 °C', thresholds: [{value: 30, label: 'Heat warning'}], axes: {left: {title: '°C'}}},
  },
};
