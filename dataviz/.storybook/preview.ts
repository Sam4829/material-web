import type {Preview} from '@storybook/web-components-vite';
import {BASELINE, brandGlobalTypes, withBrand} from './brand-decorator.js';

const preview: Preview = {
  tags: ['autodocs'],
  globalTypes: brandGlobalTypes,
  initialGlobals: {brand: BASELINE},
  decorators: [withBrand],
  parameters: {
    layout: 'padded',
    controls: {expanded: true},
    backgrounds: {disable: true},
    options: {
      storySort: {order: ['Introduction', 'Foundations', ['Colour palette', 'Tokens', 'Bar rules', 'Theming'], 'Charts']},
    },
  },
};
export default preview;
