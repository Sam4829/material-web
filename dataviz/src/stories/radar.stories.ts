import {scores} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Radar',
  ...chartMeta('m3-radar-chart', `
Several measures per group on spokes around a centre. \`<m3-radar-chart>\`

**When to use:** profiles on 3–8 comparable measures (skills, ratings, feature scores), for 2–4 groups.
Shapes are hard to compare beyond that, and exact values are hard to read, so offer the data table
(toolbar) and prefer grouped bars when precision matters.

**Data:** \`{group, key, value}\`, where \`key\` is the spoke. Options: \`radar: {max, fill}\`. The scale starts
at 0 on every spoke, with four evenly spaced rings.

**Tokens:** series colours; the fill is the series colour at \`--m3-chart-area-opacity\` (0.3), rings use
\`--m3-chart-grid\`. Hover a dot, or step with the arrow keys, for a tooltip.`),
};

export const TwoGroups: Story = {
  args: {data: scores, options: {title: 'Skill profile', height: 380}},
};

export const SingleGroup: Story = {
  args: {data: scores.filter((d) => d.group === 'Ana'), options: {title: 'Ana: skill profile', height: 380}},
};

export const FixedMax: Story = {
  args: {data: scores, options: {title: 'Skill profile out of 100', height: 380, radar: {max: 100}}},
  parameters: describe('Set `radar.max` when scores have a natural maximum, so charts stay comparable.'),
};

export const OutlineOnly: Story = {
  args: {data: scores, options: {title: 'Skill profile', height: 380, radar: {fill: false}}},
  parameters: describe('`radar.fill: false` leaves outlines only, which reads better when several groups overlap.'),
};
