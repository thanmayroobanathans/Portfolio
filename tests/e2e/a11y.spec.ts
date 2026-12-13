import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { u } from './helpers';

const pages = ['/', '/journal/', '/journal/how-this-notebook-works/', '/journal/calendar/', '/garden/', '/garden/brier-score/', '/research/race-win-probability-by-simulation/', '/projects/', '/projects/pitwall-f1/', '/graph/', '/about/', '/tags/forecasting/'];

for (const scheme of ['light', 'dark'] as const) {
  for (const p of pages) {
    test(`${p} has no WCAG A/AA violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(u(p));
      const r = await new AxeBuilder({ page: page as any }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
    });
  }
}

test('keyboard users can skip to content and see focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard test');
  await page.goto(u('/'));
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});
