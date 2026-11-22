/**
 * Fail when two indexable posts share a heroImage or a pinImage.
 *
 * The same stock photo greeting a reader on post after post reads as
 * templated content to an AdSense reviewer, so every live post gets its own.
 * Noindexed posts (the off-season Halloween/fall set) are reported but do
 * not fail the check; they are out of the sitemap and listings.
 *
 *   node scripts/check-unique-images.mjs          exit 1 on any live duplicate
 *   node scripts/check-unique-images.mjs --all    also list noindex overlaps
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const POSTS = fileURLToPath(new URL('../src/content/posts', import.meta.url));
const showAll = process.argv.includes('--all');

const posts = readdirSync(POSTS)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const src = readFileSync(join(POSTS, f), 'utf8');
    const fm = parse(src.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '') ?? {};
    return { slug: f.slice(0, -3), hero: fm.heroImage, pin: fm.pinImage, live: fm.noindex !== true };
  });

// A post may use one photo as both its hero and its pin (the pin is a 2:3
// crop of it), but no photo may appear on a second post in either role.
const byImage = new Map();
for (const p of posts) {
  for (const [role, image] of [['hero', p.hero], ['pin', p.pin]]) {
    if (!byImage.has(image)) byImage.set(image, new Map());
    const users = byImage.get(image);
    users.set(p.slug, { ...p, roles: [...(users.get(p.slug)?.roles ?? []), role] });
  }
}

let failures = 0;
for (const [image, users] of byImage) {
  const group = [...users.values()];
  const live = group.filter((p) => p.live);
  const describe = (list) => list.map((p) => `${p.slug} (${p.roles.join('+')}${p.live ? '' : ', noindex'})`).join(', ');
  if (live.length > 1) {
    failures++;
    console.error(`✗ ${image} is on ${live.length} live posts: ${describe(live)}`);
  } else if (showAll && group.length > 1) {
    console.log(`· ${image} noindex overlap: ${describe(group)}`);
  }
}

const live = posts.filter((p) => p.live).length;
if (failures) {
  console.error(`\n${failures} shared image group(s) across ${live} live posts. Give each post its own photo.`);
  process.exit(1);
}
console.log(`✓ ${live} live posts, every heroImage and pinImage unique.`);
