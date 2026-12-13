// Build-time data access for pages. Everything is computed once per build and memoised.
import { getCollection, type CollectionEntry } from 'astro:content';
import { join } from 'node:path';
import readingTime from 'reading-time';
import { site, withBase } from '../site.config.mjs';
import { scanContent, isPublished, showDraftsFromEnv, extractEdges, buildGraph, backlinksFor, relatedDocs, keyOf, type Doc, type Edge, type Graph } from './content-index.ts';
import { getRepos, getContributions, mergeProjects, type RepoResult, type Calendar } from './github.ts';
import type { Collection } from './schemas.ts';

export type Entry<C extends Collection> = CollectionEntry<C>;
export const drafts = () => showDraftsFromEnv();

const dateOf = (e: any): number => (e.data.date ?? e.data.tended ?? e.data.planted)?.getTime?.() ?? 0;

export async function published<C extends Collection>(c: C): Promise<Entry<C>[]> {
  const show = drafts();
  const list = (await getCollection(c, (e: any) => isPublished({ draft: e.data.draft, date: e.data.date, collection: c }, { showDrafts: show }))) as Entry<C>[];
  if (c === 'projects') return list.sort((a: any, b: any) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
  if (c === 'garden') return list.sort((a: any, b: any) => a.data.title.localeCompare(b.data.title));
  return list.sort((a, b) => dateOf(b) - dateOf(a));
}

let idx: { docs: Doc[]; edges: Edge[]; graph: Graph; unresolved: { from: string; target: string }[] } | null = null;
export function contentIndex() {
  if (idx && !import.meta.env.DEV) return idx;
  const show = drafts();
  const docs = scanContent(join(process.cwd(), 'src/content')).filter((d) => isPublished(d, { showDrafts: show }));
  const { edges, unresolved } = extractEdges(docs, site.base);
  idx = { docs, edges, unresolved, graph: buildGraph(docs, edges) };
  return idx;
}

export function linksFor(collection: Collection, slug: string) {
  const { docs, edges } = contentIndex();
  const me = docs.find((d) => d.collection === collection && d.slug === slug);
  if (!me) return { backlinks: [], related: [] };
  return { backlinks: backlinksFor(keyOf(me), docs, edges), related: relatedDocs(me, docs, edges) };
}

export const href = (collection: Collection, slug: string) => withBase(`/${collection}/${slug}/`);
export const minutes = (body = '') => Math.max(1, Math.round(readingTime(body).minutes));

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: site.timezone, ...o });
export const fmtDate = (d?: Date) => (d ? fmt({ day: 'numeric', month: 'long', year: 'numeric' }).format(d) : '');
export const fmtShort = (d?: Date) => (d ? fmt({ day: '2-digit', month: 'short', year: 'numeric' }).format(d) : '');
export const isoDay = (d: Date) => fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('/').reverse().join('-');

let gh: Promise<{ repos: RepoResult; calendar: Calendar | null }> | null = null;
export function github() {
  gh ??= (async () => {
    const o = {
      username: site.github.username,
      token: process.env.GITHUB_TOKEN || undefined,
      cacheFile: join(process.cwd(), '.cache/github.json'),
      cacheHours: Number(process.env.GITHUB_CACHE_HOURS ?? site.github.cacheHours)
    };
    const [repos, calendar] = await Promise.all([getRepos(o), getContributions(o)]);
    if (repos.status !== 'live' && repos.status !== 'cached') console.warn(`[github] ${repos.status}: ${repos.message ?? ''}`);
    return { repos, calendar };
  })();
  return gh;
}

export async function projectsWithRepos() {
  const [projects, { repos }] = await Promise.all([published('projects'), github()]);
  const { enriched, unlisted } = mergeProjects(projects.map((p) => ({ ...p, slug: p.id, repo: p.data.repo, private: p.data.private })), repos.repos, site.github.exclude);
  return { enriched, unlisted, status: repos.status, fetchedAt: repos.fetchedAt, message: repos.message };
}

export const COLLECTION_LABEL: Record<Collection, string> = { journal: 'Journal', garden: 'Garden', research: 'Research', projects: 'Projects' };
