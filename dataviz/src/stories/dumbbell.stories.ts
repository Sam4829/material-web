import {beforeAfter} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Bar/Dumbbell',
  ...chartMeta('m3-dumbbell-chart', `
Two dots joined by a stem, one per end of a range. \`<m3-dumbbell-chart>\`

**When to use:** before/after, start/end or min/max per category, when the gap between the two values is the story.
It is \`<m3-range-bar-chart>\` drawn lightly, so use it when you have many categories.

**Data:** \`{group, key, value: [low, high]}\` (carbon's range format). Options are those of the range bar,
including \`rangeBar.markerMapsTo\` for a marker.

**Rules:** the stem is **2px** and each dot **12px** (\`BAR_RULES\`). Orientation follows the axes.

**Tooltip:** Low, High and Range.`),
};

export const Vertical: Story = {
  args: {data: beforeAfter, options: {title: 'Score before and after', axes: {left: {title: 'Score'}}}},
};

export const Horizontal: Story = {
  args: {
    data: beforeAfter,
    options: {
      title: 'Score before and after',
      axes: {left: {mapsTo: 'key', scaleType: 'labels'}, bottom: {mapsTo: 'value', scaleType: 'linear', title: 'Score'}},
    },
  },
  parameters: describe('Horizontal reads best for team or item names.'),
};
