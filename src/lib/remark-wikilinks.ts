// remark plugin: turns [[wikilinks]] into real links, using the same resolver as the graph.
import { visit, SKIP } from 'unist-util-visit';
import GithubSlugger from 'github-slugger';
import { fileURLToPath } from 'node:url';
import { parseWikiLinks } from './wikilinks.ts';
import { LinkResolver, scanContent, isPublished, showDraftsFromEnv, keyOf, type Doc } from './content-index.ts';

const CONTENT_ROOT = fileURLToPath(new URL('../content/', import.meta.url));
let cache: { at: number; resolver: LinkResolver } | null = null;

function resolver(): LinkResolver {
  if (cache && Date.now() - cache.at < 1500) return cache.resolver;
  const drafts = showDraftsFromEnv();
  const docs = scanContent(CONTENT_ROOT).filter((d) => isPublished(d, { showDrafts: drafts }));
  cache = { at: Date.now(), resolver: new LinkResolver(docs) };
  return cache.resolver;
}

export interface WikiOptions { base?: string; resolver?: LinkResolver }

export function remarkWikilinks(opts: WikiOptions = {}) {
  const base = (opts.base ?? '/').replace(/\/$/, '');
  return (tree: any) => {
    const r = opts.resolver ?? resolver();
    visit(tree, 'text', (node: any, index: number | undefined, parent: any) => {
      if (!parent || index === undefined || parent.type === 'link' || parent.type === 'linkReference') return;
      const links = parseWikiLinks(node.value);
      if (!links.length) return;
      const out: any[] = [];
      let pos = 0;
      for (const w of links) {
        if (w.index > pos) out.push({ type: 'text', value: node.value.slice(pos, w.index) });
        const doc: Doc | undefined = r.resolve(w.target);
        const label = w.label ?? (doc ? (w.heading ? `${doc.title}: ${w.heading}` : doc.title) : w.target);
        if (doc) {
          const hash = w.heading ? '#' + new GithubSlugger().slug(w.heading) : '';
          out.push({
            type: 'link',
            url: base + doc.url + hash,
            children: [{ type: 'text', value: label }],
            data: { hProperties: { className: ['wikilink'], 'data-key': keyOf(doc) } }
          });
        } else {
          out.push({
            type: 'emphasis',
            children: [{ type: 'text', value: label }],
            data: { hName: 'span', hProperties: { className: ['wikilink-missing'], title: 'Not written yet' } }
          });
        }
        pos = w.index + w.raw.length;
      }
      if (pos < node.value.length) out.push({ type: 'text', value: node.value.slice(pos) });
      parent.children.splice(index, 1, ...out);
      return [SKIP, index + out.length];
    });
  };
}
