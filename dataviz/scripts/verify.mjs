#!/usr/bin/env node
/**
 * Browser checks for the built Storybook (run `npm run build-storybook` first).
 *
 *   npm run verify                    # all checks
 *   npm run verify -- --shots out/    # also save a screenshot of every story
 *
 * 1. Smoke: every story renders with no page errors or console errors/warnings.
 * 2. Interaction: tooltips, legend toggle, keyboard navigation, live region,
 *    toolbar menu, data-table dialog, range charts, compact range bar,
 *    lab result bar.
 * 3. Bar rules: rendered bar widths and gaps match src/tokens/bar-rules.ts.
 *
 * Needs Playwright's Chromium (`npx playwright install chromium`), or set CHROMIUM_PATH to an
 * existing Chromium binary. Exits 1 if any check fails.
 */
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {existsSync, readFileSync} from 'node:fs';
import {extname, join, normalize, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STATIC = join(ROOT, 'storybook-static');
const shotsArg = process.argv.indexOf('--shots');
const SHOTS = shotsArg > -1 ? process.argv[shotsArg + 1] : null;

if (!existsSync(join(STATIC, 'index.json'))) {
  console.error('No storybook-static/ build. Run `npm run build-storybook` first.');
  process.exit(1);
}
let chromium;
try {
  // createRequire also finds a global install (NODE_PATH), which plain import() does not.
  ({chromium} = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright not found. Run `npm i -D playwright && npx playwright install chromium`.');
  process.exit(1);
}

// Expected bar sizes come from the rules file, so the checks follow any change to it.
const rulesSrc = readFileSync(join(ROOT, 'src/tokens/bar-rules.ts'), 'utf8');
const rule = (name) => Number(rulesSrc.match(new RegExp(`${name}:\\s*([\\d.]+)`))[1]);
const MAX = rule('maxThickness'), MIN = rule('minThickness'), GROUP_GAP = rule('groupGap');

// --- Static server for storybook-static/ -------------------------------------------------
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png'};
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  try {
    const body = await readFile(join(STATIC, path || 'index.html'));
    res.writeHead(200, {'content-type': MIME[extname(path)] ?? 'application/octet-stream'}).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}`;

// --- Helpers ------------------------------------------------------------------------------
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};
// CHROMIUM_PATH: use an existing Chromium when Playwright's own browser build isn't installed.
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {});
const page = await browser.newPage({viewport: {width: 820, height: 600}});
let errors = [];
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type()) && !/fonts\.g|Lit is in dev mode|ERR_|net::|Failed to load resource/.test(m.text())) errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
// Name the URL of a failed request (the console message alone doesn't). The browser's own
// /favicon.ico probe on the first page isn't part of any story, so it is ignored.
page.on('response', (r) => {
  if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`HTTP ${r.status()} ${r.url()}`);
});
const go = async (id, wait = 900) => {
  await page.goto(`${BASE}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForTimeout(wait);
};
const inShadow = (tag, fn, arg) => page.evaluate(([t, f, a]) =>
  new Function('root', 'arg', `return (${f})(root, arg)`)(document.querySelector(t).shadowRoot, a), [tag, fn.toString(), arg]);
const tooltip = (tag) => inShadow(tag, (r) => r.querySelector('.tooltip')?.innerText ?? '');
const barWidths = (tag) => inShadow(tag, (r) => [...r.querySelectorAll('svg.chart path.mark, svg.chart path.grow')]
  .map((e) => { const b = e.getBBox(); return {w: Math.round(b.width * 10) / 10, x: b.x}; }));

try {
  // 1. Smoke ------------------------------------------------------------------------------
  if (SHOTS) await mkdir(SHOTS, {recursive: true});
  const index = JSON.parse(await readFile(join(STATIC, 'index.json'), 'utf8'));
  const stories = Object.values(index.entries).filter((e) => e.type === 'story');
  const broken = [];
  const gradients = [];
  for (const s of stories) {
    errors = [];
    await go(s.id);
    if (SHOTS) await page.screenshot({path: join(SHOTS, `${s.id}.png`), fullPage: true});
    if (errors.length) broken.push(`${s.id}: ${errors.join(' | ')}`);
    // Solid colours only: no SVG gradients and no CSS gradient backgrounds in any chart.
    const found = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.shadowRoot)
      .some((e) => e.shadowRoot.querySelector('linearGradient, radialGradient') ||
        [...e.shadowRoot.querySelectorAll('*')].some((n) => /gradient\(/.test(getComputedStyle(n).backgroundImage))));
    if (found) gradients.push(s.id);
  }
  check(`${stories.length} stories render without errors`, !broken.length, broken.join('\n      '));
  check('no story uses a gradient', !gradients.length, gradients.join(', '));

  // 2. Interaction ------------------------------------------------------------------------
  await go('charts-bar-grouped--vertical');
  const bar = await page.evaluateHandle(() =>
    document.querySelector('m3-grouped-bar-chart').shadowRoot.querySelectorAll('path.mark')[5]);
  await bar.hover();
  await page.waitForTimeout(300);
  check('bar hover shows tooltip', (await tooltip('m3-grouped-bar-chart')).length > 0);
  const hovered = await inShadow('m3-grouped-bar-chart', (r) => r.querySelectorAll('path.hover').length);
  check('bar hover darkens only the hovered bar', hovered === 1, `${hovered} darkened`);
  check('nothing fades on hover', await inShadow('m3-grouped-bar-chart', (r) =>
    [...r.querySelectorAll('.mark')].every((m) => getComputedStyle(m).opacity === '1')));
  await page.mouse.move(0, 0);
  await page.locator('m3-grouped-bar-chart .legend-item').first().hover();
  await page.waitForTimeout(300);
  const groupHover = await inShadow('m3-grouped-bar-chart', (r) => r.querySelectorAll('path.hover').length);
  check('legend hover darkens its series', groupHover > 1, `${groupHover} bars`);
  const before = await inShadow('m3-grouped-bar-chart', (r) => r.querySelectorAll('path.mark').length);
  await page.locator('m3-grouped-bar-chart .legend-item').first().click();
  await page.waitForTimeout(400);
  const after = await inShadow('m3-grouped-bar-chart', (r) => r.querySelectorAll('path.mark').length);
  check('legend item hides a group', after < before && after > 0, `${before} → ${after} bars`);
  check('plot frame has 4 edges', await inShadow('m3-grouped-bar-chart', (r) =>
    r.querySelectorAll('.frame-edge').length === 2 && r.querySelectorAll('.axis-line').length === 2));

  await go('charts-area-stacked--time-series');
  const seps = await inShadow('m3-stacked-area-chart', (r) => [r.querySelectorAll('.area-separator').length, r.querySelectorAll('path.area').length]);
  check('stacked area bands have separators', seps[0] > 0 && seps[0] === seps[1], `${seps[0]} separators, ${seps[1]} bands`);

  for (const [id, want] of [['foundations-chart-template--axis-titles-legend-left', 'left'], ['foundations-chart-template--axis-titles-legend-centered', 'center']]) {
    await go(id);
    const ok = await inShadow('m3-bar-chart', (r, w) => {
      const lg = r.querySelector('.legend'), plot = r.querySelector('.plot-box');
      if (!lg || !plot) return false;
      const a = lg.getBoundingClientRect(), b = plot.getBoundingClientRect();
      if (w === 'left') return a.right <= b.left && lg.classList.contains('vertical');
      const item = lg.querySelector('.legend-item').getBoundingClientRect();
      return a.top >= b.bottom && Math.abs((item.left - a.left) - (a.right - item.right)) < 2;
    }, want);
    check(`template legend ${want}`, ok);
  }

  await go('charts-line--time-series');
  await inShadow('m3-line-chart', (r) => r.querySelector('.plot').focus());
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  check('arrow keys show tooltip', (await tooltip('m3-line-chart')).length > 0);
  check('live region announces value', (await inShadow('m3-line-chart', (r) => r.querySelector('[aria-live]').innerText)).length > 0);
  check('focus marker and ruler drawn', await inShadow('m3-line-chart', (r) => !!r.querySelector('.focus-marker') && !!r.querySelector('.ruler')));

  await go('charts-bar-simple--vertical');
  check('toolbar has one button', await inShadow('m3-bar-chart', (r) => r.querySelectorAll('md-icon-button').length === 1));
  await inShadow('m3-bar-chart', (r) => r.querySelectorAll('md-icon-button')[0].click());
  await page.waitForTimeout(800);
  check('data table dialog opens', await inShadow('m3-bar-chart', (r) => r.querySelector('md-dialog').open));

  await go('charts-donut--default');
  const box = await page.locator('m3-donut-chart svg.chart').boundingBox();
  const radius = Math.min(box.width, box.height) / 2 - 32;
  await page.mouse.move(box.x + box.width / 2 + radius * 0.8, box.y + box.height / 2);
  await page.waitForTimeout(300);
  check('donut hover shows tooltip', (await tooltip('m3-donut-chart')).length > 0);

  await go('charts-bar-range--with-marker');
  const range = await page.evaluateHandle(() =>
    document.querySelector('m3-range-bar-chart').shadowRoot.querySelectorAll('path.grow')[6]);
  await range.hover();
  await page.waitForTimeout(300);
  check('range bar tooltip shows low/high', /low/i.test(await tooltip('m3-range-bar-chart')) && /high/i.test(await tooltip('m3-range-bar-chart')));

  await go('charts-range-line--multiple-groups');
  await inShadow('m3-range-line-chart', (r) => r.querySelector('.plot').focus());
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  check('range line keyboard tooltip shows range', (await tooltip('m3-range-line-chart')).includes('–'));
  const bandsBefore = await inShadow('m3-range-line-chart', (r) => r.querySelectorAll('path.band').length);
  await page.locator('m3-range-line-chart .legend-item').first().click();
  await page.waitForTimeout(300);
  const bandsAfter = await inShadow('m3-range-line-chart', (r) => r.querySelectorAll('path.band').length);
  check('legend item hides a band', bandsAfter === bandsBefore - 1, `${bandsBefore} → ${bandsAfter}`);

  await go('charts-bar-compact-range--default');
  const aria = await inShadow('m3-compact-range-bar', (r) => r.querySelector('[role=img]').getAttribute('aria-label'));
  check('compact range bar has aria-label', / to .*scale of/.test(aria ?? ''), aria);
  await go('charts-bar-compact-range--in-a-table');
  const widths = await page.evaluate(() => [...document.querySelectorAll('m3-compact-range-bar')]
    .map((e) => Math.round(e.shadowRoot.querySelector('.bar').getBoundingClientRect().width)));
  check('compact bars in a table column are equal width', new Set(widths).size === 1, widths.join(','));

  // Lab result bar: rule 1 (true to scale) and rule 2 (equal width) positions from the worked examples.
  await go('charts-lab-result-bar--range-playground');
  const r1 = await page.evaluate(() => {
    const m = document.querySelector('m3-lab-result-bar').model;
    return {cuts: m.cuts.map((c) => +c.toFixed(1)), marker: +m.marker.toFixed(1), status: m.status};
  });
  check('lab bar rule 1: dividers 25/49.2, marker 56.7, above',
    r1.cuts[1] === 25 && r1.cuts[2] === 49.2 && r1.marker === 56.7 && r1.status === 'above', JSON.stringify(r1));
  await go('charts-lab-result-bar--threshold-playground');
  const r2 = await page.evaluate(() => +document.querySelector('m3-lab-result-bar').model.marker.toFixed(1));
  check('lab bar rule 2: marker 43.8%', r2 === 43.8, r2);
  const segs = await inShadow('m3-lab-result-bar', (r) => r.querySelectorAll('.seg').length);
  check('lab bar rule 2: 5 segments', segs === 5, segs);
  const labAria = await inShadow('m3-lab-result-bar', (r) => r.querySelector('[role=img]').getAttribute('aria-label'));
  check('lab bar has aria-label', /Borderline/.test(labAria ?? ''), labAria);
  await go('charts-lab-result-bar--threshold-variants');
  const darks = await page.evaluate(() => [...document.querySelectorAll('m3-lab-result-bar')]
    .map((e) => e.shadowRoot.querySelectorAll('.seg.good.dark').length));
  check('lab bar: only the last of two greens is dark', darks.join(',') === '0,0,0,1', darks.join(','));

  // 3. Bar rules --------------------------------------------------------------------------
  await page.setViewportSize({width: 1100, height: 900});
  await go('foundations-bar-rules--few-categories', 1200);
  const few = await barWidths('m3-bar-chart');
  check(`few categories: bars are ${MAX}px`, few.every((b) => b.w === MAX), few.map((b) => b.w).join(','));
  await go('foundations-bar-rules--many-categories', 1200);
  const many = (await barWidths('m3-bar-chart')).map((b) => b.w);
  check(`many categories: equal and ≥ ${MIN}px`, Math.min(...many) === Math.max(...many) && Math.min(...many) >= MIN, `${Math.min(...many)}px`);
  await go('foundations-bar-rules--grouped', 1200);
  const g = await barWidths('m3-grouped-bar-chart');
  const jan = [0, 3, 6, 9].map((i) => g[i]); // rows are ordered by group, then key
  const gaps = jan.slice(1).map((b, i) => Math.round((b.x - jan[i].x - jan[i].w) * 10) / 10);
  check(`grouped: ≤ ${MAX}px, ${GROUP_GAP}px apart`, jan.every((b) => b.w <= MAX) && gaps.every((x) => x === GROUP_GAP),
    `widths ${jan.map((b) => b.w)}; gaps ${gaps}`);

  // Lollipop, dumbbell, bullet and meter marks follow the same rules file.
  const STEM = rule('stemWidth'), DOT = rule('dotDiameter'), COMPACT = rule('compactThickness');
  await go('charts-bar-lollipop--vertical', 1200);
  const lolli = await inShadow('m3-lollipop-chart', (r) => ({
    stems: [...r.querySelectorAll('g.mark line:nth-of-type(2)')].map((l) => parseFloat(getComputedStyle(l).strokeWidth)),
    dots: [...r.querySelectorAll('g.mark circle')].map((c) => parseFloat(c.getAttribute('r')) * 2),
  }));
  check(`lollipop: ${STEM}px stem, ${DOT}px dot`, lolli.stems.length > 0 && lolli.stems.every((w) => w === STEM) && lolli.dots.every((d) => d === DOT),
    `stems ${[...new Set(lolli.stems)]}; dots ${[...new Set(lolli.dots)]}`);
  await go('charts-bar-dumbbell--vertical', 1200);
  const dumb = await inShadow('m3-dumbbell-chart', (r) => [...r.querySelectorAll('g.mark circle')].map((c) => parseFloat(c.getAttribute('r')) * 2));
  check(`dumbbell: two ${DOT}px dots per range`, dumb.length === 12 && dumb.every((d) => d === DOT), `${dumb.length} dots`);
  await go('charts-bar-bullet--horizontal', 1200);
  const bullet = await inShadow('m3-bullet-chart', (r) => [...r.querySelectorAll('g.mark path')].map((p) => Math.round(p.getBBox().height)));
  check(`bullet: ${MAX}px bands, ${COMPACT}px measure`, bullet.slice(0, -1).every((h) => h === MAX) && bullet.at(-1) === COMPACT, bullet.join(','));
  await go('charts-meter--default', 1200);
  const meter = await inShadow('m3-meter-chart', (r) => [...r.querySelectorAll('g.mark rect')].map((e) => parseFloat(e.getAttribute('height'))));
  check(`meter: ${COMPACT}px track and bar`, meter.length > 0 && meter.every((h) => h === COMPACT), [...new Set(meter)].join(','));
  await go('charts-radar--two-groups', 1200);
  await inShadow('m3-radar-chart', (r) => r.querySelector('.plot').focus());
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  check('radar keyboard tooltip', (await tooltip('m3-radar-chart')).length > 0);
} finally {
  await browser.close();
  server.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
