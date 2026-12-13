import type { Page } from '@playwright/test';
export const BASE = (process.env.BASE_PATH ?? '/Portfolio').replace(/\/$/, '');
export const u = (p = '/') => BASE + p;
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.googleapis|ERR_TUNNEL|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  return errors;
}
