import rawSite from '@/data/site.json';

export interface SocialLink {
  name: string;
  url: string;
  icon: 'github' | 'scholar' | 'linkedin' | 'x' | 'mail' | 'cv' | 'rss';
  handle?: string;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  orgUrl?: string;
  period: string;
  location?: string;
  type: 'Education' | 'Research' | 'Internship';
  highlights: string[];
  tags?: string[];
}

export interface PublicationItem {
  title: string;
  authors: string[];
  venue: string;
  year: number;
  status?: 'Published' | 'Preprint' | 'Under Review' | 'Workshop';
  tldr: string;
  links: {
    paper?: string;
    arxiv?: string;
    code?: string;
    project?: string;
  };
  bibtex: string;
}

export interface HonorItem {
  title: string;
  issuer: string;
  year: string;
}

export interface SkillGroup {
  group: string;
  items: string[];
}

export interface LayoutConfig {
  pageWidth: 'normal' | 'wide';
  avatarPosition: 'right' | 'left';
  avatarShape: 'rounded' | 'circle';
  showExperience: boolean;
  showProjects: boolean;
  showPublications: boolean;
  showBlog: boolean;
  showAbout: boolean;
  showSkills: boolean;
  showHonors: boolean;
}

export interface SiteConfig {
  name: string;
  nativeName: string;
  authorHighlight: string;
  handle: string;
  siteTitle: string;
  siteDescription: string;
  avatar: string;
  email: string;
  location: string;
  layout: LayoutConfig;
  status: {
    active: boolean;
    label: string;
    code: string;
  };
  avatarQuotes: string[];
  heroIntro: string[];
  interests: string[];
  nav: { label: string; href: string }[];
  socials: SocialLink[];
  experiences: ExperienceItem[];
  publications: PublicationItem[];
  skills: SkillGroup[];
  honors: HonorItem[];
  footer: {
    startYear: number;
    note: string;
  };
}

// Keystatic serializes blank array items as `null`; filter them safely so empty rows never crash builds.
function cleanStrings(arr?: readonly (string | null | undefined)[] | null): string[] {
  return (arr ?? []).filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

const raw = rawSite as Record<string, any>;

// All personal data lives in src/data/site.json and can be edited visually at /keystatic!
export const siteConfig: SiteConfig = {
  name: raw.name || 'Dogsir',
  nativeName: raw.nativeName || '',
  authorHighlight: raw.authorHighlight || raw.name || '',
  handle: raw.handle || '',
  siteTitle: raw.siteTitle || 'Personal Homepage',
  siteDescription: raw.siteDescription || '',
  avatar: raw.avatar || '/images/avatar.jpg',
  email: raw.email || '',
  location: raw.location || '',
  layout: {
    pageWidth: (raw.layout?.pageWidth as 'normal' | 'wide') || 'normal',
    avatarPosition: (raw.layout?.avatarPosition as 'right' | 'left') || 'right',
    avatarShape: (raw.layout?.avatarShape as 'rounded' | 'circle') || 'rounded',
    showExperience: raw.layout?.showExperience ?? true,
    showProjects: raw.layout?.showProjects ?? true,
    showPublications: raw.layout?.showPublications ?? false,
    showBlog: raw.layout?.showBlog ?? true,
    showAbout: raw.layout?.showAbout ?? true,
    showSkills: raw.layout?.showSkills ?? true,
    showHonors: raw.layout?.showHonors ?? true,
  },
  status: {
    active: raw.status?.active ?? false,
    label: raw.status?.label || '',
    code: raw.status?.code || 'SYS.ONLINE',
  },
  avatarQuotes: cleanStrings(raw.avatarQuotes),
  heroIntro: cleanStrings(raw.heroIntro),
  interests: cleanStrings(raw.interests),
  nav: (raw.nav ?? [
    { label: 'Home', href: '/' },
    { label: 'Projects', href: '/projects' },
    { label: 'Publications', href: '/publications' },
    { label: 'Blog', href: '/blog' },
    { label: 'About', href: '/about' },
  ]).filter((n: any) => n && n.label && n.href),
  socials: ((raw.socials ?? []) as any[])
    .filter((s) => s && s.name && s.url)
    .map((s) => ({
      name: s.name,
      url: s.url,
      icon: s.icon || 'github',
      handle: s.handle || undefined,
    })),
  experiences: ((raw.experiences ?? []) as any[])
    .filter((e) => e && e.role && e.organization)
    .map((e) => ({
      role: e.role,
      organization: e.organization,
      orgUrl: e.orgUrl || undefined,
      period: e.period || '',
      location: e.location || '',
      type: e.type || 'Education',
      highlights: cleanStrings(e.highlights),
      tags: cleanStrings(e.tags),
    })),
  publications: ((raw.publications ?? []) as any[])
    .filter((p) => p && p.title)
    .map((p) => ({
      title: p.title,
      authors: cleanStrings(p.authors),
      venue: p.venue || '',
      year: typeof p.year === 'number' ? p.year : new Date().getFullYear(),
      status: p.status || undefined,
      tldr: p.tldr || '',
      links: {
        paper: p.links?.paper || undefined,
        arxiv: p.links?.arxiv || undefined,
        code: p.links?.code || undefined,
        project: p.links?.project || undefined,
      },
      bibtex: p.bibtex || '',
    })),
  skills: ((raw.skills ?? []) as any[])
    .filter((s) => s && s.group)
    .map((s) => ({
      group: s.group,
      items: cleanStrings(s.items),
    })),
  honors: ((raw.honors ?? []) as any[])
    .filter((h) => h && h.title)
    .map((h) => ({
      title: h.title,
      issuer: h.issuer || '',
      year: h.year || '',
    })),
  footer: {
    startYear: raw.footer?.startYear ?? 2026,
    note: raw.footer?.note || '',
  },
};
