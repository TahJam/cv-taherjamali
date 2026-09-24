import { articleRegistry } from './registry'
import { PROFILE, SITE_URL } from '../cv-data'

/**
 * FAQPage builder. Used by buildArticleJsonLd when an article has a `faq`
 * array, so any FAQ section is also exposed as schema-compliant FAQPage.
 */
export function buildFaqPage(faq: readonly { q: string; a: string }[], pageUrl: string) {
  return {
    '@type': 'FAQPage',
    '@id': `${pageUrl.replace(/\/$/, '')}/#faq`,
    inLanguage: 'en',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
}

interface JsonLdOptions {
  url: string
  headline: string
  alternativeHeadline: string
  description: string
  datePublished: string
  dateModified: string
  keywords: string[]
  images: string[]
  breadcrumbCurrent: string
  /** FAQ items — generates FAQPage schema */
  faq?: readonly { q: string; a: string }[]
  /** Article type — default 'Article' */
  articleType?: 'Article' | 'TechArticle'
  /** Extra 'about' entities */
  about?: Array<Record<string, string>>
  /** Extra fields like proficiencyLevel, dependencies */
  extra?: Record<string, string>
  /** Citation URLs (external sources) */
  citation?: Array<{ '@type': string; name: string; url: string; sameAs?: string }>
  /** isBasedOn — source material (e.g. the project this was forked from) */
  isBasedOn?: Record<string, unknown>
  /** mentions — tools and platforms referenced */
  mentions?: Array<Record<string, string | string[] | Record<string, string>>>
}

// Same entities as index.html's static JSON-LD, with absolute ids so article
// pages and the homepage describe one Person/WebSite.
const PERSON = {
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: PROFILE.name,
  url: SITE_URL,
  jobTitle: PROFILE.title,
  sameAs: [PROFILE.linkedin, PROFILE.github],
}

const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: PROFILE.name,
  url: SITE_URL,
}

export function buildArticleJsonLd(opts: JsonLdOptions) {
  const graph: Record<string, unknown>[] = [
    {
      '@type': opts.articleType || 'Article',
      '@id': `${opts.url}/#article`,
      headline: opts.headline,
      alternativeHeadline: opts.alternativeHeadline,
      description: opts.description,
      author: { '@id': PERSON['@id'] },
      // Person-as-publisher is valid for CreativeWork on a personal site
      publisher: { '@id': PERSON['@id'] },
      datePublished: opts.datePublished,
      dateModified: opts.dateModified,
      keywords: opts.keywords,
      url: opts.url,
      mainEntityOfPage: opts.url,
      image: opts.images,
      inLanguage: 'en',
      isPartOf: { '@id': WEBSITE['@id'] },
      ...(opts.about ? { about: opts.about } : {}),
      ...(opts.extra || {}),
      ...(opts.citation ? { citation: opts.citation } : {}),
      ...(opts.isBasedOn ? { isBasedOn: opts.isBasedOn } : {}),
      ...(opts.mentions ? { mentions: opts.mentions } : {}),
    },
    PERSON,
    WEBSITE,
    {
      '@type': 'BreadcrumbList',
      '@id': `${opts.url}/#breadcrumbs`,
      itemListElement: [
        { '@type': 'ListItem', '@id': `${opts.url}/#breadcrumb-1`, position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', '@id': `${opts.url}/#breadcrumb-2`, position: 2, name: opts.breadcrumbCurrent, item: opts.url },
      ],
    },
  ]

  if (opts.faq && opts.faq.length > 0) {
    graph.push(buildFaqPage(opts.faq, opts.url))
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}

/**
 * Build JSON-LD for an article using the registry as single source of truth
 * for SEO metadata, and the article's content file for headline/description.
 */
export function buildJsonLdFromRegistry(
  articleId: string,
  content: {
    header: { h1: string }
    seo: { title: string; description: string }
    faq?: { items: readonly { q: string; a: string }[] }
  },
  overrides?: Partial<JsonLdOptions>,
) {
  const config = articleRegistry.find(a => a.id === articleId)
  if (!config?.seoMeta) throw new Error(`Article "${articleId}" not found in registry or missing seoMeta`)

  const meta = config.seoMeta
  return buildArticleJsonLd({
    url: `${SITE_URL}/${config.slug}`,
    headline: content.header.h1,
    alternativeHeadline: content.seo.title,
    description: content.seo.description,
    datePublished: meta.datePublished,
    dateModified: meta.dateModified,
    keywords: meta.keywords,
    images: config.heroImage ? [config.heroImage] : meta.images,
    breadcrumbCurrent: config.title,
    faq: content.faq?.items,
    articleType: meta.articleType,
    about: meta.about,
    extra: meta.extra,
    citation: meta.citation,
    isBasedOn: meta.isBasedOn,
    mentions: meta.mentions,
    ...overrides,
  })
}
