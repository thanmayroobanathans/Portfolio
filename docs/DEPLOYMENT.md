# Deployment

## GitHub Pages (current)

1. Push this repository to `github.com/thanmayroobanathans/Portfolio`.
2. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main`, or run the workflow by hand under **Actions → Test and deploy → Run workflow**.

The workflow in `.github/workflows/deploy.yml` type-checks, runs unit tests, builds, runs the Playwright, accessibility and broken-link tests, then deploys. A failing test stops the deploy, so a broken page never goes live. It also runs daily at 06:00 IST to publish scheduled entries and refresh GitHub data.

`BASE_PATH` must match the repository name exactly, including capitals (`/Portfolio`). If the repository is renamed, change `BASE_PATH` in the workflow.

Optional: set a repository variable `CONTACT_EMAIL` (**Settings → Secrets and variables → Actions → Variables**) to show an email address.

## Custom domain

1. Buy a domain and add a `CNAME` DNS record pointing to `thanmayroobanathans.github.io`.
2. **Settings → Pages → Custom domain**, enter it, tick **Enforce HTTPS** once the certificate is issued.
3. In the workflow, set `SITE_URL: https://your-domain` and `BASE_PATH: /`.

## Vercel

1. Import the repository at vercel.com.
2. Framework preset: Astro. Build command: `npm run build`. Output directory: `dist`.
3. Environment variables: `SITE_URL=https://your-project.vercel.app`, `BASE_PATH=/`, and optionally `GITHUB_TOKEN` (a fine-grained token with no permissions is enough for public data).
4. For the daily publish of scheduled entries, add a Deploy Hook (**Settings → Git → Deploy Hooks**) and call it from a scheduled GitHub Action or Vercel Cron.

## Cloudflare Pages

1. Create a Pages project from the repository.
2. Build command: `npm run build`. Output: `dist`. Set `NODE_VERSION=22`.
3. Environment variables as for Vercel, with `SITE_URL` set to the `*.pages.dev` address or your domain and `BASE_PATH=/`.
4. Use a Deploy Hook from a scheduled job for daily scheduled publishing.

## Reproducing locally from a fresh clone

```sh
git clone https://github.com/thanmayroobanathans/Portfolio.git && cd Portfolio
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview   # http://localhost:4321/Portfolio/
```
