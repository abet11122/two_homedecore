// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { satteri } from '@astrojs/markdown-satteri';
import { stripPhotoMarkers } from './scripts/strip-photo-markers.mjs';
import {
  CATEGORIES,
  MIN_INDEXABLE_ARCHIVE_POSTS,
  SITE,
} from './src/site.ts';

const postsDirectory = fileURLToPath(new URL('./src/content/posts/', import.meta.url));

function listMarkdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? listMarkdownFiles(path)
      : entry.isFile() && entry.name.endsWith('.md')
        ? [path]
        : [];
  });
}

const posts = listMarkdownFiles(postsDirectory).map((path) => {
  const source = readFileSync(path, 'utf8');
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!frontmatter) {
    throw new Error(`Missing YAML frontmatter in ${relative(postsDirectory, path)}`);
  }

  return {
    id: relative(postsDirectory, path).split(sep).join('/').replace(/\.md$/, ''),
    data: parse(frontmatter[1]),
  };
});

const publishedPosts = posts.filter(
  (post) => !post.data.paused && new Date(post.data.publishDate).getTime() <= Date.now()
);
const discoverablePosts = publishedPosts.filter(
  (post) => !post.data.excludeFromListings && !post.data.noindex
);
const excludedPostPaths = new Set(
  publishedPosts
    .filter((post) => post.data.noindex || post.data.excludeFromListings || post.data.hideFromSearch)
    .map((post) => `/post/${post.id}/`)
);
/*
  Every post already carries an accurate date; this is the only thing the
  sitemap was missing. Keyed by pathname so serialize() can look it up.
*/
const lastmodByPath = new Map(
  posts.map((post) => [
    `/post/${post.id}/`,
    new Date(post.data.updatedDate ?? post.data.publishDate),
  ])
);

const indexableCategories = new Set(
  CATEGORIES
    .filter((category) => discoverablePosts.filter((post) => post.data.category === category.slug).length >= MIN_INDEXABLE_ARCHIVE_POSTS)
    .map((category) => category.slug)
);

function includeInSitemap(page) {
  const pathname = new URL(page).pathname;
  if (
    /^\/(?:admin|api|partials)(?:\/|$)/.test(pathname) ||
    /^\/(?:search|saved|404)\/?$/.test(pathname) ||
    // Tag hubs and their index are noindex; a sitemap entry would contradict that.
    /^\/tags?(?:\/|$)/.test(pathname) ||
    excludedPostPaths.has(pathname)
  ) {
    return false;
  }

  const category = pathname.match(/^\/category\/([^/]+)\/?$/);
  return !category || indexableCategories.has(category[1]);
}

// https://astro.build/config
export default defineConfig({
  // Overridable via SITE_URL env var (e.g. per-environment on Vercel);
  // otherwise falls back to the single source of truth in src/site.ts.
  site: process.env.SITE_URL || SITE.url,
  output: 'server',
  adapter: vercel(),
  trailingSlash: 'always',
  vite: {
    // Frozen into the bundle so request-time pages agree with the prerendered
    // post routes about which posts exist (see isPublishedPost in src/site.ts).
    define: { 'import.meta.env.BUILD_TIME': JSON.stringify(String(Date.now())) },
  },
  redirects: {
    // Some third-party tools only look for the non-canonical path.
    '/sitemap.xml': { status: 301, destination: '/sitemap-index.xml' },
    '/cookies.js': { status: 301, destination: '/cookies/' },
    '/author/sophie-lane/': '/about/',
    // The house byline hub, replaced by the named author's page.
    '/author/editorial-team/': { status: 301, destination: '/author/mubashar-shahzad/' },
    // Near-duplicate posts merged into the stronger guide on the same topic.
    '/post/bathroom-storage-ideas-small-spaces/': { status: 301, destination: '/post/small-bathroom-organization-ideas/' },
    '/post/bathroom-organization-ideas-small-spaces/': { status: 301, destination: '/post/small-bathroom-organization-ideas/' },
    '/post/cozy-christmas-bedroom-ideas/': { status: 301, destination: '/post/christmas-bedroom-ideas/' },
    '/post/small-kitchen-storage-ideas/': { status: 301, destination: '/post/small-kitchen-organization-ideas/' },
    '/post/boys-bedroom-storage-ideas/': { status: 301, destination: '/post/modern-boys-bedroom-ideas/' },
    '/post/toddler-friendly-halloween-decor-ideas-non-scary/': { status: 301, destination: '/post/non-scary-halloween-decor-toddler-rooms/' },
    '/post/small-space-halloween-decor/': { status: 301, destination: '/post/small-apartment-halloween-decor-renter-friendly/' },
    '/post/small-apartment-storage-ideas/': { status: 301, destination: '/post/small-apartment-organization-ideas/' },
    /*
      Off-niche Halloween posts pruned on 2026-10-24. Only the two with a
      genuinely related live guide are redirected; the costume, nail, makeup
      and trick-or-treat bag posts have no honest match and stay 404, which is
      the correct signal for content removed on purpose.
    */
    '/post/halloween-charcuterie-snack-board-ideas/': { status: 301, destination: '/post/halloween-dessert-table-styling-ideas/' },
    '/post/halloween-drink-cocktail-ideas/': { status: 301, destination: '/post/halloween-dining-room-tablescape-ideas/' },
    /*
      AdSense cleanup, 2026-11-13: overlapping guides merged into the stronger
      post on the same subject. Each source's unique material was moved into
      the target first; pins and old links land on the section that absorbed it.
    */
    '/post/christmas-coffee-table-decor-ideas/': { status: 301, destination: '/post/cozy-christmas-living-room-ideas/' },
    '/post/small-balcony-privacy-ideas/': { status: 301, destination: '/post/balcony-decor-ideas/' },
    '/post/renter-friendly-backsplash-ideas/': { status: 301, destination: '/post/rental-kitchen-makeover/' },
    '/post/cozy-small-bedroom-ideas/': { status: 301, destination: '/post/small-bedroom-ideas-that-look-expensive/' },
    '/post/fall-apartment-decor-ideas/': { status: 301, destination: '/post/fall-living-room-decor-ideas/' },
    '/post/small-entryway-organization-ideas/': { status: 301, destination: '/post/narrow-hallway-decor-ideas/' },
    '/post/small-boys-bedroom-ideas/': { status: 301, destination: '/post/modern-boys-bedroom-ideas/' },
    '/post/studio-apartment-zoning/': { status: 301, destination: '/post/small-studio-apartment-ideas/' },
  },
  integrations: [
    sitemap({
      filter: includeInSitemap,
      serialize(item) {
        const lastmod = lastmodByPath.get(new URL(item.url).pathname);
        if (lastmod && !Number.isNaN(lastmod.getTime())) {
          item.lastmod = lastmod.toISOString();
        }
        return item;
      },
    }),
  ],
  markdown: {
    // Keeps the unfilled photo markers out of the shipped HTML.
    processor: satteri({ hastPlugins: [stripPhotoMarkers] }),
  },
  build: {
    inlineStylesheets: 'auto',
  },
});
