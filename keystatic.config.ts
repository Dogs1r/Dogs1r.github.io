import { config, fields, collection, singleton } from '@keystatic/core';

export default config({
  storage: {
    kind: 'local',
  },
  ui: {
    brand: {
      name: 'Dogsir · Homepage Studio',
    },
    navigation: {
      'Homepage & CV': ['profile'],
      Content: ['blog', 'projects'],
    },
  },
  singletons: {
    profile: singleton({
      label: 'Profile, Layout & CV',
      path: 'src/data/site',
      format: { data: 'json' },
      schema: {
        name: fields.text({
          label: 'Display Name / Nickname',
          description: 'Shown as the main heading on the homepage and navbar.',
          validation: { isRequired: true },
        }),
        nativeName: fields.text({
          label: 'Real / Native Name (optional)',
          description: 'Displayed subtly beside your display name. Leave blank to hide.',
        }),
        authorHighlight: fields.text({
          label: 'Author Name to Bold in Publications',
          description: 'Exact name string to automatically bold in paper author lists.',
        }),
        handle: fields.text({
          label: 'Handle',
          description: 'e.g. @Dogs1r',
        }),
        siteTitle: fields.text({
          label: 'Browser Tab Title',
          validation: { isRequired: true },
        }),
        siteDescription: fields.text({
          label: 'Site SEO Description',
          multiline: true,
        }),
        avatar: fields.image({
          label: 'Profile Photo / Avatar',
          description: 'Upload a square photo or anime avatar (saved to public/images/).',
          directory: 'public/images',
          publicPath: '/images/',
        }),
        email: fields.text({ label: 'Email Address' }),
        location: fields.text({ label: 'Location' }),

        // Visual Layout Controls — no HTML editing required!
        layout: fields.object(
          {
            pageWidth: fields.select({
              label: 'Page Width',
              options: [
                { label: 'Normal (AntfuStyle Minimal · 768px)', value: 'normal' },
                { label: 'Wide (Portfolio · 896px)', value: 'wide' },
              ],
              defaultValue: 'normal',
            }),
            avatarPosition: fields.select({
              label: 'Avatar Position (Desktop)',
              options: [
                { label: 'Right of Bio', value: 'right' },
                { label: 'Left of Bio', value: 'left' },
              ],
              defaultValue: 'right',
            }),
            avatarShape: fields.select({
              label: 'Avatar Shape',
              options: [
                { label: 'Rounded Square', value: 'rounded' },
                { label: 'Circle', value: 'circle' },
              ],
              defaultValue: 'rounded',
            }),
            showExperience: fields.checkbox({
              label: 'Show "Experience & Education" (Home & About)',
              defaultValue: true,
            }),
            showProjects: fields.checkbox({
              label: 'Show "Projects" (Home section + Navbar tab)',
              defaultValue: true,
            }),
            showPublications: fields.checkbox({
              label: 'Show "Publications & Preprints" (Home section + Navbar tab)',
              description: 'Uncheck to hide completely while keeping all saved paper entries intact for later.',
              defaultValue: false,
            }),
            showBlog: fields.checkbox({
              label: 'Show "Blog / Recent Writing" (Home section + Navbar tab)',
              defaultValue: true,
            }),
            showAbout: fields.checkbox({
              label: 'Show "About / CV" tab in Navbar',
              defaultValue: true,
            }),
            showSkills: fields.checkbox({
              label: 'Show "Technical Stack" on About / CV page',
              defaultValue: true,
            }),
            showHonors: fields.checkbox({
              label: 'Show "Honors & Awards" on About / CV page',
              defaultValue: true,
            }),
          },
          {
            label: 'Visual Layout & Section Toggles',
            description: 'Safely customize page width, avatar placement, and visible homepage sections.',
          }
        ),

        status: fields.object(
          {
            active: fields.checkbox({ label: 'Show Status Badge', defaultValue: true }),
            code: fields.text({ label: 'HUD Code', defaultValue: 'SYS.ONLINE' }),
            label: fields.text({ label: 'Status Message' }),
          },
          { label: 'Top Status Badge' }
        ),

        avatarQuotes: fields.array(
          fields.text({ label: 'Quote' }),
          {
            label: 'Avatar Click Quotes (ACG Speech Bubble)',
            itemLabel: (props) => props.value || 'New Quote',
          }
        ),

        heroIntro: fields.array(
          fields.text({
            label: 'Paragraph (use **text** for bold)',
            multiline: true,
          }),
          {
            label: 'Hero Bio Paragraphs',
            itemLabel: (props) => props.value?.slice(0, 60) || 'New Paragraph',
          }
        ),

        interests: fields.array(
          fields.text({ label: 'Tag' }),
          {
            label: 'Focus Interests / Tags',
            itemLabel: (props) => props.value || 'New Tag',
          }
        ),

        nav: fields.array(
          fields.object({
            label: fields.text({ label: 'Label', validation: { isRequired: true } }),
            href: fields.text({ label: 'Link Path', validation: { isRequired: true } }),
          }),
          {
            label: 'Navigation Links',
            itemLabel: (props) => `${props.fields.label.value || 'Link'} (${props.fields.href.value || '/'})`,
          }
        ),

        socials: fields.array(
          fields.object({
            name: fields.text({ label: 'Button Label', validation: { isRequired: true } }),
            url: fields.text({ label: 'URL or mailto:', validation: { isRequired: true } }),
            icon: fields.select({
              label: 'Icon',
              options: [
                { label: 'GitHub', value: 'github' },
                { label: 'Google Scholar', value: 'scholar' },
                { label: 'LinkedIn', value: 'linkedin' },
                { label: 'X / Twitter', value: 'x' },
                { label: 'Email', value: 'mail' },
                { label: 'Resume / CV', value: 'cv' },
                { label: 'RSS', value: 'rss' },
              ],
              defaultValue: 'github',
            }),
            handle: fields.text({ label: 'Short Handle (optional)' }),
          }),
          {
            label: 'Social & Contact Links',
            itemLabel: (props) => props.fields.name.value || 'Social Link',
          }
        ),

        experiences: fields.array(
          fields.object({
            role: fields.text({ label: 'Role / Degree', validation: { isRequired: true } }),
            organization: fields.text({ label: 'Organization / University', validation: { isRequired: true } }),
            orgUrl: fields.text({ label: 'Organization Website (optional)' }),
            period: fields.text({ label: 'Time Period', description: 'e.g. 2024.09 — Present' }),
            location: fields.text({ label: 'Location / GPA' }),
            type: fields.select({
              label: 'Category',
              options: [
                { label: 'Education', value: 'Education' },
                { label: 'Research', value: 'Research' },
                { label: 'Internship', value: 'Internship' },
              ],
              defaultValue: 'Education',
            }),
            highlights: fields.array(
              fields.text({ label: 'Bullet Point', multiline: true }),
              {
                label: 'Highlights',
                itemLabel: (props) => props.value?.slice(0, 60) || 'Bullet',
              }
            ),
            tags: fields.array(fields.text({ label: 'Tag' }), {
              label: 'Tech Tags (optional)',
              itemLabel: (props) => props.value || 'Tag',
            }),
          }),
          {
            label: 'Experience & Education Timeline',
            itemLabel: (props) =>
              `${props.fields.role.value || 'Role'} @ ${props.fields.organization.value || 'Org'}`,
          }
        ),

        publications: fields.array(
          fields.object({
            title: fields.text({ label: 'Paper Title', validation: { isRequired: true } }),
            authors: fields.array(fields.text({ label: 'Author Name' }), {
              label: 'Authors',
              itemLabel: (props) => props.value || 'Author',
            }),
            venue: fields.text({ label: 'Venue / Journal / arXiv' }),
            year: fields.integer({ label: 'Year', defaultValue: 2026 }),
            status: fields.select({
              label: 'Status',
              options: [
                { label: 'Published', value: 'Published' },
                { label: 'Preprint', value: 'Preprint' },
                { label: 'Under Review', value: 'Under Review' },
                { label: 'Workshop', value: 'Workshop' },
              ],
              defaultValue: 'Preprint',
            }),
            tldr: fields.text({ label: 'TL;DR Summary', multiline: true }),
            links: fields.object(
              {
                paper: fields.text({ label: 'Paper PDF URL (optional)' }),
                arxiv: fields.text({ label: 'arXiv URL (optional)' }),
                code: fields.text({ label: 'Code Repo URL (optional)' }),
                project: fields.text({ label: 'Project Page Path/URL (optional)' }),
              },
              { label: 'Paper Links' }
            ),
            bibtex: fields.text({ label: 'BibTeX Citation', multiline: true }),
          }),
          {
            label: 'Publications & Preprints',
            itemLabel: (props) => props.fields.title.value || 'New Paper',
          }
        ),

        skills: fields.array(
          fields.object({
            group: fields.text({ label: 'Category Name', validation: { isRequired: true } }),
            items: fields.array(fields.text({ label: 'Skill' }), {
              label: 'Skills',
              itemLabel: (props) => props.value || 'Skill',
            }),
          }),
          {
            label: 'Technical Skills (shown on About/CV)',
            itemLabel: (props) => props.fields.group.value || 'Skill Group',
          }
        ),

        honors: fields.array(
          fields.object({
            title: fields.text({ label: 'Award / Honor', validation: { isRequired: true } }),
            issuer: fields.text({ label: 'Issuer' }),
            year: fields.text({ label: 'Year' }),
          }),
          {
            label: 'Honors & Awards (shown on About/CV)',
            itemLabel: (props) => `${props.fields.title.value || 'Honor'} (${props.fields.year.value || ''})`,
          }
        ),

        footer: fields.object(
          {
            startYear: fields.integer({ label: 'Copyright Start Year', defaultValue: 2026 }),
            note: fields.text({ label: 'Footer Note' }),
          },
          { label: 'Footer' }
        ),
      },
    }),
  },

  collections: {
    blog: collection({
      label: 'Blog Posts',
      slugField: 'title',
      path: 'src/content/blog/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Article Title' } }),
        description: fields.text({
          label: 'Short Description',
          multiline: true,
          validation: { isRequired: true },
        }),
        date: fields.date({
          label: 'Publish Date',
          defaultValue: { kind: 'today' },
          validation: { isRequired: true },
        }),
        lang: fields.select({
          label: 'Language',
          options: [
            { label: 'English (EN)', value: 'en' },
            { label: '中文 (ZH)', value: 'zh' },
          ],
          defaultValue: 'en',
        }),
        tags: fields.array(fields.text({ label: 'Tag' }), {
          label: 'Tags',
          itemLabel: (props) => props.value || 'Tag',
        }),
        math: fields.checkbox({
          label: 'Contains LaTeX Math (shows LaTeX badge)',
          defaultValue: false,
        }),
        pinned: fields.checkbox({
          label: 'Pin to Top',
          defaultValue: false,
        }),
        draft: fields.checkbox({
          label: 'Draft (hide from public site)',
          defaultValue: false,
        }),
        readingTime: fields.text({
          label: 'Reading Time (optional)',
          description: 'e.g. 5 min read / 6 分钟',
        }),
        repo: fields.text({
          label: 'Git Repository URL (optional)',
          description: 'e.g. https://github.com/Dogs1r/AdaZ-Sample',
        }),
        attachments: fields.array(
          fields.object({
            label: fields.text({
              label: 'File Title',
              description: 'e.g. Lecture Notes (PDF), Slides, or Code Archive',
              validation: { isRequired: true },
            }),
            file: fields.file({
              label: 'Upload File (PDF, Markdown, Notebook, ZIP, etc.)',
              directory: 'public/files/blog',
              publicPath: '/files/blog/',
              validation: { isRequired: true },
            }),
          }),
          {
            label: 'Attached Files / Downloadable Notes',
            description: 'Upload PDF notes, slides, Jupyter notebooks, or ZIPs. PDFs automatically get an inline Preview + Download button.',
            itemLabel: (props) => props.fields.label.value || 'Attached File',
          }
        ),
        content: fields.markdoc({
          label: 'Article Content (Markdown + LaTeX + Images)',
          extension: 'md',
          options: {
            image: {
              directory: 'public/images/blog',
              publicPath: '/images/blog/',
            },
          },
        }),
      },
    }),

    projects: collection({
      label: 'Projects',
      slugField: 'title',
      path: 'src/content/projects/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Project Name' } }),
        subtitle: fields.text({
          label: 'One-Line Subtitle',
          validation: { isRequired: true },
        }),
        description: fields.text({
          label: 'Card Description',
          multiline: true,
          validation: { isRequired: true },
        }),
        category: fields.select({
          label: 'Category',
          options: [
            { label: 'AI & Research', value: 'AI & Research' },
            { label: 'Systems & Tools', value: 'Systems & Tools' },
            { label: 'Open Source', value: 'Open Source' },
            { label: 'Web & Creative', value: 'Web & Creative' },
          ],
          defaultValue: 'AI & Research',
        }),
        year: fields.text({ label: 'Year', defaultValue: '2026' }),
        lang: fields.select({
          label: 'Language',
          options: [
            { label: 'English (EN)', value: 'en' },
            { label: '中文 (ZH)', value: 'zh' },
          ],
          defaultValue: 'en',
        }),
        featured: fields.checkbox({
          label: 'Feature on Homepage',
          defaultValue: true,
        }),
        order: fields.integer({
          label: 'Display Order (smaller = first)',
          defaultValue: 1,
        }),
        metrics: fields.text({
          label: 'Key Metric Badge (optional)',
          description: 'e.g. -41% VRAM · 2.3x Speedup',
        }),
        tags: fields.array(fields.text({ label: 'Tech Tag' }), {
          label: 'Tech Stack Tags',
          itemLabel: (props) => props.value || 'Tag',
        }),
        github: fields.text({ label: 'GitHub Repo URL (optional)' }),
        demo: fields.text({ label: 'Live Demo URL (optional)' }),
        paper: fields.text({ label: 'Paper URL (optional)' }),
        content: fields.markdoc({
          label: 'Project Details (Markdown + LaTeX + Images)',
          extension: 'md',
          options: {
            image: {
              directory: 'public/images/projects',
              publicPath: '/images/projects/',
            },
          },
        }),
      },
    }),
  },
});
