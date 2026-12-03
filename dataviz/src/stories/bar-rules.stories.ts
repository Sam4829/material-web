import {html} from 'lit';
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import '../index.js';
import {byRegion, temperatures, withNegatives} from './data.js';

const meta: Meta = {title: 'Foundations/Bar rules', tags: ['!autodocs']};
export default meta;
type Story = StoryObj;

const box = 'max-width:760px';

/** Rule 2: few categories are capped at 16px; the extra space becomes gap. */
export const FewCategories: Story = {
  render: () => html`<div style=${box}><m3-bar-chart .data=${[
    {group: 'Sales', key: 'North', value: 42}, {group: 'Sales', key: 'South', value: 30}, {group: 'Sales', key: 'East', value: 36},
  ]} .options=${{title: '3 categories: 16px cap, extra space is gap', height: 240, toolbar: {enabled: false}}}></m3-bar-chart></div>`,
};

/** Rule 3: many categories get thinner, never below 4px. */
export const ManyCategories: Story = {
  render: () => html`<div style=${box}><m3-bar-chart .data=${Array.from({length: 40}, (_, i) => ({
    group: 'Visits', key: `${i + 1}`, value: Math.round(40 + 30 * Math.sin(i / 4) + (i % 5) * 4),
  }))} .options=${{title: '40 categories: thinner bars, same rules', height: 240, toolbar: {enabled: false}}}></m3-bar-chart></div>`,
};

/** Rule 2: grouped bars are 16px max each, 2px apart. */
export const Grouped: Story = {
  render: () => html`<div style=${box}><m3-grouped-bar-chart .data=${byRegion.filter((d) => ['Jan', 'Feb', 'Mar'].includes(d.key as string))}
    .options=${{title: 'Grouped: 16px max, 2px between bars', height: 260, toolbar: {enabled: false}}}></m3-grouped-bar-chart></div>`,
};

/** Rules 5–9: corners for each bar form. */
export const Corners: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px;max-width:1000px">
    <m3-bar-chart .data=${withNegatives} .options=${{title: 'Data end rounded, away from zero', height: 220, toolbar: {enabled: false}}}></m3-bar-chart>
    <m3-stacked-bar-chart .data=${byRegion.filter((d) => ['Jan', 'Feb', 'Mar', 'Apr'].includes(d.key as string))}
      .options=${{title: 'Stacked: outer segment only, 1px gaps', height: 220, toolbar: {enabled: false}, legend: {enabled: false}}}></m3-stacked-bar-chart>
    <m3-range-bar-chart .data=${temperatures.filter((d) => d.group === 'London').slice(0, 6)}
      .options=${{title: 'Range: both ends rounded', height: 220, toolbar: {enabled: false}}}></m3-range-bar-chart>
    <div style="display:grid;gap:12px;align-content:start;padding-top:48px">
      <span style="font:500 16px/24px Roboto,sans-serif;color:#1d1b20">Compact: 8px pill</span>
      <m3-compact-range-bar label="Temperature" min="-10" max="40" low="12" high="28" value="21" show-values></m3-compact-range-bar>
      <m3-compact-range-bar label="CPU" low="40" high="88" value="70" show-values></m3-compact-range-bar>
    </div>
  </div>`,
};
