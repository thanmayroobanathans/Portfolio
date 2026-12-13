import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { schemas, COLLECTIONS, formatIssues } from '../../src/lib/schemas.ts';
import { scanContent, splitFrontmatter, idFromFile } from '../../src/lib/content-index.ts';

const root = join(process.cwd(), 'src/content');

describe('content schemas', () => {
  it('every content file in the repository is valid', () => {
    const problems: string[] = [];
    for (const d of scanContent(root)) {
      const { data } = splitFrontmatter(readFileSync(d.file, 'utf8'));
      const r = schemas[d.collection].safeParse(data);
      if (!r.success) problems.push(formatIssues(d.file.replace(root, ''), r.error));
    }
    expect(problems.join('\n')).toBe('');
  });

  it('slugs are unique within each collection', () => {
    for (const c of COLLECTIONS) {
      const ids = scanContent(root, [c]).map((d) => d.slug);
      expect(new Set(ids).size, `duplicate slug in ${c}`).toBe(ids.length);
    }
  });

  it('allows an empty description only while the entry is a draft', () => {
    const base = { title: 'T', date: '2026-12-13', category: 'essay' };
    expect(schemas.journal.safeParse({ ...base, draft: true }).success).toBe(true);
    const r = schemas.journal.safeParse(base);
    expect(r.success).toBe(false);
    expect(formatIssues('x', r.error!)).toContain('description is required before publishing');
  });

  it('accepts every file the new-content script creates', async () => {
    const { execFileSync } = await import('node:child_process');
    const { rmSync, readFileSync: rf } = await import('node:fs');
    for (const [kind, c] of [['journal', 'journal'], ['garden', 'garden'], ['research', 'research'], ['projects', 'projects']] as const) {
      const out = execFileSync('node', ['scripts/new.mjs', kind, 'Schema check temp', '--date', '2026-01-02']).toString();
      const file = out.match(/Created (\S+)/)![1];
      try {
        const r = schemas[c].safeParse(splitFrontmatter(rf(file, 'utf8')).data);
        expect(r.success, r.success ? '' : formatIssues(file, r.error)).toBe(true);
      } finally { rmSync(file); }
    }
  });

  it('rejects a journal entry without a date or category, with readable messages', () => {
    const r = schemas.journal.safeParse({ title: 'Hello', description: 'x' });
    expect(r.success).toBe(false);
    const msg = formatIssues('journal/hello.md', r.error!);
    expect(msg).toContain('journal/hello.md: date');
    expect(msg).toContain('category must be one of');
  });

  it('rejects bad tags, bad slugs and an unknown garden status', () => {
    const r = schemas.garden.safeParse({ title: 'Note', status: 'sprout', tags: ['Race Strategy'], slug: 'Bad Slug' });
    expect(r.success).toBe(false);
    const msg = formatIssues('garden/note.md', r.error!);
    expect(msg).toMatch(/status must be seed, developing or evergreen/);
    expect(msg).toMatch(/tags must be lowercase/);
    expect(msg).toMatch(/slug must be lowercase/);
  });

  it('requires alt text when a cover image is set', () => {
    const r = schemas.journal.safeParse({ title: 'T', description: 'd', date: '2026-12-13', category: 'essay', cover: './a.jpg' });
    expect(r.success).toBe(false);
    expect(formatIssues('x', r.error!)).toContain('coverAlt is required');
  });

  it('validates project URLs and screenshot alt text', () => {
    const bad = schemas.projects.safeParse({ title: 'P', summary: 's', status: 'shipped', live: 'not a url', screenshots: [{ src: '/a.png', alt: '' }] });
    expect(bad.success).toBe(false);
    const good = schemas.projects.safeParse({ title: 'P', summary: 's', status: 'shipped', live: 'https://example.com', repo: 'my-repo' });
    expect(good.success).toBe(true);
    expect(good.data!.featured).toBe(false);
  });

  it('derives ids from the slug field or the file name, dropping a date prefix', () => {
    expect(idFromFile('/x/journal/2026-12-13-first-day.md', {})).toBe('first-day');
    expect(idFromFile('/x/garden/Brier-Score.md', {})).toBe('brier-score');
    expect(idFromFile('/x/garden/whatever.md', { slug: 'chosen' })).toBe('chosen');
  });
});
