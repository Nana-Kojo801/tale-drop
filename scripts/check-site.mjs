#!/usr/bin/env node
// Real-browser click-through of a served build: visits every internal page,
// clicks every link, records console errors and failed requests.
//   node scripts/check-site.mjs http://localhost:4173/tale-drop/ [--shots dir]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

// Use the project's Playwright if installed, otherwise the machine-wide one.
async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    const globalRoot = execSync('npm root -g').toString().trim();
    return createRequire(globalRoot + '/')('playwright');
  }
}
const { chromium } = await loadPlaywright();

const start = new URL(process.argv[2] ?? 'http://localhost:4173/');
const shotsDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const scope = start.pathname;
const browser = await chromium.launch();
const problems = [];
const visited = new Set();
const queue = [start.href];

for (const width of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (page.url().includes('/does-not-exist')) return; // the document itself is a deliberate 404
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`[${width}] console ${m.type()}: ${m.text()} @ ${page.url()}`);
  });
  page.on('pageerror', (e) => problems.push(`[${width}] page error: ${e.message} @ ${page.url()}`));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('/does-not-exist')) problems.push(`[${width}] ${r.status()} ${r.url()}`);
  });
  visited.clear();
  queue.length = 0;
  queue.push(start.href);
  while (queue.length) {
    const url = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);
    await page.goto(url, { waitUntil: 'networkidle' });
    if (shotsDir && !url.includes('/play/')) {
      const name = (new URL(url).pathname.replace(scope, '').replace(/\/$/, '').replace(/\//g, '_') || 'home') + `-${width}.png`;
      await page.screenshot({ path: `${shotsDir}/${name}`, fullPage: true });
    }
    if (url.includes('/play/')) continue; // games have their own checks
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.href));
    for (const h of hrefs) {
      const u = new URL(h);
      u.hash = '';
      if (u.origin !== start.origin) continue;
      if (!u.pathname.startsWith(scope)) {
        problems.push(`[${width}] link escapes base: ${h} on ${url}`);
        continue;
      }
      if (!visited.has(u.href)) queue.push(u.href);
    }
    // Client-side navigation: click each internal link and confirm the page renders.
    const count = await page.$$eval('a[href]:not([href^="#"])', (as) => as.length);
    for (let i = 0; i < count; i++) {
      await page.goto(url, { waitUntil: 'networkidle' });
      const a = page.locator('a[href]:not([href^="#"])').nth(i);
      if (!(await a.isVisible())) continue;
      const target = await a.getAttribute('href');
      await Promise.all([page.waitForLoadState('networkidle'), a.click()]);
      const h1 = await page.locator('h1, main, #app').first().count();
      if (!h1) problems.push(`[${width}] clicking ${target} on ${url} rendered nothing`);
    }
  }
  // The fallback page for unknown URLs.
  await page.goto(new URL('does-not-exist/', start).href, { waitUntil: 'networkidle' });
  const text = await page.textContent('body');
  if (!text?.includes('Nothing on this shelf')) problems.push(`[${width}] 404 page did not render its message`);
  if (shotsDir) await page.screenshot({ path: `${shotsDir}/404-${width}.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
console.log(`Visited ${visited.size} pages per viewport under ${scope}`);
if (problems.length) {
  console.log([...new Set(problems)].join('\n'));
  process.exit(1);
}
console.log('No console errors, broken requests or broken links.');
