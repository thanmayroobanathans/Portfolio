import { test, expect } from '@playwright/test';
import { u, trackErrors } from './helpers';

const pages = ['/', '/journal/', '/journal/archive/', '/journal/calendar/', '/garden/', '/research/', '/projects/', '/projects/pitwall-f1/', '/graph/', '/about/', '/tags/', '/search/', '/garden/brier-score/', '/research/race-win-probability-by-simulation/'];

for (const p of pages) {
  test(`${p} renders without script errors and has one h1`, async ({ page }) => {
    const errors = trackErrors(page);
    const res = await page.goto(u(p));
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /^https:\/\//);
    expect(errors).toEqual([]);
  });
}

test('main navigation reaches every section and marks the current one', async ({ page }) => {
  await page.goto(u('/'));
  for (const name of ['Journal', 'Garden', 'Research', 'Projects', 'Graph', 'About']) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
  }
});

test('wikilinks navigate, and the target shows the backlink', async ({ page }) => {
  await page.goto(u('/journal/how-this-notebook-works/'));
  await page.locator('.prose a.wikilink', { hasText: 'Monte Carlo race simulation' }).click();
  await expect(page).toHaveURL(/\/garden\/monte-carlo-race-simulation\/$/);
  await expect(page.locator('.after')).toContainText('How this notebook works');
  await expect(page.locator('.prose .wikilink-missing')).toContainText('variance reduction');
});

test('drafts and future-dated entries are not published', async ({ page }) => {
  for (const p of ['/journal/draft-example/', '/journal/scheduled-example/']) {
    const res = await page.goto(u(p));
    expect(res?.status()).toBe(404);
  }
  await page.goto(u('/journal/'));
  await expect(page.locator('main')).not.toContainText('A scheduled entry');
  await expect(page.locator('main')).not.toContainText('A draft entry');
});

test('journal article has reading time, contents, share links and RSS discovery', async ({ page }) => {
  await page.goto(u('/journal/how-this-notebook-works/'));
  await expect(page.locator('.head')).toContainText('min read');
  await expect(page.getByRole('navigation', { name: 'On this page' }).getByRole('link')).toHaveCount(5);
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', /linkedin\.com.*how-this-notebook-works/);
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveCount(1);
});

test('research renders maths, code and the diagram', async ({ page }) => {
  await page.goto(u('/research/race-win-probability-by-simulation/'));
  await expect(page.locator('.katex-display').first()).toBeVisible();
  await expect(page.locator('pre.astro-code')).toContainText('def win_probability');
  await expect(page.getByRole('img', { name: /Simulation loop/ })).toBeVisible();
});

test('theme toggle switches and persists', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(u('/'));
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('garden filter shows one stage at a time', async ({ page }) => {
  await page.goto(u('/garden/'));
  const all = await page.locator('#notes li:visible').count();
  await page.getByRole('button', { name: /Evergreen/ }).click();
  const ever = await page.locator('#notes li:visible').count();
  expect(ever).toBeGreaterThan(0);
  expect(ever).toBeLessThan(all);
  await expect(page.locator('#notes li:visible').first()).toHaveAttribute('data-s', 'evergreen');
});

test('projects can be filtered by topic', async ({ page }) => {
  await page.goto(u('/projects/'));
  await page.getByRole('group', { name: 'Filter projects by topic' }).getByRole('button', { name: 'racing', exact: true }).click();
  await expect(page.locator('#count')).toContainText('in racing');
  await expect(page.locator('#all .pr:visible')).toHaveCount(1);
  await expect(page.locator('#all .pr:visible')).toContainText('pitwall-f1');
});

test('unknown pages get the 404 page', async ({ page }) => {
  const res = await page.goto(u('/no/such/page/'));
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('isn’t here');
});

test('feeds and machine files exist', async ({ request }) => {
  const rss = await request.get(u('/rss.xml'));
  expect(rss.ok()).toBe(true);
  expect(await rss.text()).toContain('<title>How this notebook works</title>');
  const robots = await (await request.get(u('/robots.txt'))).text();
  expect(robots).toMatch(/Sitemap: https:\/\/.+sitemap-index\.xml/);
  expect((await request.get(u('/sitemap-index.xml'))).ok()).toBe(true);
  const graph = await (await request.get(u('/graph.json'))).json();
  expect(graph.nodes.length).toBeGreaterThan(10);
});
