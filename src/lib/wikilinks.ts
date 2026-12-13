// Wikilink parsing: [[target]], [[target|label]], [[target#heading]], [[target#heading|label]].
// Pure functions, no Astro imports, so they are unit-tested directly.

export interface WikiLink {
  raw: string;
  target: string;
  heading?: string;
  label?: string;
  index: number;
}

const WIKI = /\[\[([^\[\]\n|#]+)(?:#([^\[\]\n|]+))?(?:\|([^\[\]\n]+))?\]\]/g;

export function parseWikiLinks(text: string): WikiLink[] {
  const out: WikiLink[] = [];
  for (const m of text.matchAll(WIKI)) {
    if (!m[1].trim()) continue;
    out.push({
      raw: m[0],
      target: m[1].trim(),
      heading: m[2]?.trim() || undefined,
      label: m[3]?.trim() || undefined,
      index: m.index ?? 0
    });
  }
  return out;
}

/** Removes fenced code, inline code and HTML comments so links inside them are ignored. */
export function stripCode(md: string): string {
  return md
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '')
    .replace(/`[^`\n]*`/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

/** Normalises a link target, title or alias to one comparable key. */
export function normalizeKey(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\.(md|mdx)$/, '')
    .replace(/[’'"]/g, '')
    .replace(/[^a-z0-9/]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-*\/-*/g, '/');
}

/** Standard Markdown links that point inside the site: [text](/garden/x) or [text](../garden/x). */
export function parseInternalLinks(text: string, base = '/'): string[] {
  const out: string[] = [];
  const b = base.replace(/\/$/, '');
  for (const m of text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    let href = m[1];
    if (/^[a-z]+:/i.test(href) || href.startsWith('#')) continue;
    href = href.split('#')[0].split('?')[0];
    if (b && href.startsWith(b + '/')) href = href.slice(b.length);
    href = href.replace(/^(\.\.\/)+/, '/').replace(/^\.\//, '/');
    if (!href.startsWith('/')) href = '/' + href;
    out.push(href.replace(/\/?$/, '/'));
  }
  return out;
}
