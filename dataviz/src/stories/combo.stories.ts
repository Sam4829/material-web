import {combo} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Combo',
  ...chartMeta('m3-combo-chart', `
Bars and lines on one shared value axis. \`<m3-combo-chart>\`

**When to use:** a measure and a reference of the same unit, such as revenue bars with a target line, or
actuals with a forecast. Both share one axis; for two different units use two charts.

**Data:** same as \`<m3-bar-chart>\`. \`combo.lineGroups\` lists the groups drawn as lines (default: the last
group); every other group is a bar. Vertical only.

**Rules:** bars follow the bar rules (16px cap, 35% category gap, 2px in-group gap, 4px data-end radius).
Lines are 2px with a dot on each category centre.`),
};

export const BarsWithTargetLine: Story = {
  args: {data: combo, options: {title: 'Revenue vs target'}},
};

export const TwoLines: Story = {
  args: {
    data: [...combo, ...combo.filter((d) => d.group === 'Target').map((d) => ({...d, group: 'Forecast', value: (d.value as number) - 8}))],
    options: {title: 'Revenue, target and forecast', combo: {lineGroups: ['Target', 'Forecast']}},
  },
  parameters: describe('Any number of groups can be lines; the rest are bars.'),
};
