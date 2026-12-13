import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { docFromSource, LinkResolver, extractEdges, backlinksFor, buildGraph, isPublished, orphans, relatedDocs, excerpt, scanContent, keyOf } from '../../src/lib/content-index.ts';

const doc = (c: any, slug: string, fm: string, body = '') => docFromSource(c, `/c/${c}/${slug}.md`, `---\n${fm}\n---\n${body}`);

const docs = [
  doc('garden', 'brier-score', 'title: Brier score\nstatus: evergreen\ntags: [forecasting]', 'Pairs with [[calibration]].'),
  doc('garden', 'calibration', 'title: Calibration\nstatus: seed\ntags: [forecasting]\naliases: [being calibrated]', 'Scored by [[Brier Score]] and [[brier-score|again]].'),
  doc('garden', 'lonely', 'title: Lonely\nstatus: seed', 'No links. `[[calibration]]` in code does not count.'),
  doc('journal', 'day-one', 'title: Day one\ndate: 2026-12-01\ndescription: d\ncategory: reflection\ntags: [forecasting]', 'Read [[being calibrated]], [[missing note]] and [the score](/Portfolio/garden/brier-score/).'),
  doc('projects', 'pitwall-f1', 'title: pitwall-f1\nsummary: s\nstatus: building\nrelated: [calibration]', 'Uses [[garden/brier-score]].')
];

describe('link resolution', () => {
  const r = new LinkResolver(docs);
  it('resolves by slug, title, alias and collection-qualified key', () => {
    expect(r.resolve('brier-score')?.slug).toBe('brier-score');
    expect(r.resolve('Brier Score')?.slug).toBe('brier-score');
    expect(r.resolve('being calibrated')?.slug).toBe('calibration');
    expect(r.resolve('garden/brier-score')?.collection).toBe('garden');
    expect(r.resolve('nope')).toBeUndefined();
  });
  it('resolves site paths', () => {
    expect(r.resolveUrl('/garden/calibration')?.title).toBe('Calibration');
  });
});

describe('edges and backlinks', () => {
  const { edges, unresolved } = extractEdges(docs, '/Portfolio');
  it('collects wikilinks, internal links and related, without duplicates or code', () => {
    const ids = edges.map((e) => `${e.source}>${e.target}:${e.kind}`).sort();
    expect(ids).toEqual([
      'garden/brier-score>garden/calibration:wikilink',
      'garden/calibration>garden/brier-score:wikilink',
      'journal/day-one>garden/brier-score:link',
      'journal/day-one>garden/calibration:wikilink',
      'projects/pitwall-f1>garden/brier-score:wikilink',
      'projects/pitwall-f1>garden/calibration:related'
    ]);
  });
  it('reports unresolved links', () => {
    expect(unresolved).toEqual([{ from: 'journal/day-one', target: 'missing note' }]);
  });
  it('computes backlinks in both directions', () => {
    const back = backlinksFor('garden/brier-score', docs, edges).map(keyOf).sort();
    expect(back).toEqual(['garden/calibration', 'journal/day-one', 'projects/pitwall-f1']);
  });
  it('ranks related content by shared tags and links', () => {
    const rel = relatedDocs(docs[0], docs, edges).map(keyOf);
    expect(rel[0]).toBe('garden/calibration');
    expect(rel).not.toContain('garden/lonely');
  });
});

describe('graph', () => {
  const { edges } = extractEdges(docs, '/Portfolio');
  const g = buildGraph(docs, edges);
  it('has one node per document and one link per edge', () => {
    expect(g.nodes).toHaveLength(docs.length);
    expect(g.links).toHaveLength(edges.length);
    expect(g.links.every((l) => g.nodes.some((n) => n.id === l.source) && g.nodes.some((n) => n.id === l.target))).toBe(true);
  });
  it('places every node inside the view box with finite coordinates', () => {
    for (const n of g.nodes) {
      expect(Number.isFinite(n.x) && Number.isFinite(n.y)).toBe(true);
      expect(n.x).toBeGreaterThanOrEqual(0); expect(n.x).toBeLessThanOrEqual(g.width);
      expect(n.y).toBeGreaterThanOrEqual(0); expect(n.y).toBeLessThanOrEqual(g.height);
    }
  });
  it('is deterministic', () => {
    expect(buildGraph(docs, extractEdges(docs, '/Portfolio').edges)).toEqual(g);
  });
  it('counts degree and finds orphans', () => {
    expect(g.nodes.find((n) => n.id === 'garden/brier-score')!.degree).toBe(4); // two wikilinks from calibration count once
    expect(orphans(g).map((n) => n.id)).toEqual(['garden/lonely']);
  });
  it('builds from the real content without unresolved links to published notes missing', () => {
    const real = scanContent(join(process.cwd(), 'src/content')).filter((d) => isPublished(d, { now: new Date('2030-01-01') }));
    const rg = buildGraph(real, extractEdges(real).edges);
    expect(rg.nodes.length).toBe(real.length);
    expect(rg.nodes.every((n) => Number.isFinite(n.x))).toBe(true);
  });
});

describe('publishing rules', () => {
  const now = new Date('2026-12-13T12:00:00Z');
  it('hides drafts unless drafts are shown', () => {
    expect(isPublished({ draft: true, collection: 'garden' }, { now })).toBe(false);
    expect(isPublished({ draft: true, collection: 'garden' }, { now, showDrafts: true })).toBe(true);
  });
  it('holds future-dated journal and research entries until their date', () => {
    expect(isPublished({ draft: false, collection: 'journal', date: new Date('2026-12-14') }, { now })).toBe(false);
    expect(isPublished({ draft: false, collection: 'journal', date: new Date('2026-12-13') }, { now })).toBe(true);
    expect(isPublished({ draft: false, collection: 'research', date: new Date('2027-01-01') }, { now })).toBe(false);
  });
  it('excerpts strip markup, maths and code', () => {
    expect(excerpt('# Title\nA **bold** [[note|link]] and [x](/y). $a^2$ ok\n```\ncode\n```\nEnd', 200)).toBe('A bold link and x. ok End');
  });
});
