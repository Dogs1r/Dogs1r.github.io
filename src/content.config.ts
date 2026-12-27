import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    lang: z.enum(['en', 'zh']).default('en'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    pinned: z.boolean().default(false),
    math: z.boolean().default(false),
    readingTime: z.string().optional(),
    repo: z.string().optional(),
    attachments: z
      .array(
        z.object({
          label: z.string(),
          file: z.string(),
        })
      )
      .default([]),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    category: z.enum(['AI & Research', 'Systems & Tools', 'Open Source', 'Web & Creative']),
    year: z.string(),
    lang: z.enum(['en', 'zh']).default('en'),
    featured: z.boolean().default(false),
    order: z.number().default(99),
    tags: z.array(z.string()).default([]),
    metrics: z.string().optional(),
    github: z.string().optional(),
    demo: z.string().optional(),
    paper: z.string().optional(),
  }),
});

export const collections = { blog, projects };
