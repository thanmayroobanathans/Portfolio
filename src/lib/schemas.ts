// Frontmatter schemas. Shared by Astro's content collections (build-time validation)
// and the unit tests (so a bad file fails `npm test` with the same message).
import { z } from 'zod/v4';

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be lowercase words joined by hyphens, like "tyre-thermal-model"');

const tag = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'tags must be lowercase words joined by hyphens, like "race-strategy"');

const date = z.coerce.date({ error: 'date must look like 2026-12-13' });

const common = {
  title: z.string({ error: 'title is required' }).min(1, 'title cannot be empty').max(120, 'keep the title under 120 characters'),
  description: z.string().max(220, 'keep the description under 220 characters; it is used for search results and link previews').optional(),
  slug: slug.optional(),
  tags: z.array(tag).default([]),
  draft: z.boolean().default(false),
  related: z.array(z.string()).default([]),
  coverAlt: z.string().optional(),
  // Marks sample content that ships with the template so it is easy to find and delete.
  example: z.boolean().default(false)
};

// `cover` is an image in Astro (optimised) and a path string in tests.
export function makeSchemas(cover: z.ZodType = z.string()) {
  const withCover = { ...common, cover: cover.optional() };
  const coverAltRule = (d: { cover?: unknown; coverAlt?: string }) => !d.cover || !!d.coverAlt;
  const coverAltMsg = { message: 'coverAlt is required when cover is set (describe the image for screen readers)', path: ['coverAlt'] };

  const needs = (field: 'description' | 'summary'): [(d: any) => boolean, { message: string; path: PropertyKey[] }] => [
    (d: any) => d.draft || d[field].trim().length > 0,
    { message: `${field} is required before publishing (it may stay empty while draft: true)`, path: [field] }
  ];

  const journal = z
    .object({
      ...withCover,
      description: z.string().max(220).default(''),
      date,
      updated: date.optional(),
      category: z.enum(['essay', 'technical', 'reflection', 'devlog', 'research-note', 'learning'], {
        error: 'category must be one of: essay, technical, reflection, devlog, research-note, learning'
      })
    })
    .refine(coverAltRule, coverAltMsg)
    .refine(...needs('description'));

  const garden = z
    .object({
      ...withCover,
      status: z.enum(['seed', 'developing', 'evergreen'], { error: 'status must be seed, developing or evergreen' }),
      planted: date.optional(),
      tended: date.optional(),
      aliases: z.array(z.string()).default([])
    })
    .refine(coverAltRule, coverAltMsg);

  const research = z
    .object({
      ...withCover,
      description: z.string().max(220).default(''),
      date,
      updated: date.optional(),
      category: z.enum(['investigation', 'experiment', 'ai-ml', 'mechanical', 'simulation', 'architecture', 'discovery', 'log'], {
        error: 'category must be one of: investigation, experiment, ai-ml, mechanical, simulation, architecture, discovery, log'
      }),
      status: z.enum(['ongoing', 'concluded', 'paused']).default('ongoing')
    })
    .refine(coverAltRule, coverAltMsg)
    .refine(...needs('description'));

  const projects = z
    .object({
      ...withCover,
      summary: z.string().max(200).default(''),
      repo: z.string().regex(/^[\w.-]+$/, 'repo is the repository name only, like "formula-1-prediction"').optional(),
      private: z.boolean().default(false),
      status: z.enum(['building', 'shipped', 'paused', 'begun', 'archived'], {
        error: 'status must be building, shipped, paused, begun or archived'
      }),
      featured: z.boolean().default(false),
      order: z.number().int().default(100),
      stack: z.array(z.string()).default([]),
      live: z.url({ error: 'live must be a full URL starting with https://' }).optional(),
      features: z.array(z.string()).default([]),
      challenges: z.array(z.string()).default([]),
      roadmap: z.array(z.string()).default([]),
      screenshots: z.array(z.object({ src: z.string(), alt: z.string({ error: 'every screenshot needs alt text' }).min(1) })).default([])
    })
    .refine(coverAltRule, coverAltMsg)
    .refine(...needs('summary'));

  return { journal, garden, research, projects };
}

export const schemas = makeSchemas();
export type Collection = 'journal' | 'garden' | 'research' | 'projects';
export const COLLECTIONS: Collection[] = ['journal', 'garden', 'research', 'projects'];

export function formatIssues(file: string, error: z.ZodError): string {
  return error.issues.map((i) => `${file}: ${i.path.join('.') || '(frontmatter)'}: ${i.message}`).join('\n');
}
