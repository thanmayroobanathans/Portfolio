// The content index: every document, how they link, backlinks and the knowledge graph.
// Built from the Markdown files themselves so the remark plugin, the pages and the tests
// all see exactly the same relationships.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide, forceX, forceY } from 'd3-force';
import { parseWikiLinks, parseInternalLinks, stripCode, normalizeKey } from './wikilinks.ts';
import type { Collection } from './schemas.ts';

export interface Doc {
  collection: Collection;
  slug: string;
  file: string;
  title: string;
  description?: string;
  tags: string[];
  aliases: string[];
  related: string[];
  draft: boolean;
  date?: Date;
  status?: string;
  example: boolean;
  body: string;
  url: string; // without base, e.g. /garden/tyre-temperature/
}

export interface Edge {
  source: string; // doc key: collection/slug
  target: string;
  kind: 'wikilink' | 'link' | 'related';
}

export const keyOf = (d: Pick<Doc, 'collection' | 'slug'>) => `${d.collection}/${d.slug}`;
export const urlOf = (c: Collection, slug: string) => `/${c}/${slug}/`;

// ---------- reading files ----------

export function splitFrontmatter(src: string): { data: Record<string, any>; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  return { data: (parseYaml(m[1]) as Record<string, any>) ?? {}, body: m[2] };
}

export function idFromFile(file: string, data: Record<string, any>): string {
  return data.slug ?? basename(file, extname(file)).toLowerCase().replace(/^\d{4}-\d{2}-\d{2}-/, '');
}

function walk(dir: string): string[] {
  let out: string[] = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out = out.concat(walk(p));
    else if (/\.(md|mdx)$/.test(f) && !f.startsWith('_')) out.push(p);
  }
  return out;
}

export function docFromSource(collection: Collection, file: string, src: string): Doc {
  const { data, body } = splitFrontmatter(src);
  const slug = idFromFile(file, data);
  return {
    collection,
    slug,
    file,
    title: String(data.title ?? slug),
    description: data.description ?? data.summary,
    tags: data.tags ?? [],
    aliases: data.aliases ?? [],
    related: data.related ?? [],
    draft: !!data.draft,
    date: data.date ? new Date(data.date) : data.planted ? new Date(data.planted) : undefined,
    status: data.status,
    example: !!data.example,
    body,
    url: urlOf(collection, slug)
  };
}

export function scanContent(root: string, collections: Collection[] = ['journal', 'garden', 'research', 'projects']): Doc[] {
  const docs: Doc[] = [];
  for (const c of collections) {
    let files: string[] = [];
    try { files = walk(join(root, c)); } catch { continue; }
    for (const f of files) docs.push(docFromSource(c, f, readFileSync(f, 'utf8')));
  }
  return docs;
}

// ---------- what is public ----------

export interface VisibilityOptions { now?: Date; showDrafts?: boolean }

export function isPublished(d: Pick<Doc, 'draft' | 'date' | 'collection'>, o: VisibilityOptions = {}): boolean {
  if (o.showDrafts) return true;
  if (d.draft) return false;
  // Dated writing with a future date is scheduled: it appears on the first build after that moment.
  if ((d.collection === 'journal' || d.collection === 'research') && d.date && d.date.getTime() > (o.now ?? new Date()).getTime()) return false;
  return true;
}

export const showDraftsFromEnv = () =>
  process.env.SHOW_DRAFTS === 'true' || (process.env.NODE_ENV === 'development' && process.env.SHOW_DRAFTS !== 'false');

// ---------- resolving links ----------

export class LinkResolver {
  private byKey = new Map<string, Doc>();
  private byUrl = new Map<string, Doc>();
  private order: Collection[] = ['garden', 'journal', 'research', 'projects'];

  constructor(public docs: Doc[]) {
    // Collection-qualified keys first, then bare slugs, titles and aliases (garden wins ties).
    const ranked = [...docs].sort((a, b) => this.order.indexOf(a.collection) - this.order.indexOf(b.collection));
    for (const d of ranked) {
      this.set(`${d.collection}/${d.slug}`, d);
      this.byUrl.set(d.url, d);
    }
    for (const d of ranked) for (const k of [d.slug, d.title, ...d.aliases]) this.set(k, d);
  }
  private set(k: string, d: Doc) {
    const n = normalizeKey(k);
    if (n && !this.byKey.has(n)) this.byKey.set(n, d);
  }
  resolve(target: string): Doc | undefined {
    return this.byKey.get(normalizeKey(target));
  }
  resolveUrl(path: string): Doc | undefined {
    return this.byUrl.get(path.endsWith('/') ? path : path + '/');
  }
}

export function extractEdges(docs: Doc[], base = '/'): { edges: Edge[]; unresolved: { from: string; target: string }[] } {
  const r = new LinkResolver(docs);
  const seen = new Set<string>();
  const edges: Edge[] = [];
  const unresolved: { from: string; target: string }[] = [];
  const add = (s: Doc, t: Doc | undefined, kind: Edge['kind'], raw: string) => {
    if (!t) { unresolved.push({ from: keyOf(s), target: raw }); return; }
    if (t === s) return;
    const id = `${keyOf(s)}>${keyOf(t)}`;
    if (seen.has(id)) return;
    seen.add(id);
    edges.push({ source: keyOf(s), target: keyOf(t), kind });
  };
  for (const d of docs) {
    const text = stripCode(d.body);
    for (const w of parseWikiLinks(text)) add(d, r.resolve(w.target), 'wikilink', w.target);
    for (const href of parseInternalLinks(text, base)) {
      const t = r.resolveUrl(href);
      if (t) add(d, t, 'link', href);
    }
    for (const rel of d.related) add(d, r.resolve(rel), 'related', rel);
  }
  return { edges, unresolved };
}

export function backlinksFor(key: string, docs: Doc[], edges: Edge[]): Doc[] {
  const byKey = new Map(docs.map((d) => [keyOf(d), d]));
  const from = new Set(edges.filter((e) => e.target === key).map((e) => e.source));
  return [...from].map((k) => byKey.get(k)!).filter(Boolean);
}

// ---------- graph ----------

export interface GraphNode {
  id: string;
  label: string;
  collection: Collection;
  url: string;
  tags: string[];
  degree: number;
  excerpt: string;
  status?: string;
  x: number;
  y: number;
}
export interface Graph { nodes: GraphNode[]; links: { source: string; target: string; kind: Edge['kind'] }[]; width: number; height: number }

export function excerpt(md: string, n = 160): string {
  const t = stripCode(md)
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, '')
    .replace(/^#+\s.*$/gm, '')
    .replace(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g, (_, a, b) => b ?? a)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|\*|_)(?=\S)|(?<=\S)(\*\*|__|\*|_)/g, '')
    .replace(/[>#`~$|]/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t;
}

export function buildGraph(docs: Doc[], edges: Edge[], size = { width: 960, height: 640 }): Graph {
  const degree = new Map<string, number>();
  for (const e of edges) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }
  const nodes: GraphNode[] = docs.map((d) => ({
    id: keyOf(d), label: d.title, collection: d.collection, url: d.url, tags: d.tags,
    degree: degree.get(keyOf(d)) ?? 0, excerpt: d.description ?? excerpt(d.body), status: d.status, x: 0, y: 0
  }));
  const links = edges.map((e) => ({ ...e }));
  // Deterministic layout: d3 seeds positions on a phyllotaxis spiral, and we run a fixed number of ticks.
  const sim = forceSimulation(nodes as any)
    .force('link', forceLink(links as any).id((n: any) => n.id).distance(70).strength(0.5))
    .force('charge', forceManyBody().strength(-110).distanceMax(260))
    .force('collide', forceCollide(22))
    .force('x', forceX(0).strength((n: any) => (degree.get(n.id) ? 0.05 : 0.14)))
    .force('y', forceY(0).strength((n: any) => (degree.get(n.id) ? 0.08 : 0.2)))
    .force('center', forceCenter(0, 0))
    .stop();
  let seed = 42;
  sim.randomSource(() => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296));
  for (let i = 0; i < 400; i++) sim.tick();
  // Fit into the viewBox with a margin.
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const [x0, x1, y0, y1] = [Math.min(...xs, 0), Math.max(...xs, 0), Math.min(...ys, 0), Math.max(...ys, 0)];
  const m = 60, sx = (size.width - 2 * m) / Math.max(1, x1 - x0), sy = (size.height - 2 * m) / Math.max(1, y1 - y0), s = Math.min(sx, sy, 2.2);
  const ox = (size.width - (x1 - x0) * s) / 2, oy = (size.height - (y1 - y0) * s) / 2;
  for (const n of nodes) { n.x = Math.round((n.x - x0) * s + ox); n.y = Math.round((n.y - y0) * s + oy); }
  return {
    nodes,
    links: links.map((l: any) => ({ source: typeof l.source === 'object' ? l.source.id : l.source, target: typeof l.target === 'object' ? l.target.id : l.target, kind: l.kind })),
    ...size
  };
}

export const orphans = (g: Graph, c?: Collection) => g.nodes.filter((n) => n.degree === 0 && (!c || n.collection === c));

export function relatedDocs(doc: Doc, docs: Doc[], edges: Edge[], limit = 4): Doc[] {
  const k = keyOf(doc);
  const linked = new Set(edges.filter((e) => e.source === k || e.target === k).flatMap((e) => [e.source, e.target]));
  return docs
    .filter((d) => keyOf(d) !== k)
    .map((d) => ({ d, s: d.tags.filter((t) => doc.tags.includes(t)).length * 2 + (linked.has(keyOf(d)) ? 3 : 0) + (d.collection === doc.collection ? 0.5 : 0) }))
    .filter((x) => x.s > 0.5)
    .sort((a, b) => b.s - a.s || a.d.title.localeCompare(b.d.title))
    .slice(0, limit)
    .map((x) => x.d);
}
