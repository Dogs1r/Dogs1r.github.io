# Personal Homepage Repository Guidelines (`Dogs1r.github.io`)

This repository (`C:\Data\git_repo\personal-homepage`) is the personal homepage and bilingual technical blog of **Dogsir (Baoji Wang)**, deployed as a pure static site to **https://dogs1r.github.io** via GitHub Actions.

## Tech Stack & Critical Constraints

- **Framework:** Astro 5 (`output: "static"` for builds) + Tailwind CSS v4 (`@tailwindcss/vite`, `@tailwindcss/typography`)
- **Math & Code:** `remark-math` + `rehype-katex` (bundled `katex.min.css`), Shiki dual themes (`vitesse-light` / `vitesse-dark`) with auto-wrapped language header & Copy button in `src/layouts/BaseLayout.astro`.
- **Local Visual CMS:** Keystatic (`@keystatic/core` + `@keystatic/astro` + `@astrojs/react`).
  - **CRITICAL VERSION PIN:** Keep `@astrojs/react` on **v4 (`^4.2.5`)** while on Astro 5. Do **not** upgrade `@astrojs/react` to v7+ (which pulls Rolldown/Vite 8 and breaks Astro 5 dev transforms).
  - **Dev-Only Keystatic:** `astro.config.mjs` intentionally disables `keystatic()` when `process.argv.includes('build')` so `npm run build` outputs a pure static `dist/` for GitHub Pages with **no SSR adapter**. Keep `vite.optimizeDeps.exclude: ['@keystatic/astro/api', 'astro:env/server']`.
  - **Markdown Extension Rule:** Blog posts (`src/content/blog/*.md`) and projects (`src/content/projects/*.md`) must use **`.md`** (not `.mdx` with ES `import` statements) so Keystatic's `fields.markdoc({ extension: 'md' })` opens and edits LaTeX (`{...}`) cleanly without Acorn/MDX parse errors.

## Repository Map

- `src/data/site.json` — Single source of truth for profile, bio, socials, experience, publications, skills, honors, footer, and visual `layout` toggles (edited visually at `/keystatic`). **Always read before editing** so user changes made via Keystatic are preserved.
- `src/config/site.ts` — Typed loader wrapping `src/data/site.json` with safe fallback defaults.
- `src/content.config.ts` — Zod schemas for `blog` and `projects` Astro Content Collections.
- `keystatic.config.ts` — Keystatic schema (`Profile, Layout & CV` singleton + `Blog Posts` and `Projects` collections). Keep schemas in sync with `src/content.config.ts` and `src/config/site.ts`.
- `src/pages/` — Routes: `index.astro`, `about.astro`, `publications.astro`, `projects/`, `blog/`, `rss.xml.ts`.
- `src/layouts/BaseLayout.astro` — Shared shell, typography (`Inter`, `Noto Sans SC`, `JetBrains Mono`), theme initialization, View Transitions, code-block copy enhancer, and `data-bib-toggle` drawer enhancer (used by BibTeX & inline PDF preview).
- `src/components/` — `Navbar.astro`, `Footer.astro`, `AmbientCanvas.astro` (`neural` / `sakura` / `off`), `ProjectCard.astro`, `PublicationCard.astro`, `Icon.astro`.
- `src/styles/global.css` — Light/dark CSS variables, AntfuStyle `slide-enter` animations, HUD card borders, bilingual prose, Shiki & KaTeX styles.
- `public/images/` — Static images (`avatar.jpg`, `blog/<slug>/`, `projects/<slug>/`).
- `public/files/` — Downloadable notes/attachments (`blog/<slug>/`).
- `.github/workflows/deploy.yml` — Automated GitHub Pages deployment on push to `main`.

## Layout & Visibility System

`site.json` → `layout` controls visibility and layout safely without code edits:
- `pageWidth`: `'normal'` (`max-w-3xl`) | `'wide'` (`max-w-4xl`)
- `avatarPosition`: `'right'` | `'left'`
- `avatarShape`: `'rounded'` | `'circle'`
- Section toggles: `showExperience`, `showProjects`, `showPublications`, `showBlog`, `showAbout`, `showSkills`, `showHonors`
  - Toggling `showProjects`, `showPublications`, `showBlog`, or `showAbout` automatically hides/shows **both** the corresponding Home/About sections **and** the matching Navbar tab (desktop & mobile).
  - Sections also auto-hide if their array is empty and dynamically renumber (`01`, `02`, `03`, ...).
  - Note: `showPublications` is currently `false` by user preference while preserving publication template entries for future use.

## Commands & Verification

Always disable Astro telemetry in automated/sandboxed runs on Windows (`$env:ASTRO_TELEMETRY_DISABLED="1"`):

```powershell
# Local development with Keystatic Studio at /keystatic
npm run dev

# Typecheck & static production build (required before finishing edits)
$env:ASTRO_TELEMETRY_DISABLED="1"
npm run check
npm run build
```

Deploy by committing and pushing to `main` on `https://github.com/Dogs1r/Dogs1r.github.io.git`.

## Writing & Publishing New Blog Posts

When drafting or adding technical blog posts or notes to this site, follow the global skill `write-personalpage-blog-post` (`~/.gemini/config/skills/write-personalpage-blog-post/SKILL.md`). Keep raw reference materials outside tracked content folders (or inside the gitignored `_drafts/` folder) so each article stays self-contained.
