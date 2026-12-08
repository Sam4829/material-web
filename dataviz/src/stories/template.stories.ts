import {html} from 'lit';
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import '../index.js';
import type {ChartOptions, DataRow} from '../internal/types.js';

/** The Figma template's sample data (Jan–Jun revenue). */
const revenue: DataRow[] = ([
  ['Jan', 41], ['Feb', 57], ['Mar', 34], ['Apr', 70], ['May', 63], ['Jun', 48],
] as [string, number][]).map(([key, value]) => ({group: 'Revenue', key, value}));

interface TemplateArgs {
  title: boolean;
  toolbar: boolean;
  legend: boolean;
  legendPosition: 'bottom' | 'top' | 'left';
  legendAlignment: 'left' | 'center';
  axisTitles: boolean;
  grid: boolean;
  container: boolean;
}

function options(a: TemplateArgs): ChartOptions {
  return {
    title: a.title ? 'Chart title' : undefined,
    toolbar: {enabled: a.toolbar},
    legend: {enabled: a.legend, position: a.legendPosition, alignment: a.legendAlignment},
    grid: {enabled: a.grid},
    container: a.container,
    axes: {
      left: {mapsTo: 'value', scaleType: 'linear', title: a.axisTitles ? 'Months' : undefined, domain: [0, 100]},
      bottom: {mapsTo: 'key', scaleType: 'labels', title: a.axisTitles ? 'Months' : undefined},
    },
    height: 248,
  };
}

const meta: Meta<TemplateArgs> = {
  title: 'Foundations/Chart template',
  render: (a) => html`<div style="max-width: 676px">
    <m3-bar-chart .data=${revenue} .options=${options(a)}></m3-bar-chart></div>`,
  args: {
    title: true, toolbar: true, legend: true, legendPosition: 'bottom', legendAlignment: 'left',
    axisTitles: false, grid: true, container: true,
  },
  argTypes: {
    legendPosition: {control: 'inline-radio', options: ['bottom', 'top', 'left']},
    legendAlignment: {control: 'inline-radio', options: ['left', 'center'], description: 'Top and bottom legends only.'},
  },
  parameters: {
    docs: {
      description: {
        component: `The layout every chart shares (Figma "Chart/Bar chart", node 16-699). Options switch parts on
and off; the panel, plot frame, axes and colours stay the same.

**Panel:** \`--m3-chart-container\` (\`surface-container-low\`) with 16px padding and 16px between
sections (8px with axis titles). \`options.container: false\` renders a bare chart.

**Header:** 40px with the title in title-medium emphasized (600) and one 32px "Show as table" icon button.

**Plot frame:** left and bottom edges in \`--m3-chart-grid\`; top and right edges and the horizontal
gridlines at \`--m3-chart-grid-opacity\` (0.5). Tick labels sit 8px (y) / 4px (x) from the frame in
label-small, \`--m3-chart-label\`. Axis titles are label-small emphasized (600) in \`--m3-chart-title\`.

**Legend:** 14px dot + label (label-small, \`--m3-chart-label\`), 8px apart, wrapping. Bottom-left by
default, \`legend.alignment: 'center'\`, or \`legend.position: 'left'\` for a column. No hover styling:
hovering an item darkens its series, clicking shows or hides it.

**Hover:** the hovered mark gets \`--m3-chart-hover-brightness\` (15% darker); nothing else fades.
Solid colours only, no gradients.

Pick **Brand → Final Anthem** in the toolbar to compare with the Figma frames (they use that brand).`,
      },
    },
  },
};
export default meta;
type Story = StoryObj<TemplateArgs>;

export const LegendBottomLeft: Story = {};

export const AxisTitlesLegendCentered: Story = {
  args: {axisTitles: true, legendAlignment: 'center'},
};

export const AxisTitlesLegendLeft: Story = {
  args: {axisTitles: true, legendPosition: 'left'},
};

export const Minimal: Story = {
  args: {title: false, toolbar: false, legend: false, grid: false},
};
