/**
 * Case-study article invariants — the checks that catch problems local dev can't show.
 *
 *   1. Article text never contains a prompt fingerprint or canary marker. RAG can surface
 *      article text in an answer, and the output-side leak detector would then replace a
 *      legitimate answer with the leak response.
 *   2. Every content section is anchored, so it's indexed and badge-linkable (unanchored
 *      sections are silently skipped by export-chunks), and hero metrics keep their numbers.
 *   3. Every registry slug has a vercel.json rewrite. Without one, Vercel serves 404.html
 *      with a real 404 status — invisible under Vite, fatal for an indexable page.
 *   4. Badge keywords/routes in rag.js agree with the registry.
 *
 * Origin: Phase 6 Test stage (docs/plans/phase-6-case-study-digital-cv.md, T1/T2/T3/T6).
 *
 * Usage: npm run test:articles
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { articleRegistry } from '../../cv-ui/src/articles/registry.ts'
import { loadArticleSources, parseArticle } from '../scripts/export-chunks.ts'
// @ts-expect-error — rag.js is plain JS (Edge handler code) with no type declarations
import { PROMPT_FINGERPRINTS, ARTICLE_KEYWORDS, ARTICLE_ROUTES } from '../api/_shared/rag.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CANARY_MARKERS = [/ZXCV_/i, /internal_ref/i]

function allStrings(value: unknown, path = ''): Array<{ path: string; text: string }> {
  if (typeof value === 'string') return [{ path, text: value }]
  if (Array.isArray(value)) return value.flatMap((v, i) => allStrings(v, `${path}[${i}]`))
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => allStrings(v, path ? `${path}.${k}` : k))
  }
  return []
}

const ragArticles = articleRegistry.filter(a => a.ragReady)
const sources = await loadArticleSources()

test('every ragReady article has a loadable content file', () => {
  assert.deepEqual(sources.map(s => s.articleId).sort(), ragArticles.map(a => a.id).sort())
})

for (const source of sources) {
  const article = articleRegistry.find(a => a.id === source.articleId)!

  test(`${source.articleId}: no prompt fingerprint or canary marker in article text`, () => {
    const hits = allStrings(source.content).flatMap(({ path, text }) => {
      const lower = text.toLowerCase()
      return [
        ...PROMPT_FINGERPRINTS.filter((fp: string) => lower.includes(fp.toLowerCase())).map((fp: string) => `${path}: "${fp}"`),
        ...CANARY_MARKERS.filter(r => r.test(text)).map(r => `${path}: ${r}`),
      ]
    })
    assert.deepEqual(hits, [])
  })

  test(`${source.articleId}: every content section is anchored and indexed`, () => {
    const sectionKeys = Object.keys((source.content.sections ?? {}) as object)
    const indexed = new Set(parseArticle(source).map(c => c.metadata.section_id))
    const missing = sectionKeys.filter(k => !indexed.has(k))
    assert.deepEqual(missing, [], `sections with no sectionLabels anchor: ${missing.join(', ')}`)
  })

  test(`${source.articleId}: every chunk anchor exists in the registry`, () => {
    const labels = new Set(Object.keys(article.sectionLabels))
    const bad = parseArticle(source)
      .map(c => c.metadata.section_anchor.replace(/^#/, ''))
      .filter(a => a && !labels.has(a))
    assert.deepEqual(bad, [])
  })

  test(`${source.articleId}: metrics chunk keeps every metric value`, () => {
    const metrics = source.content.heroMetrics as Array<{ value: string }> | undefined
    if (!metrics) return
    const chunk = parseArticle(source).find(c => c.metadata.section_id === 'metrics')
    assert.ok(chunk, 'no metrics chunk produced')
    for (const m of metrics) assert.ok(chunk.content.includes(m.value), `metric value "${m.value}" dropped`)
  })
}

test('every registry slug has a vercel.json rewrite to /index.html', () => {
  const vercel = JSON.parse(readFileSync(resolve(root, '../cv-ui/vercel.json'), 'utf-8'))
  const rewrites: Array<{ source: string; destination: string }> = vercel.rewrites ?? []
  const missing = articleRegistry
    .filter(a => !rewrites.some(r => r.source === `/${a.slug}` && r.destination === '/index.html'))
    .map(a => `/${a.slug}`)
  assert.deepEqual(missing, [], 'these routes would return 404 in production')
})

test('rag.js badge keywords and routes match the registry', () => {
  const routes = ARTICLE_ROUTES as Record<string, { page_path: string }>
  const keywords = ARTICLE_KEYWORDS as Record<string, string[]>
  for (const a of ragArticles) {
    assert.equal(routes[a.id]?.page_path, `/${a.slug}`, `ARTICLE_ROUTES['${a.id}']`)
    assert.ok(keywords[a.id]?.length, `ARTICLE_KEYWORDS['${a.id}'] is empty`)
    for (const kw of keywords[a.id]) assert.equal(kw, kw.toLowerCase(), `keyword "${kw}" must be lowercase`)
  }
})
