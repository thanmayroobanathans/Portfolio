import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { makeSchemas } from './lib/schemas.ts';

// Entry id = frontmatter `slug`, or the file name without its extension.
const loader = (dir: string) =>
  glob({
    pattern: '**/[^_]*.{md,mdx}',
    base: `./src/content/${dir}`,
    generateId: ({ entry, data }) => (data.slug as string) ?? entry.split('/').pop()!.replace(/\.(md|mdx)$/, '').toLowerCase().replace(/^\d{4}-\d{2}-\d{2}-/, '')
  });

const build = (key: 'journal' | 'garden' | 'research' | 'projects') =>
  defineCollection({
    loader: loader(key),
    schema: ({ image }) => makeSchemas(image() as any)[key] as any
  });

export const collections = {
  journal: build('journal'),
  garden: build('garden'),
  research: build('research'),
  projects: build('projects')
};
