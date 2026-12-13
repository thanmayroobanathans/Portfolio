# S Thanmay Rooba Nathan: notebook, garden and workshop

A personal website and knowledge base built with Astro. It combines four kinds of content:

- **Journal**: daily writing, with drafts, scheduled publishing, an archive, a calendar and RSS.
- **Garden**: Obsidian-style notes with `[[wikilinks]]`, automatic backlinks and maturity stages (seed, developing, evergreen).
- **Research**: investigations and experiments, with equations, code, diagrams and linked notes.
- **Projects**: everything I build, with live data from GitHub.

A knowledge graph is drawn from the real links between all four, and global search covers everything.

Live at **https://thanmayroobanathans.github.io/Portfolio/**

## Tech stack

| Area | Tools |
|---|---|
| Framework | [Astro](https://astro.build) with MDX and TypeScript |
| Content | Markdown collections validated with Zod; remark/rehype pipeline with wikilinks, KaTeX maths and HTML sanitising |
| Knowledge graph | d3-force, with d3 zoom, drag and selection |
| Search | [Pagefind](https://pagefind.app) static search index |
| Feeds and SEO | RSS and sitemap |
| Testing | Vitest (unit) and Playwright with axe-core (end-to-end and accessibility) |
| Hosting | GitHub Pages via GitHub Actions |

## Quick start

```sh
git clone https://github.com/thanmayroobanathans/Portfolio.git
cd Portfolio
npm ci
npm run dev            # http://localhost:4321/Portfolio/ (drafts visible)
```

Requires Node.js 22 or newer.

## Write something

```sh
npm run new:journal -- "What I learned about tyre heat"     # today's entry, with the daily template
npm run new:note -- "Heat equation"                          # a garden note
npm run new:research -- "Carcass temperature model"
npm run new:project -- "My new tool"
```

Each command creates a Markdown file with valid frontmatter. Journal, research and project files start as `draft: true`. Write, remove the draft line, commit and push: the site rebuilds and publishes in about two minutes. See [docs/CONTENT.md](docs/CONTENT.md) for every field.

Link anything with double brackets: `[[Brier score]]`, `[[calibration|being calibrated]]`, `[[pitwall-f1]]`, `[[Monte Carlo race simulation#Why it works]]`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local server with drafts and future-dated entries visible |
| `npm run build` | Production build into `dist/`, then the Pagefind search index |
| `npm run preview` | Serve the production build (search works here, not in dev) |
| `npm run check` | TypeScript and Astro type check |
| `npm test` | Unit tests: content schemas, wikilinks, links, graph, GitHub, Markdown safety |
| `npm run test:e2e` | Playwright: pages, search, graph, accessibility (axe), broken links. Run after `npm run build` |
| `npm run test:all` | Everything above in order |

## Directory structure

```
src/
  site.config.mjs        Name, bio, links, GitHub username, journal template. Edit this first.
  content.config.ts      Content collections (validated with the schemas below)
  content/
    journal/             Daily entries: 2026-12-13-title.md
    garden/              Notes
    research/            Research entries, with their images beside them
    projects/            One file per project
  lib/
    schemas.ts           Frontmatter schemas and error messages
    wikilinks.ts         Wikilink and internal-link parsing
    content-index.ts     Link resolution, backlinks, related content, graph layout, publishing rules
    remark-wikilinks.ts  Turns [[links]] into real links while rendering Markdown
    rehype-safety.ts     Strips scripts, event handlers and unsafe URLs from rendered HTML
    github.ts            GitHub API: repositories, cache, rate limits, fallback, contribution calendar
    site-data.ts         Build-time data access for pages
  components/ layouts/ pages/ styles/
scripts/new.mjs          The new-content command
tests/unit/              Vitest
tests/e2e/               Playwright
docs/                    Architecture, content, deployment
.github/workflows/       Test, build and deploy to GitHub Pages; daily scheduled rebuild
```

## Configuration

Copy `.env.example` to `.env` for local builds. Everything is optional:

| Variable | Default | Purpose |
|---|---|---|
| `SITE_URL` | `https://thanmayroobanathans.github.io` | Canonical URLs, RSS, sitemap |
| `BASE_PATH` | `/Portfolio` | Path the site is served under. `/` on Vercel, Cloudflare Pages or a custom domain |
| `GITHUB_USERNAME` | `thanmayroobanathans` | Whose public repositories to show |
| `GITHUB_TOKEN` | none | Raises the API limit and enables the contribution calendar. Build-time only |
| `GITHUB_CACHE_HOURS` | `6` | How long fetched GitHub data is reused |
| `CONTACT_EMAIL` | none | Shows an email address on About and the home page |
| `SHOW_DRAFTS` | `false` | Include drafts and scheduled entries in a build |

## Deployment

The repository deploys itself to GitHub Pages with GitHub Actions on every push to `main`, and once a day at 06:00 IST to publish scheduled entries. One-time setup: **Settings → Pages → Source: GitHub Actions**. Vercel, Cloudflare Pages and custom domains are covered in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## More

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it fits together, and why
- [docs/CONTENT.md](docs/CONTENT.md): the Markdown schema for every content type
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): GitHub Pages, Vercel, Cloudflare Pages, custom domain
- [CONTRIBUTING.md](CONTRIBUTING.md)

## License

Code: MIT (see [LICENSE](LICENSE)). Writing in `src/content/`: © S Thanmay Rooba Nathan. To use another license, change `LICENSE` and `license` in `src/site.config.mjs`.
