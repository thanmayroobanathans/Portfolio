import { describe, it, expect } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeStringify from 'rehype-stringify';
import { remarkWikilinks } from '../../src/lib/remark-wikilinks.ts';
import { rehypeSafety, isUnsafeUrl } from '../../src/lib/rehype-safety.ts';
import { LinkResolver, docFromSource } from '../../src/lib/content-index.ts';

const resolver = new LinkResolver([
  docFromSource('garden', '/c/garden/brier-score.md', '---\ntitle: Brier score\nstatus: evergreen\n---\n'),
  docFromSource('projects', '/c/projects/pitwall-f1.md', '---\ntitle: pitwall-f1\nsummary: s\nstatus: building\n---\n')
]);

async function render(md: string) {
  const f = await unified()
    .use(remarkParse)
    .use(remarkWikilinks, { base: '/Portfolio', resolver })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSafety, { siteOrigin: 'https://thanmayroobanathans.github.io' })
    .use(rehypeStringify)
    .process(md);
  return String(f);
}

describe('wikilinks in rendered Markdown', () => {
  it('links resolved notes with the base path, title and heading anchor', async () => {
    const html = await render('Read [[brier-score]] and [[Brier Score#The formula|the formula]].');
    expect(html).toContain('<a href="/Portfolio/garden/brier-score/" class="wikilink" data-key="garden/brier-score">Brier score</a>');
    expect(html).toContain('href="/Portfolio/garden/brier-score/#the-formula"');
    expect(html).toContain('>the formula</a>');
  });
  it('renders unknown targets as plain text marked not written yet', async () => {
    const html = await render('A [[ghost note]] here.');
    expect(html).toContain('<span class="wikilink-missing" title="Not written yet">ghost note</span>');
    expect(html).not.toContain('<a');
  });
  it('leaves code untouched', async () => {
    const html = await render('`[[brier-score]]`');
    expect(html).toContain('<code>[[brier-score]]</code>');
  });
});

describe('Markdown safety', () => {
  it('removes scripts, iframes and event handlers from raw HTML', async () => {
    const html = await render('<script>alert(1)</script><img src="x.png" onerror="alert(1)"><iframe src="https://evil.example"></iframe><p onclick="x()">hi</p>');
    expect(html).not.toMatch(/script|onerror|onclick|iframe/i);
    expect(html).toContain('<p>hi</p>');
    expect(html).toContain('loading="lazy"');
  });
  it('drops javascript: and data: URLs from links', async () => {
    const html = await render('[a](javascript:alert(1)) <a href=" JaVa\tScript:alert(1)">b</a> <a href="data:text/html,<b>">c</a>');
    expect(html).not.toMatch(/javascript|data:text/i);
  });
  it('marks external links and keeps internal ones plain', async () => {
    const html = await render('[ext](https://example.com) [own](https://thanmayroobanathans.github.io/Portfolio/) [rel](/Portfolio/about/)');
    expect(html).toContain('<a href="https://example.com" rel="noopener noreferrer" class="external">ext</a>');
    expect(html).toContain('<a href="https://thanmayroobanathans.github.io/Portfolio/">own</a>');
  });
  it('classifies URLs', () => {
    expect(isUnsafeUrl('javascript:alert(1)')).toBe(true);
    expect(isUnsafeUrl('data:image/png;base64,AAAA', 'src')).toBe(false);
    expect(isUnsafeUrl('data:image/svg+xml;base64,AAAA', 'src')).toBe(true);
    expect(isUnsafeUrl('https://ok.example')).toBe(false);
  });
});
