import {byRegion, quarterly, withNegatives} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Bar/Lollipop',
  ...chartMeta('m3-lollipop-chart', `
A bar drawn as a thin stem with a dot at the value. \`<m3-lollipop-chart>\`

**When to use:** many categories, or when heavy bars would dominate the page. Compare positions of the dots,
not areas, so keep the axis starting at zero. Same data, axes and orientation rules as \`<m3-bar-chart>\`.

**Rules:** the stem is **2px** wide and the dot **12px** across (never wider than the 16px bar cap), both from
\`BAR_RULES\`. Several groups sit side by side like grouped bars, using the same 35% category gap and 2px
in-group gap. Negative values grow down (or left) from the zero line. There are no rounded corners, because
nothing has a flat edge.

**Tokens:** series colours, with a \`--m3-chart-mark-separator\` outline on the dot.`),
};

export const Vertical: Story = {
  args: {data: quarterly, options: {title: 'Revenue by quarter'}},
};

export const Horizontal: Story = {
  args: {
    data: quarterly,
    options: {title: 'Revenue by quarter', axes: {left: {mapsTo: 'key', scaleType: 'labels'}, bottom: {mapsTo: 'value', scaleType: 'linear'}}},
  },
};

export const Grouped: Story = {
  args: {data: byRegion.filter((d) => ['North', 'South'].includes(d.group as string)), options: {title: 'Sales by region'}},
  parameters: describe('Groups are offset inside each category like grouped bars.'),
};

export const NegativeValues: Story = {
  args: {data: withNegatives, options: {title: 'Daily net change'}},
};
