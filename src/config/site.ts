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
  location: string;
  type: 'Education' | 'Research' | 'Internship';
  highlights: string[];
  tags?: string[];
}

export interface PublicationItem {
  title: string;
  authors: string[]; // Your own name will be automatically bolded when matching siteConfig.authorHighlight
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

export const siteConfig = {
  // Basic Identity
  name: 'Alex Chen',
  nativeName: '陈明轩', // Displayed subtly alongside English name; leave '' to hide
  authorHighlight: 'Alex Chen', // Auto-bolded in publication author lists
  handle: '@Dogs1r',
  siteTitle: 'Alex Chen — CS & AI',
  siteDescription:
    'Computer Science & AI student exploring multimodal foundation models, efficient inference, and agentic systems.',
  avatar: '/avatar.jpg',
  email: 'alex.chen@example.edu',
  location: 'Beijing / Remote',

  // Subtle Anime / HUD Status Badge (shown above hero name)
  status: {
    active: true,
    label: 'OPEN TO 2027 AI / SWE INTERNSHIPS',
    code: 'SYS.ONLINE',
  },

  // Clickable ACG-style Mood / Dialogue Lines when clicking the profile avatar
  avatarQuotes: [
    'Training models & brewing matcha.',
    'Loss is going down — today is a good day.',
    'Currently reading: Attention & State Space Models.',
    '写代码中，请勿打扰 (Coding & debugging)...',
    'Always happy to chat about AI, systems, or anime!',
  ],

  // Short Hero Bio (supports English, Chinese, or natural bilingual mix)
  heroIntro: [
    'Hi, I am a Computer Science & Artificial Intelligence student passionate about building intelligent systems that sit at the intersection of **machine learning research** and **high-craft software engineering**.',
    'My work focuses on **LLM reasoning & agentic workflows**, **efficient inference systems**, and **multimodal understanding**. Outside research and coding, I write technical notes in English & 中文, tinker with developer tools, and appreciate clean minimalist & anime-inspired visual design.',
  ],

  // Quick Focus Areas (pills)
  interests: [
    'LLM Agents & Reasoning',
    'Efficient ML Systems',
    'Multimodal Models',
    'Full-Stack & DevTools',
  ],

  // Navigation Links
  nav: [
    { label: 'Home', href: '/' },
    { label: 'Projects', href: '/projects' },
    { label: 'Publications', href: '/publications' },
    { label: 'Blog', href: '/blog' },
    { label: 'About', href: '/about' },
  ],

  // Social & Academic Links
  socials: [
    { name: 'GitHub', url: 'https://github.com/Dogs1r', icon: 'github', handle: 'Dogs1r' },
    { name: 'Google Scholar', url: 'https://scholar.google.com/', icon: 'scholar', handle: 'Scholar' },
    { name: 'LinkedIn', url: 'https://linkedin.com/', icon: 'linkedin', handle: 'LinkedIn' },
    { name: 'X / Twitter', url: 'https://x.com/', icon: 'x', handle: '@alexchen_ai' },
    { name: 'Email', url: 'mailto:alex.chen@example.edu', icon: 'mail', handle: 'Email' },
    { name: 'Resume / CV', url: '/about#cv', icon: 'cv', handle: 'CV' },
  ] satisfies SocialLink[],

  // Education & Work / Research Experience Timeline
  experiences: [
    {
      role: 'Research Intern — Multimodal & Reasoning Group',
      organization: 'Horizon AI Lab',
      orgUrl: 'https://example.com',
      period: '2026.06 — Present',
      location: 'Beijing, CN',
      type: 'Internship',
      highlights: [
        'Designed a sparse KV-cache compression pipeline for long-context vision-language models, cutting peak VRAM by 41% with <0.4% accuracy drop on DocVQA.',
        'Built reproducible PyTorch & Triton evaluation benchmarks across 6 open-weight VLM families.',
      ],
      tags: ['PyTorch', 'Triton', 'VLMs', 'KV-Cache'],
    },
    {
      role: 'Undergraduate Researcher',
      organization: 'Intelligent Systems & NLP Lab',
      orgUrl: 'https://example.com',
      period: '2025.02 — 2026.05',
      location: 'Campus',
      type: 'Research',
      highlights: [
        'Co-authored a workshop paper on tool-augmented code verification agents with structured self-reflection.',
        'Open-sourced the evaluation harness and synthetic trajectory dataset (500+ GitHub stars).',
      ],
      tags: ['LLM Agents', 'RLHF / GRPO', 'Python'],
    },
    {
      role: 'B.S. in Computer Science & Artificial Intelligence',
      organization: 'University of Science & Technology',
      period: '2023.09 — 2027.06 (Expected)',
      location: 'GPA 3.92 / 4.00 · Top 5%',
      type: 'Education',
      highlights: [
        'Coursework: Deep Learning, Operating Systems, Distributed Systems, Convex Optimization, Computer Vision.',
      ],
      tags: ['CS', 'AI', 'Systems'],
    },
  ] satisfies ExperienceItem[],

  // Selected Publications / Preprints (easily expandable)
  publications: [
    {
      title: 'Attention-Guided Dynamic KV Pruning for Long-Horizon Multimodal Reasoning',
      authors: ['Alex Chen', 'Yue Lin', 'Wei Zhang'],
      venue: 'arXiv Preprint',
      year: 2026,
      status: 'Preprint',
      tldr: 'Selectively evicts low-saliency visual tokens per attention head during decoding, accelerating long-video VLM inference by 2.3x without retraining.',
      links: {
        arxiv: 'https://arxiv.org/',
        code: 'https://github.com/your-username/dynamic-kv-vlm',
        project: '/projects/flashkv-vlm',
      },
      bibtex: `@article{chen2026dynamic,
  title={Attention-Guided Dynamic KV Pruning for Long-Horizon Multimodal Reasoning},
  author={Chen, Alex and Lin, Yue and Zhang, Wei},
  journal={arXiv preprint arXiv:2605.00001},
  year={2026}
}`,
    },
    {
      title: 'VerifyStep: Structured Execution Feedback for Autonomous Code-Fixing Agents',
      authors: ['Hao Wu', 'Alex Chen', 'Ming Li'],
      venue: 'NeurIPS Workshop on Foundation Model Agents',
      year: 2025,
      status: 'Workshop',
      tldr: 'Introduces fine-grained compiler & unit-test trace summarization that boosts SWE-bench Lite pass@1 by +6.8% across 7B–32B open models.',
      links: {
        paper: 'https://arxiv.org/',
        code: 'https://github.com/your-username/verifystep',
      },
      bibtex: `@inproceedings{wu2025verifystep,
  title={VerifyStep: Structured Execution Feedback for Autonomous Code-Fixing Agents},
  author={Wu, Hao and Chen, Alex and Li, Ming},
  booktitle={NeurIPS Workshop on Foundation Model Agents},
  year={2025}
}`,
    },
  ] satisfies PublicationItem[],

  // Skills Matrix (used on /about)
  skills: [
    {
      group: 'AI / Machine Learning',
      items: ['PyTorch', 'CUDA / Triton', 'vLLM', 'HuggingFace', 'DeepSpeed', 'JAX', 'Weights & Biases'],
    },
    {
      group: 'Languages',
      items: ['Python', 'C / C++', 'TypeScript', 'Rust', 'CUDA C++', 'SQL', 'LaTeX'],
    },
    {
      group: 'Systems & Web',
      items: ['Linux', 'Docker', 'Git', 'FastAPI', 'Astro', 'React / Next.js', 'Tailwind CSS'],
    },
  ],

  // Honors & Awards (used on /about)
  honors: [
    { title: 'National Scholarship (Top 1%)', issuer: 'Ministry of Education', year: '2025' },
    { title: 'ICPC Regional Contest — Silver Medal', issuer: 'ICPC Asia', year: '2025' },
    { title: 'First Prize, National AI Innovation Challenge', issuer: 'CAAI', year: '2024' },
  ] satisfies HonorItem[],

  // Footer
  footer: {
    startYear: 2026,
    note: 'Crafted with Astro, MDX & KaTeX.',
  },
} as const;
