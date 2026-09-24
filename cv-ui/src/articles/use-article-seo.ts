import { useEffect } from 'react'
import { PROFILE, SITE_URL } from '../cv-data'

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  const selector = `meta[${attr}="${key}"]`
  let el = document.querySelector(selector) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    if (attr === 'name') el.name = key
    else el.setAttribute('property', key)
    document.head.appendChild(el)
  }
  el.content = content
}

function upsertLink(rel: string, href: string) {
  let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    document.head.appendChild(el)
  }
  el.href = href
}

// ---------------------------------------------------------------------------
// useArticleSeo — meta/OG/Twitter/canonical/JSON-LD for articles
// ---------------------------------------------------------------------------

export interface ArticleSeoOpts {
  slug: string
  title: string
  description: string
  image?: string
  publishedTime: string
  modifiedTime?: string
  articleTags: string
  jsonLd: object
}

export function useArticleSeo(opts: ArticleSeoOpts) {
  useEffect(() => {
    const { slug, title, description, image, publishedTime, modifiedTime, articleTags, jsonLd } = opts
    const url = `${SITE_URL}/${slug}`

    document.title = title

    // Standard meta
    upsertMeta('name', 'description', description)
    upsertMeta('name', 'author', PROFILE.name)
    upsertMeta('name', 'robots', 'index, follow')

    // Open Graph
    upsertMeta('property', 'og:type', 'article')
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:site_name', PROFILE.name)
    upsertMeta('property', 'og:locale', 'en_US')
    upsertMeta('property', 'article:published_time', publishedTime)
    if (modifiedTime) upsertMeta('property', 'article:modified_time', modifiedTime)
    upsertMeta('property', 'article:author', PROFILE.linkedin)
    upsertMeta('property', 'article:tag', articleTags)
    if (image) upsertMeta('property', 'og:image', image)

    // Twitter
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', title)
    upsertMeta('name', 'twitter:description', description)
    if (image) upsertMeta('name', 'twitter:image', image)

    // Canonical
    upsertLink('canonical', url)

    // JSON-LD — swap out the homepage's static block while the article is mounted
    const existing = document.querySelector('script[type="application/ld+json"]')
    existing?.remove()

    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(jsonLd)
    document.head.appendChild(script)

    return () => {
      script.remove()
      if (existing) document.head.appendChild(existing)
    }
  }, [opts.slug, opts.title])
}

// ---------------------------------------------------------------------------
// useHomeSeo — resets the tags an article page may have changed
// ---------------------------------------------------------------------------

export function useHomeSeo({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    const url = `${SITE_URL}/`
    document.title = title
    upsertMeta('name', 'description', description)
    upsertMeta('property', 'og:type', 'website')
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', url)
    upsertLink('canonical', url)
  }, [title, description])
}
