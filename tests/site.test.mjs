/** The built site. Run `npm run build` first; without a build these are skipped. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPlanners } from '../src/data/plannerPages.ts';

const root = fileURLToPath(new URL('../.vercel/output/static', import.meta.url));
const skip = existsSync(join(root, 'index.html')) ? false : 'there is no build yet';
/** Made by the server on request, so the build has no file for them. */
const SERVED = new Set(['/search/', '/saved/', '/tags/', '/rss.xml', '/llms.txt']);
const pages = new Map();
if (!skip) {
  for (const file of readdirSync(root, { recursive: true })) {
    if (file.endsWith('.html')) pages.set(`/${relative('.', file).split(sep).join('/')}`.replace(/index\.html$/, ''), readFileSync(join(root, file), 'utf8'));
  }
}
const withFrame = () => [...pages].filter(([, html]) => html.includes('<footer'));
const text = (html) => html.replace(/<(script|style)\b.*?<\/\1>/gs, '').replace(/<[^>]+>/g, ' ');

test('every link on the site leads somewhere', { skip }, () => {
  const broken = new Set();
  const ids = new Map();
  const has = (path, id) => {
    if (!ids.has(path)) ids.set(path, new Set([...pages.get(path).matchAll(/\sid="([^"]+)"/g)].map(([, found]) => found)));
    return ids.get(path).has(id);
  };
  for (const [page, html] of pages) {
    for (const [, href] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
      if (!/^[/#]/.test(href) || href.startsWith('//')) continue;
      const [path, anchor = ''] = href.replaceAll('&#38;', '&').split('#');
      const target = (path || page).split('?')[0];
      if (SERVED.has(target)) continue;
      if (!pages.has(target) && !existsSync(join(root, target))) broken.add(`${page} → ${href}`);
      else if (anchor && !/^(plan=|privacy-settings$)/.test(anchor) && pages.has(target) && !has(target, anchor)) broken.add(`${page} → ${href} (no such place on the page)`);
    }
  }
  assert.deepEqual([...broken], []);
});

test('every page has one main heading, a title and a description', { skip }, () => {
  for (const [page, html] of withFrame()) {
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${page} has the wrong number of main headings`);
    assert.match(html, /<title>[^<]{5,}<\/title>/, page);
    assert.match(html, /<meta name="description" content="[^"]{40,}"/, page);
    assert.doesNotMatch(text(html), /\bNaN\b|\bundefined\b|\[object |\[PLACEHOLDER/, page);
  }
});

test('every planner is on the site, in the sitemap and open to search engines', { skip }, () => {
  const sitemap = readFileSync(join(root, 'sitemap-0.xml'), 'utf8');
  for (const path of ['/tools/', ...allPlanners.map(({ id }) => `/tools/${id}/`)]) {
    assert.ok(pages.has(path), `${path} was not built`);
    assert.match(pages.get(path), /<meta name="robots" content="index/, path);
    assert.ok(sitemap.includes(`${path}</loc>`), `${path} is not in the sitemap`);
  }
  for (const [page, html] of pages) {
    if (html.includes('content="noindex')) assert.ok(!sitemap.includes(`.store${page}</loc>`), `${page} is in the sitemap but hidden from search engines`);
  }
});

test('form fields have names and ids are used once', { skip }, () => {
  for (const [page, html] of withFrame()) {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], `${page} uses an id twice`);
    for (const { 0: tag, index } of html.matchAll(/<(?:input|select|textarea)\b[^>]*>/g)) {
      if (/type="(?:hidden|submit)"|aria-hidden="true"/.test(tag)) continue;
      const id = /\sid="([^"]+)"/.exec(tag)?.[1];
      const inLabel = html.lastIndexOf('<label', index) > html.lastIndexOf('</label>', index);
      assert.ok(inLabel || /aria-label(?:ledby)?="/.test(tag) || (id && html.includes(`for="${id}"`)), `${page}: a field without a name: ${tag.slice(0, 120)}`);
    }
  }
});
