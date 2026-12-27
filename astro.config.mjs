import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Enable Keystatic visual admin UI locally during `npm run dev`,
// and exclude it during `npm run build` so GitHub Pages gets a 100% pure static site!
const isBuild = process.argv.includes('build');

export default defineConfig({
  site: 'https://dogs1r.github.io',
  integrations: [
    mdx(),
    sitemap(),
    react(),
    ...(isBuild ? [] : [keystatic()]),
  ],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      exclude: ['@keystatic/astro/api', 'astro:env/server'],
    },
  },
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [
      [
        rehypeKatex,
        {
          strict: false,
          trust: true,
        },
      ],
    ],
    shikiConfig: {
      themes: {
        light: 'vitesse-light',
        dark: 'vitesse-dark',
      },
      defaultColor: false,
      wrap: false,
    },
  },
});
