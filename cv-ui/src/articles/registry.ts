/**
 * Article registry — pure data, no UI imports.
 *
 * cv-chat-service's RAG scripts import this file (export-chunks.ts, ingest-rag.ts,
 * tests/article-content.test.ts), so it must stay free of React components; the
 * id → page component map lives in ./pages.ts instead. See ADR 002.
 */

export interface ArticleSeo {
  title: string
  description: string
}

export interface ArticleSeoMeta {
  datePublished: string
  dateModified: string
  keywords: string[]
  articleType: 'Article' | 'TechArticle'
  articleTags: string
  images: string[]
  about: Array<Record<string, string>>
  extra?: Record<string, string>
  citation?: Array<{ '@type': string; name: string; url: string; sameAs?: string }>
  isBasedOn?: Record<string, unknown>
  mentions?: Array<Record<string, string | string[] | Record<string, string>>>
}

export interface ArticleConfig {
  id: string
  slug: string
  title: string
  seo: ArticleSeo
  /** Section anchor id → label. Source of truth for HTML ids, RAG chunk anchors, and chat source badges. */
  sectionLabels: Record<string, string>
  type: 'case-study'
  /** Absolute OG image URL (social cards: LinkedIn, Twitter) */
  ogImage?: string
  /** Hero image URL for JSON-LD. Falls back to seoMeta.images if not set. */
  heroImage?: string
  /** Whether this article is ready for RAG indexing (default: false) */
  ragReady?: boolean
  /**
   * Path to the article's content file, relative to cv-chat-service/ — that's
   * where scripts/export-chunks.ts resolves it from (required when ragReady=true).
   * The file must export a `*Content` object; see export-chunks.ts parseArticle().
   */
  contentFile?: string
  /** SEO metadata for JSON-LD + article meta tags */
  seoMeta?: ArticleSeoMeta
}

export const articleRegistry: ArticleConfig[] = [
  {
    id: 'digital-cv',
    slug: 'building-this-site',
    title: 'Building This Site',
    seo: {
      title: 'Building This Site: A Production LLM App Behind a Digital CV | Taher Jamali',
      description:
        'Case study: two-service architecture, agentic RAG on Supabase pgvector, a 56-case eval suite, 6-layer prompt-injection defense, an LLMOps dashboard, and real-time voice on the Gemini Live API.',
    },
    sectionLabels: {
      architecture: 'Two-Service Architecture',
      rag: 'Agentic RAG',
      'evals-defense': 'Evals & Injection Defense',
      ops: 'LLMOps Dashboard',
      voice: 'Voice Mode',
      security: 'Security Hardening',
      practice: 'How It Was Built',
      stack: 'Stack',
      lessons: 'Lessons',
    },
    type: 'case-study',
    ragReady: true,
    contentFile: '../cv-ui/src/articles/digital-cv-content.ts',
    seoMeta: {
      datePublished: '2026-09-24',
      dateModified: '2026-09-24',
      keywords: [
        'LLMOps', 'agentic RAG', 'hybrid search', 'pgvector', 'prompt injection defense', 'LLM evaluation',
        'LLM-as-judge', 'Langfuse', 'Gemini Live API', 'real-time voice AI', 'Claude', 'Vercel', 'AI portfolio',
      ],
      articleType: 'TechArticle',
      articleTags: 'LLMOps,agentic RAG,evals,prompt injection,voice AI,Gemini Live,Claude',
      images: [],
      about: [
        { '@type': 'Thing', name: 'Retrieval-augmented generation' },
        { '@type': 'Thing', name: 'LLMOps' },
      ],
      isBasedOn: {
        '@type': 'SoftwareSourceCode',
        name: 'cv-santiago (santifer.io)',
        codeRepository: 'https://github.com/santifer/cv-santiago',
      },
    },
  },
]

// Derived maps for GlobalNav and RAG source badges
export function getPageTitles(): Record<string, string> {
  const map: Record<string, string> = {
    '/': 'Taher Jamali',
  }
  for (const article of articleRegistry) {
    map[`/${article.slug}`] = article.title
  }
  return map
}

export function getSectionLabels(): Record<string, Record<string, string>> {
  const map: Record<string, Record<string, string>> = {}
  for (const article of articleRegistry) {
    map[`/${article.slug}`] = article.sectionLabels
  }
  return map
}
