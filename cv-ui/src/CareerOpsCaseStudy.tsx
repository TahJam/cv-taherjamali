import { Hexagon, Terminal, Sheet, GitMerge, SquareTerminal, MonitorCheck, FileText, Sparkles } from 'lucide-react'
import { buildJsonLdFromRegistry } from './articles/json-ld'
import { useArticleSeo } from './articles/use-article-seo'
import { articleRegistry } from './articles/registry'
import { ArticleLayout, ArticleHeader, ArticleFooter, MetricsGrid, StatusBadge, LessonsSection } from './articles/components'
import { H2, Prose, Callout, CardStack, StackGrid, FloatingToc } from './articles/content-types'
import { Box, ArrowMarker } from './articles/diagram'
import { C } from './articles/diagram-tokens'
import { careerOpsContent as c } from './articles/career-ops-content'

const ARTICLE_ID = 'career-ops'
const config = articleRegistry.find(a => a.id === ARTICLE_ID)!
const s = c.sections

const STACK_ICONS: Record<string, React.ReactNode> = {
  'Node.js': <Hexagon className="w-7 h-7 text-primary" aria-hidden="true" />,
  Go: <Terminal className="w-7 h-7 text-primary" aria-hidden="true" />,
  'Google Sheets API': <Sheet className="w-7 h-7 text-primary" aria-hidden="true" />,
  git: <GitMerge className="w-7 h-7 text-primary" aria-hidden="true" />,
  Bash: <SquareTerminal className="w-7 h-7 text-primary" aria-hidden="true" />,
  Playwright: <MonitorCheck className="w-7 h-7 text-primary" aria-hidden="true" />,
  'LaTeX + HTML': <FileText className="w-7 h-7 text-primary" aria-hidden="true" />,
  'Claude Code': <Sparkles className="w-7 h-7 text-primary" aria-hidden="true" />,
}

/** A section's paragraphs, in order. */
function Paragraphs({ items }: { items: readonly string[] }) {
  return <>{items.map((p, i) => <Prose key={i}>{p}</Prose>)}</>
}

// ---------------------------------------------------------------------------
// Updater flow diagram — inline SVG on theme tokens so it follows light/dark
// ---------------------------------------------------------------------------

function UpdaterFlowDiagram() {
  const arrow = { stroke: C.muted, strokeWidth: 1.5, markerEnd: 'url(#upd-arrow)' }
  return (
    <figure className="mb-8">
      <div className="overflow-x-auto rounded-lg border border-border bg-card/50 p-3">
        <svg
          viewBox="0 0 720 420"
          className="w-full min-w-[600px] h-auto"
          role="img"
          aria-labelledby="upd-title upd-desc"
          fontFamily="inherit"
        >
          <title id="upd-title">How the fork's updater merges upstream</title>
          <desc id="upd-desc">
            The updater backs up to a branch and stashes work in progress, fetches upstream, and exits early if the
            fork is already up to date. Otherwise it runs git merge. A clean merge, or a conflict where upstream
            changed a file the fork deliberately deleted on an excluded path, continues to a post-merge sweep.
            Any other conflict stops the update, lists the files, and leaves rollback to the backup branch available.
          </desc>
          <defs>
            <ArrowMarker id="upd-arrow" />
          </defs>

          {/* Row 1: prepare */}
          <Box x={10} y={20} w={140} h={64} title="Back up" lines={['backup branch', 'stash WIP']} />
          <Box x={190} y={20} w={120} h={64} title="Fetch" lines={['upstream']} />
          <Box x={350} y={20} w={150} h={64} title="Already merged?" lines={['ancestor check']} />
          <Box x={560} y={20} w={150} h={64} title="Exit early" lines={['nothing to do']} />
          <line x1={150} y1={52} x2={188} y2={52} {...arrow} />
          <line x1={310} y1={52} x2={348} y2={52} {...arrow} />
          <line x1={500} y1={52} x2={558} y2={52} {...arrow} />
          <text x={529} y={44} textAnchor="middle" fontSize={10} fill={C.muted}>yes</text>

          {/* Row 2: merge */}
          <Box x={350} y={130} w={150} h={60} title="git merge" lines={['against upstream']} stroke={C.primary} />
          <line x1={425} y1={84} x2={425} y2={128} {...arrow} />
          <text x={433} y={110} fontSize={10} fill={C.muted}>no</text>

          {/* Row 3: outcomes */}
          <Box x={10} y={250} w={210} h={70} title="Conflict on excluded path" lines={['upstream edited a file', 'the fork deleted → keep it deleted']} stroke={C.primary} />
          <Box x={260} y={250} w={150} h={70} title="No conflicts" lines={['clean merge']} />
          <Box x={450} y={250} w={260} h={70} title="Any other conflict" lines={['stop and list the files', 'never guess']} stroke={C.accent} />
          <line x1={390} y1={190} x2={140} y2={248} {...arrow} />
          <line x1={425} y1={190} x2={335} y2={248} {...arrow} />
          <line x1={460} y1={190} x2={580} y2={248} {...arrow} />

          {/* Row 4: finish */}
          <Box x={110} y={350} w={230} h={60} title="Post-merge sweep" lines={['remove new files in excluded dirs']} />
          <line x1={115} y1={320} x2={185} y2={348} {...arrow} />
          <line x1={335} y1={320} x2={275} y2={348} {...arrow} />
          <Box x={450} y={350} w={260} h={60} title="Rollback available" lines={['hard reset to backup branch']} />
          <line x1={580} y1={320} x2={580} y2={348} stroke={C.accent} strokeWidth={1.5} strokeDasharray="4 3" markerEnd="url(#upd-arrow)" />
        </svg>
      </div>
      <figcaption className="text-xs text-muted-foreground text-center mt-2">{s.updater.diagramCaption}</figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function CareerOpsCaseStudy() {
  useArticleSeo({
    slug: config.slug,
    title: config.seo.title,
    description: config.seo.description,
    publishedTime: config.seoMeta!.datePublished,
    modifiedTime: config.seoMeta!.dateModified,
    articleTags: config.seoMeta!.articleTags,
    jsonLd: buildJsonLdFromRegistry(ARTICLE_ID, { header: c.header, seo: config.seo }),
  })

  return (
    <ArticleLayout>
      <FloatingToc />
      <ArticleHeader {...c.header} ask={{ label: 'Ask TJ what he changed in the fork', query: "What did Taher change in the career-ops fork?" }} />
      <StatusBadge text="In daily use" />
      <MetricsGrid items={c.heroMetrics} columns={4} />
      <Prose variant="hook">{c.tldr}</Prose>
      <Callout>
        {c.metaCallout}{' '}
        <a href={c.repo.href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:text-primary/80">
          {c.repo.label}
        </a>
      </Callout>

      <H2 id="fork">{s.fork.heading}</H2>
      <Paragraphs items={s.fork.body} />
      <CardStack items={s.fork.points} />

      <H2 id="sheets-sync">{s.sheetsSync.heading}</H2>
      <Paragraphs items={s.sheetsSync.body} />
      <CardStack items={s.sheetsSync.points} />

      <H2 id="data-integrity">{s.dataIntegrity.heading}</H2>
      <Paragraphs items={s.dataIntegrity.body} />
      <CardStack items={s.dataIntegrity.points} />

      <H2 id="updater">{s.updater.heading}</H2>
      <Paragraphs items={s.updater.body} />
      <UpdaterFlowDiagram />
      <CardStack items={s.updater.points} />

      <H2 id="batch">{s.batch.heading}</H2>
      <Paragraphs items={s.batch.body} />
      <CardStack items={s.batch.points} />

      <H2 id="practice">{s.practice.heading}</H2>
      <Paragraphs items={s.practice.body} />
      <CardStack items={s.practice.points} />

      <H2 id="stack">{s.stack.heading}</H2>
      <StackGrid items={s.stack.items.map(i => ({ ...i, icon: STACK_ICONS[i.name] }))} />

      <LessonsSection heading={s.lessons.heading} items={s.lessons.items} />

      <ArticleFooter />
    </ArticleLayout>
  )
}
