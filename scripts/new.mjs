#!/usr/bin/env node
// Creates a new Markdown file with valid frontmatter.
//   npm run new:journal -- "What I learned about tyres"
//   npm run new:note -- "Heat equation"
//   npm run new:research -- "Tyre carcass model" --date 2026-12-20
//   npm run new:project -- "My new tool"
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { site } from '../src/site.config.mjs';

const [kind, ...rest] = process.argv.slice(2);
const dateFlag = rest.indexOf('--date');
const date = dateFlag >= 0 ? rest.splice(dateFlag, 2)[1] : new Intl.DateTimeFormat('en-CA', { timeZone: site.timezone }).format(new Date());
const title = rest.join(' ').trim() || (kind === 'journal' ? `Notes for ${date}` : '');
if (!['journal', 'garden', 'research', 'projects'].includes(kind) || !title) {
  console.error('Usage: npm run new:journal|new:note|new:research|new:project -- "Title" [--date YYYY-MM-DD]');
  process.exit(1);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { console.error(`--date must look like 2026-12-13, got "${date}"`); process.exit(1); }
const slug = title.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 70);
const q = (s) => JSON.stringify(s);

const templates = {
  journal: () => [`---\ntitle: ${q(title)}\ndescription: ""\ndate: ${date}\ncategory: reflection # essay | technical | reflection | devlog | research-note | learning\ntags: []\ndraft: true\n---\n`, ...site.journalTemplate.map((h) => `## ${h}\n\n`)].join('\n'),
  garden: () => `---\ntitle: ${q(title)}\nstatus: seed # seed | developing | evergreen\nplanted: ${date}\ntags: []\naliases: []\n---\n\nWrite the idea in a few sentences. Link related notes with [[double brackets]].\n`,
  research: () => `---\ntitle: ${q(title)}\ndescription: ""\ndate: ${date}\ncategory: investigation # investigation | experiment | ai-ml | mechanical | simulation | architecture | discovery | log\nstatus: ongoing # ongoing | concluded | paused\ntags: []\ndraft: true\n---\n\n**Question.**\n\n## Method\n\n## Results\n\n## What is still unknown\n\n## References\n`,
  projects: () => `---\ntitle: ${q(title)}\nsummary: ""\n# repo: repository-name-on-github\nstatus: building # building | shipped | paused | begun | archived\nfeatured: false\ndraft: true\nstack: []\ntags: []\nfeatures: []\nchallenges: []\nroadmap: []\n---\n\n## Why it exists\n\n## How it works\n`
};

const dir = join(process.cwd(), 'src/content', kind);
mkdirSync(dir, { recursive: true });
const file = join(dir, `${kind === 'journal' ? date + '-' : ''}${slug}.md`);
if (existsSync(file)) { console.error(`Already exists: ${file}`); process.exit(1); }
writeFileSync(file, templates[kind]());
console.log(`Created ${file.replace(process.cwd() + '/', '')}`);
if (kind === 'journal' || kind === 'research') console.log('It starts as a draft: remove "draft: true" to publish.');
