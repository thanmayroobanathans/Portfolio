# Writing content

All content is Markdown (`.md`) or MDX (`.mdx`) in `src/content/`. Frontmatter is checked on every build and by `npm test`. A mistake stops the build and names the file, the field and how to fix it, for example:

```
journal/2026-12-13-tyres.md: category: category must be one of: essay, technical, reflection, devlog, research-note, learning
```

Files whose names start with `_` are ignored, which is useful for notes to self.

## Fields every type shares

| Field | Required | Notes |
|---|---|---|
| `title` | yes | Under 120 characters |
| `slug` | no | Lowercase words joined by hyphens. Defaults to the file name (without a leading date) |
| `tags` | no | Lowercase words joined by hyphens: `[race-strategy, thermal]` |
| `draft` | no | `true` keeps it out of the public site. Drafts always show in `npm run dev` |
| `related` | no | Slugs or titles to link explicitly; drawn as dashed lines in the graph |
| `cover`, `coverAlt` | no | An image next to the file (`./photo.jpg`), optimised at build. `coverAlt` is required with `cover` |
| `example` | no | Marks the sample content that came with the site. Search for `example: true` to delete it all |

## Journal: `src/content/journal/YYYY-MM-DD-title.md`

| Field | Required | Notes |
|---|---|---|
| `date` | yes | `2026-12-13`. A future date schedules the entry: it appears on the first build after that day (the daily build runs at 06:00 IST) |
| `description` | yes to publish | One or two sentences, used in lists, search and link previews. May be empty while `draft: true` |
| `category` | yes | `essay`, `technical`, `reflection`, `devlog`, `research-note` or `learning`. Essays also appear under "Selected essays" on the home page |
| `updated` | no | Date of a meaningful revision |

`npm run new:journal` fills in the daily template from `journalTemplate` in `src/site.config.mjs` (What I explored, What I built, What I learned, What challenged my assumptions, What I will investigate next). Delete any heading that does not fit the day.

## Garden: `src/content/garden/title.md`

| Field | Required | Notes |
|---|---|---|
| `status` | yes | `seed`, `developing` or `evergreen` |
| `planted` | no | When the note was started |
| `tended` | no | When it was last meaningfully improved; drives "Recently tended" |
| `aliases` | no | Other names that wikilinks should match: `[race simulation, MC sim]` |
| `description` | no | Otherwise the first lines are used |

## Research: `src/content/research/title.md`

| Field | Required | Notes |
|---|---|---|
| `date` | yes | Future dates are scheduled, as in the journal |
| `description` | yes to publish | |
| `category` | yes | `investigation`, `experiment`, `ai-ml`, `mechanical`, `simulation`, `architecture`, `discovery` or `log` |
| `status` | no | `ongoing` (default), `concluded` or `paused` |

Equations: `$inline$` and `$$display$$` (KaTeX). Code blocks get syntax highlighting. Diagrams: put an SVG or image beside the file and use `![alt text](./diagram.svg)`.

## Projects: `src/content/projects/name.md`

| Field | Required | Notes |
|---|---|---|
| `summary` | yes to publish | One sentence |
| `status` | yes | `building`, `shipped`, `paused`, `begun` or `archived` |
| `repo` | no | Repository name on GitHub. Adds language, stars, last update, topics and a code link |
| `private` | no | `true` hides the code link and skips GitHub data |
| `live` | no | Full URL of a demo. Falls back to the repository's homepage |
| `featured` | no | Shown on the home page and at the top of Projects |
| `order` | no | Lower comes first (default 100) |
| `stack` | no | `[Python, Django]` |
| `features`, `challenges`, `roadmap` | no | Lists; each section appears only when it has items |
| `screenshots` | no | `[{ src: /screens/a.png, alt: "What the screen shows" }]`, files in `public/` |

The body is the story: why it exists, how it works, what was learned. Public repositories without a project file are still listed under "Also on GitHub" with what GitHub says about them. Repositories to hide entirely go in `github.exclude` in `src/site.config.mjs`.

Nothing on project pages is invented: stars, languages and dates come only from GitHub, and sections with no content are left out.

## Links

| You write | You get |
|---|---|
| `[[Brier score]]` | Link to the note titled, slugged or aliased "Brier score", in any collection (garden wins ties) |
| `[[garden/calibration]]` | Link to that exact collection and slug |
| `[[calibration\|being calibrated]]` | Custom link text |
| `[[monte-carlo-race-simulation#Why it works]]` | Link to a heading |
| `[[a note not written yet]]` | Grey text marked "Not written yet" until the note exists |
| `[text](/garden/calibration/)` | Ordinary links to site pages also count as graph edges and backlinks |

Backlinks, related content and the graph update automatically. Links inside code are ignored.

## Safety

Raw HTML in Markdown is allowed for layout, but `<script>`, `<iframe>`, `<style>`, forms, `on…` event attributes and `javascript:` or `data:` URLs are removed when the page is built. External links open normally and get `rel="noopener noreferrer"`. MDX files can run components and are trusted like code: only write MDX yourself.
