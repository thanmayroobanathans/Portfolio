import { test, expect } from '@playwright/test';
import { u } from './helpers';

test('search opens with the keyboard, finds notes and opens a result', async ({ page, isMobile }) => {
  await page.goto(u('/'));
  if (isMobile) await page.getByRole('button', { name: /Search/ }).click();
  else await page.keyboard.press('/');
  const box = page.getByRole('searchbox', { name: 'Search' });
  await expect(box).toBeFocused();
  await box.fill('brier');
  await expect(page.locator('#results a').first()).toContainText('Brier score');
  await expect(page.locator('#search-status')).toContainText('for “brier”');
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/garden\/brier-score\/$/);
});

test('search covers projects and tags, and says when nothing matches', async ({ page }) => {
  await page.goto(u('/'));
  await page.getByRole('button', { name: /Search/ }).click();
  const box = page.getByRole('searchbox', { name: 'Search' });
  await box.fill('leonardo');
  await expect(page.locator('#results')).toContainText('DIVA');
  await box.fill('forecasting');
  await expect(page.locator('#results')).toContainText('Tag');
  await box.fill('zzqxv');
  await expect(page.locator('#search-status')).toContainText('Nothing found');
  await page.keyboard.press('Escape');
  await expect(page.locator('#search')).not.toBeVisible();
});

test('graph nodes are real links that open their page', async ({ page }) => {
  await page.goto(u('/graph/'));
  const node = page.locator('#g a.node[data-id="garden/calibration"]');
  await expect(node).toHaveCount(1);
  await node.locator('circle').click({ force: true });
  await expect(page).toHaveURL(/\/garden\/calibration\/$/);
});

test('graph highlights matches, filters collections and previews on focus', async ({ page }) => {
  await page.goto(u('/graph/'));
  await page.getByPlaceholder('Highlight by title or tag').fill('forecasting');
  await expect(page.locator('#gstatus')).toContainText(/\d+ match/);
  expect(await page.locator('#g a.node.hit').count()).toBeGreaterThan(1);
  await page.getByRole('checkbox', { name: 'Projects' }).uncheck();
  await expect(page.locator('#g a.node[data-c="projects"]').first()).toBeHidden();
  await page.locator('#g a.node[data-id="garden/brier-score"]').focus();
  await expect(page.locator('#tip')).toBeVisible();
  await expect(page.locator('#tip')).toContainText('Brier score');
});

test('every graph edge connects two nodes that exist', async ({ page }) => {
  await page.goto(u('/graph/'));
  const ok = await page.evaluate(() => {
    const ids = new Set([...document.querySelectorAll('#g a.node')].map((n) => (n as HTMLElement).dataset.id));
    return [...document.querySelectorAll('#g line')].every((l) => ids.has((l as HTMLElement).dataset.s) && ids.has((l as HTMLElement).dataset.t));
  });
  expect(ok).toBe(true);
});
