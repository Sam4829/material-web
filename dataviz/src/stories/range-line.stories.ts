import {forecast, latency, temperatures} from './data.js';
import {Story, chartMeta, describe} from './helpers.js';

export default {
  title: 'Charts/Range line',
  ...chartMeta('m3-range-line-chart', `
A line with a shaded low–high band around it. \`<m3-range-line-chart>\`

**When to use:** values with uncertainty or spread, such as a forecast with its confidence interval, a
median with p10–p90, or an average with its min and max.

**Data:** \`{group, date | key, value, min, max}\`. The line follows \`value\`, and the band spans the bounds.
Rows without bounds leave a gap in the band but keep the line, so you can show actuals followed by a forecast.

**Options:** \`bounds: {lowerBoundMapsTo, upperBoundMapsTo}\` (carbon's name, default \`min\` / \`max\`),
plus the line options \`curve\`, \`points\` and \`bandCurve\` (band only, so a stepped range can sit under a straight line).

**Tokens:** the band is the series colour at \`--m3-chart-band-opacity\` (0.2) under a 2px line. The
tooltip lists each group's value and its range.`),
};

export const ForecastWithConfidence: Story = {
  args: {
    data: forecast,
    options: {
      title: 'Weekly demand forecast', curve: 'monotone',
      axes: {bottom: {mapsTo: 'date', scaleType: 'time'}, left: {mapsTo: 'value', scaleType: 'linear', title: 'Orders'}},
    },
  },
  parameters: describe('Actuals have no bounds, so the band starts where the forecast begins and widens with uncertainty.'),
};

export const MultipleGroups: Story = {
  args: {
    data: latency,
    options: {title: 'Latency: median and p10–p90', bounds: {lowerBoundMapsTo: 'p10', upperBoundMapsTo: 'p90'}, axes: {left: {title: 'ms'}}},
  },
  parameters: describe('Bands overlap translucently. Hover a legend chip to bring one series forward.'),
};

export const Curved: Story = {
  args: {
    data: temperatures.filter((d) => d.group === 'Oslo').map((d) => ({
      group: 'Oslo', key: d.key, value: d.average as number, min: (d.value as number[])[0], max: (d.value as number[])[1],
    })),
    options: {title: 'Oslo: average temperature with daily range', curve: 'monotone', axes: {left: {title: '°C'}}},
  },
};

export const CustomBoundFields: Story = {
  args: {
    data: latency.filter((d) => d.group === 'API'),
    options: {title: 'API latency', bounds: {lowerBoundMapsTo: 'p10', upperBoundMapsTo: 'p90'}, points: {enabled: false}},
  },
  parameters: describe('Map the band to any fields with `bounds.lowerBoundMapsTo` / `upperBoundMapsTo`.'),
};

/** Lab-results history: the band is a reference range that changes over time, the line is the person's own value. */
const reference = [
  [0.9, 2.0], [0.6, 2.0], [0.95, 0.95], [0.95, 0.95], [1.4, 1.9], [0.9, 1.9], [0.75, 1.4], [0.9, 1.0],
].map(([value, max], i) => ({group: 'Your value', key: `Q${i + 1}`, value, min: 0, max}));

export const ReferenceRange: Story = {
  args: {
    data: reference,
    options: {
      title: 'Basophil % history', bandCurve: 'step', points: {enabled: false},
      axes: {left: {title: '%'}},
    },
  },
  parameters: describe('A standard range that changes in steps (`bandCurve: "step"`) behind the reading values as a plain line. Set `points.enabled` to show the readings as markers.'),
};
