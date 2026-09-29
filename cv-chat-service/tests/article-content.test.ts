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
 *   5. Badge keywords of different articles don't collide: realistic answers about one
 *      article badge that article only (both case studies are forks, so words like
 *      "forked" or "santifer" can't be keywords for either).
 *
 * Origin: Phase 6 Test stage (docs/plans/phase-6-case-study-digital-cv.md, T1/T2/T3/T6) and
 * Phase 7 Test stage (docs/plans/phase-7-case-study-career-ops.md, T1).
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
import { PROMPT_FINGERPRINTS, ARTICLE_KEYWORDS, ARTICLE_ROUTES, filterSourcesByResponse, detectMentionedArticles } from '../api/_shared/rag.js'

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

// Mirrors the badge assembly in api/chat.js: filter RAG sources by the response text, then
// add keyword-detected articles that RAG didn't return, up to 3.
function badgeIds(ragArticleIds: string[], text: string): string[] {
  const rag = ragArticleIds.map(id => ({ article_id: id, section_id: 'x', section_anchor: '', page_path: '/', article_slug: '' }))
  const final: Array<{ article_id: string }> = filterSourcesByResponse(rag, text)
  const ids = new Set(final.map(s => s.article_id))
  for (const d of detectMentionedArticles(text)) {
    if (!ids.has(d.article_id) && final.length < 3) { final.push(d); ids.add(d.article_id) }
  }
  return [...ids].sort()
}

const ALL = ['career-ops', 'digital-cv', 'home']
const BADGE_CASES: Array<[string, string[], string, string[]]> = [
  ['career-ops answer that says "forked" and "santifer"', ALL,
    'career-ops is an open-source job-search pipeline by Santiago Fernández (santifer/career-ops) that runs inside Claude Code. I forked it and cut it down to a Claude-only setup, then built a Google Sheets sync plugin on top.',
    ['career-ops', 'home']],
  ['Sheets answer that never says "Google Sheets"', ALL,
    '**Four hazards first** → I inspected the live sheet before writing code: formula columns, hyperlinks, date cells and dropdowns.\n\n**Pure reconciler** → one side-effect-free reconciler instead of two sync paths.',
    ['career-ops', 'home']],
  ['updater answer', ALL,
    "Upstream's updater ran git checkout over a fixed file list, which silently reverted my edits. I replaced it with a git merge flow that stops on any conflict it can't prove is safe.",
    ['career-ops', 'home']],
  ['site fork answer', ALL,
    "No — this site is a fork of Santiago Fernández's open-source portfolio (santifer.io, MIT). I rebuilt it over six phases into a two-service LLM app.",
    ['digital-cv', 'home']],
  ['site voice answer', ['digital-cv', 'home'],
    'Voice mode runs on the Gemini Live API. The server mints a locked token and your browser talks to Google directly.',
    ['digital-cv', 'home']],
  ['Apple-work answer', ALL,
    'I designed and shipped a React + Express operator dashboard for a Cloud Foundry security scanning platform covering 100+ apps.',
    ['home']],
]

for (const [label, rag, text, expected] of BADGE_CASES) {
  test(`badges don't collide: ${label}`, () => {
    assert.deepEqual(badgeIds(rag, text), expected)
  })
}
