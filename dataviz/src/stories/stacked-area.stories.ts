import {timeSeries} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Area/Stacked',
  ...chartMeta('m3-stacked-area-chart', `
Stacks series to show the total over time and each part's contribution. \`<m3-stacked-area-chart>\`

**When to use:** totals over time with a few components. Only the bottom layer has a flat baseline.

**Tokens:** layers are solid series colours divided by a 0.5px \`--m3-chart-mark-separator\` line
(\`--m3-chart-area-separator\`). No gradients.
The tooltip lists each layer's own value and the total.`),
};

export const TimeSeries: Story = {
  args: {data: timeSeries, options: {title: 'Total usage by product', axes: {bottom: {mapsTo: 'date', scaleType: 'time'}}}},
};

export const Curved: Story = {
  args: {data: timeSeries, options: {title: 'Total usage by product', curve: 'monotone', axes: {bottom: {mapsTo: 'date', scaleType: 'time'}}}},
};

export const Percentage: Story = {
  args: {
    data: timeSeries,
    options: {title: 'Share of usage by product', axes: {bottom: {mapsTo: 'date', scaleType: 'time'}, left: {mapsTo: 'value', scaleType: 'linear', percentage: true}}},
  },
  parameters: describe('`axes.left.percentage: true` scales each x position to 100% so the layers show composition, not size.'),
};
