import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getRepos, fetchRepos, getContributions, mergeProjects, normalizeRepo, GithubError } from '../../src/lib/github.ts';

const raw = (name: string, extra: any = {}) => ({ name, html_url: `https://github.com/u/${name}`, description: `about ${name}`, language: 'Python', stargazers_count: 3, forks_count: 1, topics: ['f1'], pushed_at: '2026-12-10T00:00:00Z', updated_at: '2026-12-10T00:00:00Z', fork: false, archived: false, homepage: '', ...extra });
const res = (status: number, body: any, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers });
const NOW = Date.parse('2026-12-13T12:00:00Z');

let dir: string, cacheFile: string, calls: { url: string; auth?: string }[];
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'gh-')); cacheFile = join(dir, 'github.json'); calls = []; });
const fake = (...responses: (Response | Error)[]) => (async (url: any, init: any) => {
  calls.push({ url: String(url), auth: init?.headers?.Authorization });
  const r = responses.shift();
  if (!r) throw new Error('unexpected call');
  if (r instanceof Error) throw r;
  return r;
}) as typeof fetch;

describe('fetching repositories', () => {
  it('normalises GitHub data', () => {
    const r = normalizeRepo(raw('pitwall', { homepage: '' }));
    expect(r).toMatchObject({ name: 'pitwall', stars: 3, language: 'Python', homepage: null, topics: ['f1'] });
  });
  it('fetches live, sends the token only when set, and writes the cache', async () => {
    const out = await getRepos({ username: 'u', token: 't0k', cacheFile, fetchImpl: fake(res(200, [raw('a'), raw('b')])), now: () => NOW });
    expect(out.status).toBe('live');
    expect(out.repos.map((r) => r.name)).toEqual(['a', 'b']);
    expect(calls[0].url).toContain('/users/u/repos?per_page=100');
    expect(calls[0].auth).toBe('Bearer t0k');
    expect(JSON.parse(readFileSync(cacheFile, 'utf8')).repos).toHaveLength(2);
  });
  it('uses a fresh cache without calling GitHub', async () => {
    writeFileSync(cacheFile, JSON.stringify({ username: 'u', fetchedAt: new Date(NOW - 3600_000).toISOString(), repos: [normalizeRepo(raw('cached'))] }));
    const out = await getRepos({ username: 'u', cacheFile, cacheHours: 6, fetchImpl: fake(), now: () => NOW });
    expect(out.status).toBe('cached');
    expect(calls).toHaveLength(0);
  });
  it('falls back to a stale cache when rate limited', async () => {
    writeFileSync(cacheFile, JSON.stringify({ username: 'u', fetchedAt: '2026-12-01T00:00:00Z', repos: [normalizeRepo(raw('old'))] }));
    const out = await getRepos({ username: 'u', cacheFile, fetchImpl: fake(res(403, { message: 'rate' }, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' })), now: () => NOW });
    expect(out.status).toBe('stale');
    expect(out.repos[0].name).toBe('old');
    expect(out.message).toMatch(/rate limit/);
  });
  it('reports unavailable when GitHub fails and there is no cache', async () => {
    const out = await getRepos({ username: 'u', cacheFile, fetchImpl: fake(new Error('offline')), now: () => NOW });
    expect(out).toMatchObject({ status: 'unavailable', repos: [] });
    expect(out.message).toMatch(/could not reach GitHub/);
    expect(existsSync(cacheFile)).toBe(false);
  });
  it('ignores a cache that belongs to another user', async () => {
    writeFileSync(cacheFile, JSON.stringify({ username: 'someone-else', fetchedAt: new Date(NOW).toISOString(), repos: [] }));
    const out = await getRepos({ username: 'u', cacheFile, fetchImpl: fake(res(200, [raw('mine')])), now: () => NOW });
    expect(out.status).toBe('live');
  });
  it('retries without the token when GitHub rejects it', async () => {
    const out = await fetchRepos({ username: 'u', token: 'bad', fetchImpl: fake(res(401, {}), res(200, [raw('a')])) });
    expect(out).toHaveLength(1);
    expect(calls[1].auth).toBeUndefined();
  });
  it('paginates past 100 repositories', async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => raw('r' + i));
    const out = await fetchRepos({ username: 'u', fetchImpl: fake(res(200, page1), res(200, [raw('last')])) });
    expect(out).toHaveLength(101);
    expect(calls[1].url).toContain('page=2');
  });
  it('rejects invalid usernames before calling GitHub', async () => {
    await expect(fetchRepos({ username: '../evil', fetchImpl: fake() })).rejects.toBeInstanceOf(GithubError);
    expect(calls).toHaveLength(0);
  });
  it('reports a missing user clearly', async () => {
    await expect(fetchRepos({ username: 'ghost', fetchImpl: fake(res(404, {})) })).rejects.toThrow(/not found/);
  });
});

describe('contribution calendar', () => {
  it('is skipped without a token', async () => {
    expect(await getContributions({ username: 'u', fetchImpl: fake() })).toBeNull();
    expect(calls).toHaveLength(0);
  });
  it('maps GraphQL levels', async () => {
    const body = { data: { user: { contributionsCollection: { contributionCalendar: { totalContributions: 5, weeks: [{ contributionDays: [{ date: '2026-12-01', contributionCount: 5, contributionLevel: 'FOURTH_QUARTILE' }] }] } } } } };
    const cal = await getContributions({ username: 'u', token: 't', fetchImpl: fake(res(200, body)) });
    expect(cal).toEqual({ total: 5, weeks: [[{ date: '2026-12-01', count: 5, level: 4 }]] });
  });
});

describe('merging projects with repositories', () => {
  const repos = [raw('formula-1-prediction'), raw('secret'), raw('new-thing'), raw('forked', { fork: true }), raw('Portfolio')].map(normalizeRepo);
  const projects = [{ slug: 'pitwall-f1', repo: 'Formula-1-Prediction' }, { slug: 'hidden', repo: 'secret', private: true }, { slug: 'offline' }];
  const { enriched, unlisted } = mergeProjects(projects, repos, ['portfolio']);
  it('attaches repository data case-insensitively, never to private projects', () => {
    expect(enriched[0].repo?.name).toBe('formula-1-prediction');
    expect(enriched[1].repo).toBeUndefined();
    expect(enriched[2].repo).toBeUndefined();
  });
  it('lists other public repositories, skipping forks and excluded names', () => {
    expect(unlisted.map((r) => r.name)).toEqual(['new-thing']);
  });
});
