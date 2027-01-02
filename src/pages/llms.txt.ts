import { getCollection } from 'astro:content';
import { SITE, CATEGORIES, categoryName, collectTags, isVisiblePost } from '../site';
import { allPlanners } from '../data/plannerPages';
import type { APIContext } from 'astro';

/**
 * /llms.txt — a plain-text map of the archive for AI answer engines.
 *
 * Worth being honest about what this is: it is not a Google ranking factor
 * and not all crawlers request it. It costs one generated file and makes the
 * site's shape unambiguous to the ones that do, which is a reasonable trade
 * for content whose main growth channel is now "what does the assistant
 * recommend". Generated from the collection so it can never go stale.
 */
export async function GET(context: APIContext) {
  const origin = (context.site ?? new URL(SITE.url)).origin;
  const url = (path: string) => new URL(path, origin).href;

  const posts = (await getCollection('posts')).filter(isVisiblePost).sort(
    (a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime()
  );

  const lines: string[] = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `Written by ${SITE.person.name}. ${SITE.person.bio}`,
    '',
    `${posts.length} free articles across ${CATEGORIES.length} rooms. Each article shows a publication date and an update date when one is provided.`,
    '',
    '## Planners',
    '',
    'Free calculators that take room and furniture sizes, in centimeters or inches, and draw the result to scale:',
    '',
    ...allPlanners.map(({ id, name, blurb }) => `- [${name}](${url(`/tools/${id}/`)}): ${blurb}`),
    '',
  ];

  for (const category of CATEGORIES) {
    const inRoom = posts.filter((p) => p.data.category === category.slug);
    if (!inRoom.length) continue;

    lines.push(`## ${category.name}`, '', `${category.blurb}`, '');
    for (const post of inRoom) {
      lines.push(`- [${post.data.title}](${url(`/post/${post.id}/`)}): ${post.data.description}`);
    }
    lines.push('');
  }

  lines.push(
    '## Topics',
    '',
    'Themes that cut across rooms:',
    ''
  );
  for (const tag of collectTags(posts)) {
    lines.push(`- [${tag.label}](${url(`/tag/${tag.slug}/`)}): ${tag.count} articles`);
  }

  lines.push(
    '',
    '## About',
    '',
    `- [About ${SITE.name}](${url('/about/')}): editorial standards and how the site is funded`,
    `- [${SITE.person.name}](${url(`/author/${SITE.authorSlug}/`)}): the author, and every guide on the site`,
    `- [Disclosure](${url('/disclosure/')}): affiliate and advertising policy`,
    ''
  );

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
