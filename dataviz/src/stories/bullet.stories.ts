import {bullets} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Bar/Bullet',
  ...chartMeta('m3-bullet-chart', `
One measure against a target and qualitative ranges. \`<m3-bullet-chart>\`

**When to use:** KPIs, where you need to say whether a value is poor, fine or good, and how far it is from the target.
Horizontal by default; put the \`labels\` scale on \`bottom\` for vertical.

**Data:** \`{group, key, value, marker, ranges: [a, b, c]}\`. \`ranges\` are cumulative upper limits, drawn as
bands from 0. \`marker\` is the target. Each row can have its own ranges. Options:
\`bullet: {markerMapsTo, rangesMapsTo, markerLabel}\`.

**Rules:** bands use the full **16px** bar cap and the measure bar the **8px** compact thickness, centred
in the band. Only the outer end of the last band is rounded. Bands are the \`--m3-chart-track\` colour at three
strengths (darkest nearest zero), so they follow the theme.

**Tooltip:** the value and the target.`),
};

export const Horizontal: Story = {
  args: {data: bullets.slice(0, 1), options: {title: 'Revenue: % of plan', height: 120}},
};

export const MultipleMeasures: Story = {
  args: {data: bullets, options: {title: 'Quarter KPIs', height: 220}},
  parameters: describe('Rows share one value axis, so use it for measures in the same unit (here % of plan). Use one chart per unit otherwise.'),
};

export const Vertical: Story = {
  args: {
    data: bullets.slice(0, 2),
    options: {title: 'Quarter KPIs', axes: {left: {mapsTo: 'value', scaleType: 'linear'}, bottom: {mapsTo: 'key', scaleType: 'labels'}}},
  },
};
