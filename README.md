# Personal Homepage & Technical Blog (Astro + MDX + KaTeX)

An extensible, minimalist **AntfuStyle + subtle ACG/anime-inspired** personal homepage and technical blog crafted for Computer Science & AI students.

## Features

- **AntfuStyle Editorial Aesthetic + Subtle ACG Details** — Crisp Latin + CJK typography (`Inter` + `Noto Sans SC` + `JetBrains Mono`), staggered glide-in animations, minimalist HUD corner accents, clickable anime avatar status bubble, and circular View Transition light/dark theme switching.
- **Interactive Ambient Canvas** — Toggle directly in the navbar between `neural` (constellation attention graph), `sakura` (minimalist drifting petals & stars), and `off` (pure editorial minimalism).
- **Natural Bilingual Content (English-first + 中文)** — Write blog posts or projects in English or Chinese; the site automatically renders matched typography, language badges (`EN` / `中文`), and instant language filters.
- **Full Technical Writing Pipeline** — Markdown & MDX, **LaTeX math (KaTeX)**, dual-theme **Shiki (`vitesse-light` / `vitesse-dark`)** code blocks with language labels & one-click copy, collapsible Table of Contents, callouts, and interactive MDX widgets.
- **CS/AI Portfolio Built-in** — Hero profile, Experience & Education timeline, Categorized Projects with detail pages, Publications with expandable one-click BibTeX, Printable CV (`/about`), and automatic RSS (`/rss.xml`) + Sitemap.

---

## Quick Start

```bash
npm install
npm run dev      # Start local dev server at http://localhost:4321
npm run build    # Build production static site into ./dist
npm run preview  # Preview the production build locally
```

---

## How to Customize Everything

### 1. Edit Your Personal Info, Experience & Publications
Open **`src/config/site.ts`** — this single file controls:
- Name, Chinese name (`nativeName`), handle, location, email
- Availability status badge (`status`) & clickable avatar quotes (`avatarQuotes`)
- Hero bio paragraphs, research interest tags, and social links
- Education & Internship/Research timeline (`experiences`)
- Publications & BibTeX entries (`publications`)
- Technical skills (`skills`) & Honors (`honors`)

### 2. Replace Your Profile Photo
Replace **`public/avatar.jpg`** with your own square photo or illustration (or change the filename in `src/config/site.ts` → `avatar`).

### 3. Add a New Blog Post (English or Chinese)
Create a new `.md` or `.mdx` file inside **`src/content/blog/`**, e.g. `src/content/blog/my-post.md`:

```markdown
---
title: "Your Article Title / 你的文章标题"
description: "Short summary shown in the blog list and SEO meta."
date: 2026-11-30
lang: "en"        # Use "en" for English or "zh" for Chinese
tags: ["AI", "Systems"]
math: true        # Shows a subtle LaTeX badge on the list
readingTime: "5 min read"
---

Inline math like $E = mc^2$ and display math:

$$
\mathcal{L}(\theta) = -\sum_{t=1}^{T} \log p_\theta(x_t \mid x_{<t})
$$
```

To embed interactive components (like `<Callout>` or custom demos), use the **`.mdx`** extension and import components from `@/components/mdx/...`.

### 4. Add a New Project
Create a `.md` or `.mdx` file inside **`src/content/projects/`**:

```markdown
---
title: "My Awesome Project"
subtitle: "One-line technical summary"
description: "2-sentence overview displayed on the project card."
category: "AI & Research"   # 'AI & Research' | 'Systems & Tools' | 'Open Source' | 'Web & Creative'
year: "2026"
lang: "en"
featured: true              # Set true to show on the Home page
order: 1                    # Lower number appears first
metrics: "2.1x Speedup"
tags: ["PyTorch", "CUDA"]
github: "https://github.com/your-username/repo"
---
```

### 5. Extend with New Content Types Later
Want to add a new section later (e.g., `notes/`, `talks/`, `books/`, or `anime/`)?
1. Add a new collection schema in **`src/content.config.ts`**.
2. Create a folder `src/content/<name>/` and a route `src/pages/<name>.astro`.
3. Add the link to `siteConfig.nav` in **`src/config/site.ts`**.

---

## Free Deployment

Update `site: 'https://your-username.github.io'` in **`astro.config.mjs`**, then deploy via any of:
- **Vercel / Cloudflare Pages:** Connect your GitHub repo — Astro is auto-detected (build command: `npm run build`, output: `dist`).
- **GitHub Pages:** Push to `YOUR_USERNAME.github.io` and enable the official Astro GitHub Actions workflow.
