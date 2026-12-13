# Architecture

## Principles

- **Static first.** Every page is HTML generated at build time. No server, no database, no runtime API calls.
- **Content is files.** Markdown in Git is the source of truth: write, commit, push.
- **One source for relationships.** Wikilinks, backlinks, related content and the graph all come from a single index built from the Markdown, so they can never disagree.
- **JavaScript only where it earns its place.** Theme toggle, search dialog, filters, share copy and graph zoom. Everything else, including the graph itself, works without it.
- **Honesty in data.** GitHub numbers come only from GitHub; when it is unreachable the page says so.

## Stack

| Piece | Choice | Why |
|---|---|---|
| Framework | Astro 7, static output | Zero JS by default, content collections with schema validation |
| Language | TypeScript (strict) | `npm run check` in CI |
| Markdown | `@astrojs/markdown-remark` (unified) | Astro 7's default Markdown engine does not run remark plugins; the unified processor is the supported way to add wikilinks, maths and the safety pass |
| MDX | `@astrojs/mdx` | Components inside writing when needed |
| Maths | remark-math + KaTeX | Rendered at build time, no client JS |
| Search | Pagefind | Static index built from the HTML; loads in chunks, so it stays fast on mobile |
| Graph | d3-force (layout at build), d3-zoom (client) | Real force layout, computed once, served as SVG |
| Styling | Plain CSS with custom properties | The design system is small enough that tokens in `global.css` plus scoped component styles are simpler than Tailwind and ship less CSS |
| Fonts | Newsreader, Mukta, IBM Plex Mono, self-hosted via Fontsource | No third-party font requests; Mukta also covers Devanagari |
| Tests | Vitest, Playwright, axe-core | Logic, real browser workflows, WCAG checks |
| Hosting | GitHub Pages via Actions (Vercel and Cloudflare Pages also supported) | Free, deploys on push, daily scheduled build |

## Build pipeline

```
src/content/**/*.md
   │
   ├─► content.config.ts ──► schemas.ts (zod)        validation, clear errors
   │
   ├─► content-index.ts  ──► scan files ─► published filter (drafts, scheduled)
   │                          ├─► LinkResolver (slug, title, alias, collection/slug, URL)
   │                          ├─► edges (wikilinks, internal links, related)
   │                          ├─► backlinks, related content
   │                          └─► graph (d3-force, fixed seed, 400 ticks) ─► SVG + /graph.json
   │
   └─► Markdown render: remark-math ─► remark-wikilinks ─► rehype-katex ─► rehype-safety ─► Shiki
                                            (uses the same LinkResolver)

github.ts ─► cache (.cache/github.json, 6 h) ─► live API ─► stale cache ─► "unavailable" notice
           └─► contribution calendar (GraphQL, only with a token)

astro build ─► dist/ ─► pagefind --site dist ─► dist/pagefind/
```

## Publishing rules

`isPublished()` in `content-index.ts` decides visibility in one place:

- `draft: true` is hidden in production builds.
- Journal and research entries dated in the future are hidden until that moment. The scheduled GitHub Action rebuilds daily at 06:00 IST, which publishes them.
- In `npm run dev`, or with `SHOW_DRAFTS=true`, everything shows, marked with a Draft label.

Links to hidden pages render as "not written yet" text, so a draft never leaks through a link.

## GitHub integration

Runs only at build time. Order of preference: fresh cache → live API → stale cache → a visible "GitHub could not be reached" notice with the hand-written project data. Rate limits (403/429 with `x-ratelimit-remaining: 0`) and a rejected token (401, retried without it) are handled. Usernames are validated before any request. The token is read from the environment and is never written into the output.

## Graph

Nodes are every published journal entry, note, research entry and project. Edges are wikilinks, internal Markdown links and `related` entries, de-duplicated per direction. Degree sets node size. The layout is deterministic (seeded), so the same content gives the same picture and the hero graph never jumps between builds. In the browser: zoom and pan (d3-zoom, with buttons for keyboard users), highlight by title or tag, filter by type, previews on hover and keyboard focus. Every node is a real link. Below it, the same graph as a list, for small screens and screen readers.

## Search

Pagefind indexes only content (`data-pagefind-body` on articles, projects, tag pages and About), with a `type` filter and tag filters. The dialog opens with `/` or Ctrl/⌘ K, supports arrow keys and Enter, closes with Esc, and escapes all result text except Pagefind's `<mark>` highlights.

## Security review

| Risk | Mitigation |
|---|---|
| API key exposure | `GITHUB_TOKEN` is build-time only, never in client code or output. CI uses the short-lived Actions token |
| XSS via Markdown | `rehype-safety` removes executable elements, `on*` attributes and `javascript:`/`vbscript:`/non-image `data:` URLs; tested in `tests/unit/markdown.test.ts` |
| XSS via GitHub data | Repository names, descriptions and topics are rendered through Astro's escaping |
| XSS via search | Results are escaped before insertion; only `<mark>` is restored |
| External links | `rel="noopener noreferrer"` on external links in content and share buttons |
| GitHub API abuse | Results cached for 6 hours, paginated with a hard stop at 500 repositories, username validated |
| Dependencies | `npm audit` clean at release; overrides pin patched `katex` and `css-what` |
| Untrusted MDX | MDX is treated as code: author-only |

## Extending later

Newsletter, paid research, consulting or products can be added as new pages or collections without changing this core. Nothing in the current build collects data, sets cookies or tracks visitors.
