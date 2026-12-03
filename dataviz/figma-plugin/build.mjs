// Bundles the Figma kit builder. The plugin imports BAR_RULES / barLayout and the
// extended palette straight from src/tokens, and the docs text from BarRules.mdx,
// so the Figma kit is generated from the same numbers as the web components.
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mdx = readFileSync(resolve(here, '../src/stories/BarRules.mdx'), 'utf8');
// Keep the prose between the title and the examples; drop MDX imports and canvases.
const body = mdx.slice(mdx.indexOf('# Bar rules'), mdx.indexOf('## Examples')).trim();

await build({
  entryPoints: [resolve(here, 'src/code.ts')],
  outfile: resolve(here, 'dist/code.js'),
  bundle: true,
  format: 'iife',
  target: 'es2017',
  logLevel: 'info',
  define: {BAR_RULES_DOC: JSON.stringify(body)},
});
