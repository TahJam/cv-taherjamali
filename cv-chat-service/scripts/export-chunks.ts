/**
 * Export content into normalized JSON chunks for RAG indexing.
 *
 * Supports multiple input formats via pluggable parsers:
 *   - Article content objects (case studies — the registry's `contentFile`)
 *   - Markdown (llms.txt; any future markdown source)
 *
 * Output: scripts/chunks/{source}.json
 *
 * Usage:
 *   npx tsx --tsconfig tsconfig.json scripts/export-chunks.ts
 *
 * Reads two things from the cv-ui workspace (../../cv-ui/): the article
 * registry's type/shape and public/llms.txt. This is intentional, one-way,
 * dev-time-only coupling — this script isn't part of the deployed runtime
 * (api/chat.js never imports it), it's a content-sync tool that only runs
 * when you're manually re-indexing RAG content, same trust boundary as
 * running it on your own machine. It reads UI content; the UI never reads
 * anything from here. See docs/adr/002-chat-service-isolation.md.
 */

import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { articleRegistry } from '../../cv-ui/src/articles/registry.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const uiRoot = resolve(root, '../cv-ui')
const CHUNKS_DIR = resolve(root, 'scripts/chunks')

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChunkMetadata {
  article_id: string
  article_slug: string
  section_id: string
  section_anchor: string
  page_path: string
  source_file: string
  format: 'article' | 'markdown'
}

interface Chunk {
  content: string
  metadata: ChunkMetadata
}

// ---------------------------------------------------------------------------
// Keys to EXCLUDE when traversing article content (metadata, navigation, images)
// ---------------------------------------------------------------------------

const EXCLUDE_KEYS = new Set([
  'slug', 'altSlug', 'readingTime', 'date', 'badge', 'seo', 'nav',
  'breadcrumbHome', 'breadcrumbCurrent', 'back',
  'href', 'icon', 'src', 'imgAlt', 'imgTitle', 'image', 'ogImage',
  'kickerLink', 'figcaption', 'importUrl', 'downloadUrl', 'jsonUrl',
  'num', 'emoji', 'kind', 'value',  // metric values, step numbers
  'internalLinks',
])

// ---------------------------------------------------------------------------
// HTML stripping
// ---------------------------------------------------------------------------

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, '').trim()
}

// ---------------------------------------------------------------------------
// Recursive text extraction from nested article content
// ---------------------------------------------------------------------------

function extractText(obj: unknown, depth = 0): string {
  if (depth > 10) return '' // safety guard

  if (typeof obj === 'string') {
    return stripHtml(obj)
  }

  if (Array.isArray(obj)) {
    return obj.map(item => extractText(item, depth + 1)).filter(Boolean).join('\n')
  }

  if (typeof obj === 'object' && obj !== null) {
    const parts: string[] = []
    for (const [key, value] of Object.entries(obj)) {
      if (EXCLUDE_KEYS.has(key)) continue
      const text = extractText(value, depth + 1)
      if (text) parts.push(text)
    }
    return parts.join('\n')
  }

  return ''
}

// ---------------------------------------------------------------------------
// Parser 1: article content objects (case studies)
// ---------------------------------------------------------------------------

interface ArticleSource {
  articleId: string
  content: Record<string, unknown>
  sourceFile: string
}

export async function loadArticleSources(): Promise<ArticleSource[]> {
  const sources: ArticleSource[] = []

  for (const article of articleRegistry) {
    if (!article.ragReady || !article.contentFile) continue

    const modulePath = resolve(root, article.contentFile)
    try {
      const mod = await import(modulePath)
      // Find the *Content export that is an object (e.g. digitalCvContent)
      const contentKey = Object.keys(mod).find(k => k.endsWith('Content') && typeof mod[k] === 'object' && mod[k] !== null)
      if (!contentKey) {
        console.warn(`  ⚠ ${article.id}: no *Content export found in ${article.contentFile}, skipping`)
        continue
      }
      sources.push({
        articleId: article.id,
        content: mod[contentKey] as Record<string, unknown>,
        sourceFile: article.contentFile,
      })
    } catch (err) {
      console.warn(`  ⚠ ${article.id}: failed to import ${article.contentFile} — ${err}`)
    }
  }

  return sources
}

/**
 * Hero metrics are {value, label, detail} objects, and `value` is in
 * EXCLUDE_KEYS (it's also used for non-content values elsewhere), so plain
 * extraction would index "Eval cases" without the "56". Flatten each metric
 * into a sentence first so the numbers survive.
 */
function metricsText(metrics: unknown): string {
  if (!Array.isArray(metrics)) return extractText(metrics)
  return metrics
    .map(m => {
      const { value, label, detail } = (m ?? {}) as { value?: string; label?: string; detail?: string }
      return [value, label].filter(Boolean).join(' ') + (detail ? ` (${detail})` : '')
    })
    .filter(Boolean)
    .join('\n')
}

export function parseArticle(source: ArticleSource): Chunk[] {
  const article = articleRegistry.find(a => a.id === source.articleId)
  if (!article) {
    console.warn(`  ⚠ Article ${source.articleId} not found in registry, skipping`)
    return []
  }

  const content = source.content as Record<string, unknown>

  const baseMetadata: Omit<ChunkMetadata, 'section_id' | 'section_anchor'> = {
    article_id: source.articleId,
    article_slug: `/${article.slug}`,
    page_path: `/${article.slug}`,
    source_file: source.sourceFile,
    format: 'article',
  }

  const chunks: Chunk[] = []

  // Build anchor lookup from registry sectionLabels (source of truth for HTML IDs)
  const registryAnchors = new Set(Object.keys(article.sectionLabels))

  // Helper: resolve the correct HTML anchor for a given content key
  const resolveAnchor = (key: string): string => {
    // Direct match in registry (most sections)
    if (registryAnchors.has(key)) return `#${key}`
    // camelCase → kebab-case fallback (e.g. timeSinks → time-sinks)
    const kebab = key.replace(/([A-Z])/g, '-$1').replace(/(\d+)/g, '-$1').toLowerCase().replace(/^-/, '')
    if (registryAnchors.has(kebab)) return `#${kebab}`
    return ''
  }

  // Extract header + intro as a single "intro" chunk
  const introText = [
    extractText(content.header),
    extractText(content.intro),
    typeof content.tldr === 'string' ? stripHtml(content.tldr) : extractText(content.tldr),
  ].filter(Boolean).join('\n')

  if (introText.trim()) {
    chunks.push({
      content: introText.trim(),
      metadata: { ...baseMetadata, section_id: 'intro', section_anchor: '' },
    })
  }

  // Extract heroMetrics
  if (content.heroMetrics) {
    const text = metricsText(content.heroMetrics)
    if (text.trim()) {
      chunks.push({
        content: text.trim(),
        metadata: { ...baseMetadata, section_id: 'metrics', section_anchor: '' },
      })
    }
  }

  // Extract each section (nested under content.sections) — only if it has a real page anchor
  const sections = content.sections as Record<string, unknown> | undefined
  if (sections && typeof sections === 'object') {
    for (const [sectionKey, sectionValue] of Object.entries(sections)) {
      const anchor = resolveAnchor(sectionKey)
      if (!anchor) {
        // Without an anchor the section never reaches RAG, so TJ can't cite it.
        console.warn(`  ⚠ ${source.articleId}: section "${sectionKey}" has no sectionLabels entry — skipped, not indexed`)
        continue
      }
      const text = extractText(sectionValue)
      if (!text.trim()) continue

      chunks.push({
        content: text.trim(),
        metadata: {
          ...baseMetadata,
          section_id: sectionKey,
          section_anchor: anchor,
        },
      })
    }
  }

  // Extract top-level content keys — only those with a real page anchor
  const skipKeys = new Set(['header', 'intro', 'tldr', 'heroMetrics', 'sections'])
  for (const [key, value] of Object.entries(content)) {
    if (skipKeys.has(key)) continue
    if (sections && key in sections) continue
    const anchor = resolveAnchor(key)
    if (!anchor) continue // skip metadata keys (slug, seo, footer, etc.)
    const text = extractText(value)
    if (!text.trim()) continue
    chunks.push({
      content: text.trim(),
      metadata: {
        ...baseMetadata,
        section_id: key,
        section_anchor: anchor,
      },
    })
  }

  return chunks
}

// ---------------------------------------------------------------------------
// Parser 2: Markdown (llms.txt today; any future markdown source)
// ---------------------------------------------------------------------------

/**
 * Maps a markdown ## section heading (kebab-cased) to the real HTML anchor on
 * the homepage it corresponds to, so RAG source badges link somewhere real.
 * See src/App.tsx for the actual section ids. Sections with no direct
 * homepage counterpart (summary, featured-projects) fall back to the closest
 * relevant section rather than a dead anchor.
 */
const LLMS_TXT_SECTION_ANCHORS: Record<string, string> = {
  'current-role': '#experience',
  'prior-experience': '#experience',
  'featured-projects': '#projects',
  'skills': '#tech',
  'education': '#education',
  'contact': '#contact',
}

function parseMarkdown(content: string, articleId: string, sourceFile: string, anchorMap: Record<string, string> = {}): Chunk[] {
  // Strip frontmatter
  const body = content.replace(/^---[\s\S]*?---\n/, '')

  const chunks: Chunk[] = []
  let currentH2 = 'general'
  let currentH3 = ''
  let currentText = ''

  const flush = () => {
    if (!currentText.trim()) return
    const sectionId = currentH3 || currentH2
    chunks.push({
      content: currentText.trim(),
      metadata: {
        article_id: articleId,
        article_slug: '/',
        section_id: sectionId,
        section_anchor: anchorMap[sectionId] || '',
        page_path: '/',
        source_file: sourceFile,
        format: 'markdown',
      },
    })
  }

  for (const line of body.split('\n')) {
    const h2Match = line.match(/^##\s+(.+)/)
    const h3Match = line.match(/^###\s+(.+)/)

    if (h2Match || h3Match) {
      flush()
      currentText = ''

      if (h2Match) {
        currentH2 = h2Match[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        currentH3 = ''
      } else if (h3Match) {
        currentH3 = h3Match[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      }
    }

    currentText += line + '\n'
  }

  flush()

  return chunks
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log('📦 Exporting content chunks for RAG...\n')

  mkdirSync(CHUNKS_DIR, { recursive: true })

  let totalChunks = 0

  // Source 1: llms.txt — the homepage's content (article_id: home).
  // Read from cv-ui/public/ — that's its canonical home (it's served to
  // crawlers from there); see the file-header comment for why this
  // cross-workspace read is intentional.
  const llmsTxtPath = resolve(uiRoot, 'public/llms.txt')
  const llmsTxtContent = readFileSync(llmsTxtPath, 'utf-8')
  const llmsChunks = parseMarkdown(llmsTxtContent, 'home', '../cv-ui/public/llms.txt', LLMS_TXT_SECTION_ANCHORS)
  if (llmsChunks.length > 0) {
    writeFileSync(resolve(CHUNKS_DIR, 'home.json'), JSON.stringify(llmsChunks, null, 2))
    console.log(`  ✓ home (llms.txt) → ${llmsChunks.length} chunks`)
    totalChunks += llmsChunks.length
  }

  // Source 2: case-study articles (registry entries with ragReady + contentFile)
  const articleSources = await loadArticleSources()
  for (const source of articleSources) {
    const article = articleRegistry.find(a => a.id === source.articleId)!

    const chunks = parseArticle(source)
    if (chunks.length === 0) continue

    // Validate: every non-empty section_anchor must exist in registry sectionLabels
    const validAnchors = new Set(Object.keys(article.sectionLabels))
    for (const chunk of chunks) {
      const anchor = chunk.metadata.section_anchor
      if (anchor) {
        const anchorId = anchor.replace(/^#/, '')
        if (!validAnchors.has(anchorId)) {
          console.warn(`  ⚠ ${source.articleId}: anchor "${anchor}" (section: ${chunk.metadata.section_id}) not in registry — badge will link to broken hash`)
        }
      }
    }

    const outPath = resolve(CHUNKS_DIR, `${source.articleId}.json`)
    writeFileSync(outPath, JSON.stringify(chunks, null, 2))
    console.log(`  ✓ ${source.articleId} → ${chunks.length} chunks`)
    totalChunks += chunks.length
  }

  console.log(`\n✅ Total: ${totalChunks} chunks exported to scripts/chunks/`)
}

// Run only when executed directly, so tests can import the parsers.
if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
