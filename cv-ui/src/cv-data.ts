/**
 * Structured CV content — single source of truth for the homepage.
 *
 * Employer (Apple) and public platform/product names (SAP BTP, Cloud Foundry)
 * are named directly. Internal tool names and ticket/PR numbers are not — see
 * project memory "goal-fork-cv-santiago" for the exact line.
 */

/** Canonical origin for canonical/OG URLs and JSON-LD ids. Change here if a custom domain is added. */
export const SITE_URL = 'https://taherjamali.vercel.app'

export const PROFILE = {
  name: 'Taher Jamali',
  title: 'Software Engineer — Machine Learning & Platform Security',
  tagline: 'I turn manual pentesting into systems that watch themselves.',
  location: 'Austin, TX',
  email: 'taher2152@gmail.com',
  github: 'https://github.com/TahJam',
  githubHandle: 'github.com/TahJam',
  linkedin: 'https://linkedin.com/in/taher-jamali',
  linkedinHandle: 'linkedin.com/in/taher-jamali',
  summary:
    'I build AI agents and security automation that hold up in production, not just in demos. My flagship is an autonomous multi-agent system that pentests cloud applications end-to-end. The pattern behind most of my work: replace the manual process with one that runs itself.',
  availability: 'Open to senior software engineering, ML, and AI/agent-focused roles.',
  /** Set to '/resume.pdf' once the file is in public/; the hero and footer links render only when set. */
  resumeUrl: null as string | null,
  /** Taher's photo, e.g. '/taher.webp' (head and shoulders, at least 800×800; see the phase 9 plan, §4.1).
   *  Every photo slot (first-screen byline, contact close, case-study byline and footer) renders only when set. */
  photo: null as string | null,
} as const

export interface SkillGroup {
  category: string
  skills: string[]
}

export const SKILLS: SkillGroup[] = [
  {
    category: 'AI / ML Engineering',
    skills: [
      'Multi-agent AI systems', 'LLM integration (Claude, Gemini, OpenAI)',
      'RAG architecture', 'Agent evaluation & benchmarking',
      'Prompt engineering', 'LangChain / LangGraph', 'Model Context Protocol (MCP)',
    ],
  },
  {
    category: 'Security Engineering',
    skills: [
      'Penetration testing (blackbox & whitebox)', 'Vulnerability scanning',
      'Auth / authz testing', 'mTLS & certificate management',
      'Security automation & CI/CD gating', 'RBAC design',
    ],
  },
  {
    category: 'Distributed Systems & Reliability',
    skills: [
      'Durable queues', 'Circuit breakers', 'Idempotent design',
      'Outbox pattern', 'Fleet-scale scheduling', 'Kubernetes',
    ],
  },
  {
    category: 'Full-Stack & Platform',
    skills: [
      'React', 'REST APIs (Express, FastAPI)', 'Real-time streaming (SSE)',
      'SQLite', 'AWS', 'Docker', 'Dashboard / operator UX design',
    ],
  },
]

/** A question to hand TJ from an entry: the amber "Ask TJ" line under it (UI copy; questions, not claims). */
export interface AskTJLine {
  label: string
  query: string
}

export interface ExperienceEntry {
  company: string
  role: string
  period: string
  location?: string
  bullets: string[]
  ask?: AskTJLine
}

export const EXPERIENCE: ExperienceEntry[] = [
  {
    company: 'Siri Info Solutions · Client: Apple (SAP BTP team)',
    role: 'Software Engineer — Platform Security, Infrastructure & AI/ML',
    period: '2024 – Present',
    location: 'Austin, TX',
    bullets: [
      'Designed and built an autonomous multi-agent AI penetration-testing system (Python, Claude, Gemini) that discovers and tests production applications end-to-end — blackbox and whitebox — reaching 95% single-pass accuracy on a 24-case benchmark, and used the benchmark to decide which model to route to security-critical vs. high-volume scanning.',
      'Root-caused a production bug that caused up to 68x redundant scheduled work per application; replaced the compensating retry logic with a durable, structurally-enforced queue that eliminated the failure class instead of papering over it.',
      'Designed and shipped a full-stack operator dashboard (React, Express, SQLite) that replaced CLI-only tooling for a fleet-wide Cloud Foundry security scanning platform covering 100+ internal applications across multiple regions.',
      'Built a source-code-aware AI scanning pipeline that re-verifies its own findings against live traffic before surfacing them, cutting false-positive security alerts and the operator time spent chasing them.',
      'Automated disaster-recovery failover across two AWS regions (DNS/GSLB-based), including a standalone desktop app so on-call engineers can execute failover without CLI access mid-outage.',
    ],
    ask: { label: 'Ask TJ how the pentesting agent decides which model to trust', query: "How does Taher's pentesting agent decide which model to use for each scan?" },
  },
  {
    company: 'Chirality Research Inc',
    role: 'Data Scientist',
    period: '2022 – 2023',
    location: 'Houston, TX',
    bullets: [
      'Developed end-to-end ML solutions — data preprocessing, feature engineering, model training and evaluation — reducing operational downtime by 20%.',
      'Performed data validation and integrity checks on time-series datasets to ensure reliability of downstream ML systems.',
      'Automated reporting workflows, improving team productivity by 15%.',
    ],
    ask: { label: 'Ask TJ about his data science work', query: 'What did Taher do as a data scientist at Chirality Research?' },
  },
]

export interface ProjectEntry {
  title: string
  description: string
  tech: string[]
  /** Internal route to the project's case study, if it has one */
  href?: string
  ask?: AskTJLine
}

export const PROJECTS: ProjectEntry[] = [
  {
    title: 'This Site — AI-Powered Digital CV',
    description:
      'A production LLM app behind my CV: a two-service architecture, agentic RAG on Supabase pgvector, a 67-case eval suite (93% latest pass rate), six-layer prompt-injection defense, an LLMOps dashboard, and real-time voice on the Gemini Live API. Forked from an open-source portfolio and rebuilt phase by phase.',
    tech: ['React', 'TypeScript', 'Vercel', 'Claude', 'Gemini Live', 'Supabase pgvector', 'Langfuse'],
    href: '/building-this-site',
    ask: { label: 'Ask TJ how this site was built', query: 'How was this site built?' },
  },
  {
    title: 'career-ops Fork — Making an Open-Source Tool My Own',
    description:
      'A fork of an open-source, Claude Code-driven job-search pipeline, re-engineered for daily use: a zero-dependency Google Sheets sync plugin, two silent data-loss bugs found and fixed, and an updater rebuilt on git merge so the fork keeps pulling upstream without losing its changes.',
    tech: ['Node.js', 'Go', 'Google Sheets API', 'OAuth 2.0', 'git', 'Claude Code'],
    href: '/career-ops-fork',
    ask: { label: 'Ask TJ what he changed in the fork', query: 'What did Taher change in the career-ops fork?' },
  },
  {
    title: 'LangChain RAG Agent',
    description:
      'A web-based Q&A chatbot with a full RAG pipeline: automated web-content ingestion, query-quality evaluation, document relevance grading, and query rewriting, orchestrated as a LangGraph state machine with persistent conversation memory.',
    tech: ['Python', 'FastAPI', 'LangChain', 'LangGraph', 'React'],
    ask: { label: 'Ask TJ about the RAG agent', query: "Tell me about Taher's LangChain RAG agent." },
  },
]

export const EDUCATION = {
  school: 'UC Davis',
  degree: 'B.S. Computer Science',
  period: 'Sep 2018 – Jun 2022',
} as const
