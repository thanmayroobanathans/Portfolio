import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BASE } from './helpers';

// Broken-link check over the built site: every internal href and src must exist in dist/.
const DIST = join(process.cwd(), 'dist');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('no broken internal links or assets in the build', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'runs once');
  const html = walk(DIST).filter((f) => f.endsWith('.html'));
  expect(html.length).toBeGreaterThan(20);
  const broken: string[] = [];
  for (const file of html) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/\s(?:href|src)="([^"#?]+)(?:[#?][^"]*)?"/g)) {
      const url = m[1];
      if (!url.startsWith(BASE + '/')) continue;
      const rel = decodeURIComponent(url.slice(BASE.length));
      const target = join(DIST, rel);
      const ok = existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));
      if (!ok) broken.push(`${file.replace(DIST, '')} -> ${url}`);
    }
  }
  expect(broken).toEqual([]);
});
