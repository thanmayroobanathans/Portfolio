// GitHub integration. Runs only at build time on the server: the token (optional) is read
// from the environment and never reaches the browser.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export interface Repo {
  name: string;
  description: string | null;
  url: string;
  homepage: string | null;
  language: string | null;
  stars: number;
  forks: number;
  topics: string[];
  pushedAt: string;
  updatedAt: string;
  fork: boolean;
  archived: boolean;
}

export type Freshness = 'live' | 'cached' | 'stale' | 'unavailable';
export interface RepoResult { status: Freshness; fetchedAt: string | null; repos: Repo[]; message?: string }

export interface GithubOptions {
  username: string;
  token?: string;
  cacheFile?: string;
  cacheHours?: number;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export class GithubError extends Error {
  constructor(message: string, public kind: 'rate-limit' | 'not-found' | 'http' | 'network') { super(message); }
}

const API = 'https://api.github.com';

export function normalizeRepo(r: any): Repo {
  return {
    name: String(r.name),
    description: r.description ?? null,
    url: String(r.html_url),
    homepage: r.homepage || null,
    language: r.language ?? null,
    stars: Number(r.stargazers_count ?? 0),
    forks: Number(r.forks_count ?? 0),
    topics: Array.isArray(r.topics) ? r.topics.map(String) : [],
    pushedAt: String(r.pushed_at ?? r.updated_at ?? ''),
    updatedAt: String(r.updated_at ?? ''),
    fork: !!r.fork,
    archived: !!r.archived
  };
}

function headers(token?: string): Record<string, string> {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'thanmay-site-build' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export async function fetchRepos(o: GithubOptions): Promise<Repo[]> {
  const f = o.fetchImpl ?? fetch;
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(o.username)) throw new GithubError(`"${o.username}" is not a valid GitHub username`, 'not-found');
  const repos: Repo[] = [];
  for (let page = 1; page <= 5; page++) {
    let res: Response;
    try {
      res = await f(`${API}/users/${o.username}/repos?per_page=100&page=${page}&sort=pushed&type=owner`, { headers: headers(o.token) });
    } catch (e: any) {
      throw new GithubError(`could not reach GitHub: ${e?.message ?? e}`, 'network');
    }
    if (res.status === 401 && o.token) return fetchRepos({ ...o, token: undefined });
    if (res.status === 404) throw new GithubError(`GitHub user "${o.username}" was not found`, 'not-found');
    if ((res.status === 403 || res.status === 429) && (res.headers.get('x-ratelimit-remaining') === '0' || res.status === 429)) {
      const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
      throw new GithubError(`GitHub rate limit reached${reset ? `, resets ${new Date(reset).toISOString()}` : ''}. Set GITHUB_TOKEN for a higher limit.`, 'rate-limit');
    }
    if (!res.ok) throw new GithubError(`GitHub answered ${res.status}`, 'http');
    const data = await res.json();
    if (!Array.isArray(data)) throw new GithubError('GitHub returned an unexpected response', 'http');
    repos.push(...data.map(normalizeRepo));
    if (data.length < 100) break;
  }
  return repos;
}

interface CacheShape { username: string; fetchedAt: string; repos: Repo[] }

function readCache(file?: string): CacheShape | null {
  if (!file) return null;
  try { const c = JSON.parse(readFileSync(file, 'utf8')); return Array.isArray(c.repos) ? c : null; } catch { return null; }
}
function writeCache(file: string | undefined, c: CacheShape) {
  if (!file) return;
  try { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(c, null, 2)); } catch { /* read-only FS: skip caching */ }
}

/** Fresh cache → live fetch → stale cache → unavailable. Never throws. */
export async function getRepos(o: GithubOptions): Promise<RepoResult> {
  const now = (o.now ?? Date.now)();
  const ttl = (o.cacheHours ?? 6) * 3600_000;
  const cached = readCache(o.cacheFile);
  const usable = cached && cached.username.toLowerCase() === o.username.toLowerCase() ? cached : null;
  if (usable && now - Date.parse(usable.fetchedAt) < ttl) return { status: 'cached', fetchedAt: usable.fetchedAt, repos: usable.repos };
  try {
    const repos = await fetchRepos(o);
    const fetchedAt = new Date(now).toISOString();
    writeCache(o.cacheFile, { username: o.username, fetchedAt, repos });
    return { status: 'live', fetchedAt, repos };
  } catch (e: any) {
    const message = e instanceof GithubError ? e.message : String(e);
    if (usable) return { status: 'stale', fetchedAt: usable.fetchedAt, repos: usable.repos, message };
    return { status: 'unavailable', fetchedAt: null, repos: [], message };
  }
}

// ---------- contribution calendar (needs a token: GitHub only exposes it over GraphQL) ----------

export interface ContributionDay { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }
export interface Calendar { total: number; weeks: ContributionDay[][] }

const LEVELS: Record<string, ContributionDay['level']> = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

export async function getContributions(o: GithubOptions): Promise<Calendar | null> {
  if (!o.token) return null;
  const f = o.fetchImpl ?? fetch;
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
  try {
    const res = await f(`${API}/graphql`, { method: 'POST', headers: { ...headers(o.token), 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables: { login: o.username } }) });
    if (!res.ok) return null;
    const j = await res.json();
    const cal = j?.data?.user?.contributionsCollection?.contributionCalendar;
    if (!cal) return null;
    return {
      total: cal.totalContributions,
      weeks: cal.weeks.map((w: any) => w.contributionDays.map((d: any) => ({ date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 })))
    };
  } catch { return null; }
}

// ---------- combining hand-written project pages with live repository data ----------

export interface ProjectLike { slug: string; repo?: string; private?: boolean }
export interface Enriched<P> { project: P; repo?: Repo }

export function mergeProjects<P extends ProjectLike>(projects: P[], repos: Repo[], exclude: string[] = []) {
  const byName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const skip = new Set(exclude.map((x) => x.toLowerCase()));
  const used = new Set<string>();
  const enriched: Enriched<P>[] = projects.map((p) => {
    const r = p.repo && !p.private ? byName.get(p.repo.toLowerCase()) : undefined;
    if (p.repo) used.add(p.repo.toLowerCase());
    return { project: p, repo: r };
  });
  // Public repositories without a page yet: listed with only what GitHub says about them.
  const unlisted = repos
    .filter((r) => !r.fork && !used.has(r.name.toLowerCase()) && !skip.has(r.name.toLowerCase()))
    .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
  return { enriched, unlisted };
}
