#!/usr/bin/env node
// Crawls a served build and fails on any broken internal link or asset.
//   node scripts/check-links.mjs http://localhost:4173/tale-drop/
// Follows href/src/url() references that stay under the start URL's path.
const start = new URL(process.argv[2] ?? 'http://localhost:4173/');
const scope = start.pathname.endsWith('/') ? start.pathname : start.pathname + '/';
const seen = new Map();
const queue = [[start.href, '(start)']];
const bad = [];
const outside = [];

const refs = (body, type) => {
  const out = [];
  if (type.includes('html')) {
    for (const m of body.matchAll(/\b(?:href|src)=["']([^"'#]+)["']/g)) out.push(m[1]);
    for (const m of body.matchAll(/\bimport\(["']([^"']+)["']\)/g)) out.push(m[1]);
  }
  if (type.includes('css')) for (const m of body.matchAll(/url\(["']?([^"')]+)["']?\)/g)) out.push(m[1]);
  if (type.includes('javascript')) for (const m of body.matchAll(/["'](\.{1,2}\/[^"'\s]+\.(?:js|css|woff2?))["']/g)) out.push(m[1]);
  return out.filter((r) => !/^(data:|mailto:|javascript:|https?:\/\/(?!localhost))/.test(r));
};

while (queue.length) {
  const [url, from] = queue.shift();
  if (seen.has(url)) continue;
  const res = await fetch(url, { redirect: 'follow' });
  seen.set(url, res.status);
  if (res.status !== 200) {
    bad.push(`${res.status} ${url}  (linked from ${from})`);
    continue;
  }
  const type = res.headers.get('content-type') ?? '';
  if (!/html|css|javascript/.test(type)) continue;
  const body = await res.text();
  for (const r of refs(body, type)) {
    const next = new URL(r, res.url);
    next.hash = '';
    if (next.origin !== start.origin) continue;
    if (!next.pathname.startsWith(scope)) {
      outside.push(`${next.pathname}  (from ${url})`);
      continue;
    }
    if (!seen.has(next.href)) queue.push([next.href, url]);
  }
}

console.log(`Checked ${seen.size} URLs under ${scope}`);
if (outside.length) console.log(`Escapes the base path:\n  ${[...new Set(outside)].join('\n  ')}`);
if (bad.length) console.log(`Broken:\n  ${bad.join('\n  ')}`);
process.exit(bad.length || outside.length ? 1 : 0);
