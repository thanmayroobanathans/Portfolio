import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { published } from '../lib/site-data';
import { site, withBase } from '../site.config.mjs';

export async function GET(context: APIContext) {
  const [journal, research] = await Promise.all([published('journal'), published('research')]);
  const items = [
    ...journal.map((e) => ({ e, c: 'journal' as const })),
    ...research.map((e) => ({ e, c: 'research' as const }))
  ].sort((a, b) => b.e.data.date.getTime() - a.e.data.date.getTime());
  return rss({
    title: `${site.name}: journal and research`,
    description: site.description,
    site: context.site ?? site.url,
    customData: `<language>en-in</language>`,
    items: items.map(({ e, c }) => ({
      title: e.data.title,
      description: e.data.description,
      pubDate: e.data.date,
      link: withBase(`/${c}/${e.id}/`),
      categories: [e.data.category, ...e.data.tags]
    }))
  });
}
