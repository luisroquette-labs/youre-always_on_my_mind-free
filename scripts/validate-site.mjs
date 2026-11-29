import { readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const html = await readFile(resolve(root, 'index.html'), 'utf8');
const h1Count = (html.match(/<h1\b/g) || []).length;
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const tabs = [...html.matchAll(/role="tab"/g)].length;
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
  .map((match) => match[1].split('?', 1)[0])
  .filter((ref) => ref && !/^(?:#|https?:|data:|mailto:)/.test(ref));

if (h1Count !== 1) throw new Error(`Expected one H1, found ${h1Count}`);
if (ids.length !== new Set(ids).size) throw new Error('Duplicate IDs found');
if (tabs !== 3) throw new Error(`Expected three memory tabs, found ${tabs}`);
if (!ids.includes('memory-panel')) throw new Error('Memory panel is missing');
await Promise.all(refs.map((ref) => access(resolve(root, ref))));
console.log(`Site validation passed: one H1, ${ids.length} unique IDs, three memory tabs, no missing assets`);

const meta = (key) => {
  const tag = [...html.matchAll(/<meta\b[^>]*>/gi)].map((match) => match[0])
    .find((value) => new RegExp(`\\b(?:name|property)=["']${key}["']`, 'i').test(value));
  return tag?.match(/\bcontent=["']([^"']*)["']/i)?.[1];
};
const sitePath = '/youre-always_on_my_mind-free/';
for (const key of ['og:image', 'twitter:image']) {
  let url;
  try { url = new URL(meta(key)); } catch { throw new Error(`${key} must be an absolute URL`); }
  if (url.protocol !== 'https:' || url.hostname !== 'luisroquette-labs.github.io' ||
      !url.pathname.startsWith(sitePath) || !url.pathname.endsWith('.png') || url.search || url.hash) {
    throw new Error(`${key} must point to a PNG on the GitHub Pages site`);
  }
  const file = await readFile(resolve(root, decodeURIComponent(url.pathname.slice(sitePath.length))));
  if (file.length < 24 || !file.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      file.toString('ascii', 12, 16) !== 'IHDR' || file.readUInt32BE(16) !== 1200 || file.readUInt32BE(20) !== 630) {
    throw new Error(`${key} must reference a 1200x630 PNG`);
  }
}
if (meta('twitter:card') !== 'summary_large_image') throw new Error('Twitter card must be summary_large_image');
const iconLinks = [...html.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
for (const rel of ['icon', 'apple-touch-icon']) {
  const links = iconLinks.filter((tag) => new RegExp(`\\brel=["']${rel}["']`, 'i').test(tag));
  if (!links.length) throw new Error(`Missing ${rel} link`);
  for (const link of links) {
    const href = link.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (!href || /^(?:[a-z]+:|\/|#)/i.test(href)) throw new Error(`${rel} must reference a local file`);
    await access(resolve(root, href));
  }
}
const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0] || '';
if (!/<img\b(?=[^>]*\bclass=["'][^"']*\bbrand-symbol\b)(?=[^>]*\bsrc=["']assets\/brand\/(?:icon\.svg|icon-240\.png)["'])[^>]*>/i.test(header) ||
    /<[^>]*class=["'][^"']*\bbrand-symbol\b[^"']*["'][^>]*>\s*<i\b/i.test(header)) {
  throw new Error('Header must use the v0.3.0 brand icon');
}
console.log('Brand metadata, PNG dimensions, favicons and header validated');
