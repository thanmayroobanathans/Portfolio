// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { site } from './src/site.config.mjs';
import { remarkWikilinks } from './src/lib/remark-wikilinks.ts';
import { rehypeSafety } from './src/lib/rehype-safety.ts';

export default defineConfig({
  site: site.url,
  base: site.base,
  trailingSlash: 'always',
  output: 'static',
  integrations: [mdx(), sitemap({ filter: (page) => !page.includes('/404') })],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, [remarkWikilinks, { base: site.base }]],
      rehypePlugins: [rehypeKatex, [rehypeSafety, { siteOrigin: site.url }]]
    }),
    shikiConfig: { themes: { light: 'github-light-high-contrast', dark: 'github-dark' }, defaultColor: false, wrap: true }
  },
  build: { format: 'directory' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' }
});
