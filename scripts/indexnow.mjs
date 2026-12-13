/**
 * Tells Bing, Yandex, Seznam and Naver (via IndexNow) which URLs changed,
 * so they recrawl the same day instead of waiting for the sitemap.
 *
 *   npm run indexnow                 submit every URL in the live sitemap
 *   npm run indexnow -- <url> ...    submit only these URLs
 *
 * Run it after a deploy is live. The key file in public/ proves ownership.
 */
import { readdirSync, readFileSync } from 'node:fs';

const HOST = 'www.smallcozyhome.store';
const keyFile = readdirSync(new URL('../public/', import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('No IndexNow key file (32 hex chars + .txt) in public/');
const key = readFileSync(new URL(`../public/${keyFile}`, import.meta.url), 'utf8').trim();

let urls = process.argv.slice(2);
if (urls.length === 0) {
  const index = await (await fetch(`https://${HOST}/sitemap-index.xml`)).text();
  for (const sm of index.match(/<loc>[^<]+<\/loc>/g).map((l) => l.slice(5, -6))) {
    const xml = await (await fetch(sm)).text();
    urls.push(...xml.match(/<loc>[^<]+<\/loc>/g).map((l) => l.slice(5, -6)));
  }
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urls.length} URLs`);
if (res.status >= 400) console.log(await res.text());
