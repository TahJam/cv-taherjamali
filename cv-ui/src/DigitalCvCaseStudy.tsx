import { Atom, Triangle, Sparkles, AudioLines, Database, Activity, ScrollText, MonitorCheck } from 'lucide-react'
import { buildJsonLdFromRegistry } from './articles/json-ld'
import { useArticleSeo } from './articles/use-article-seo'
import { articleRegistry } from './articles/registry'
import { ArticleLayout, ArticleHeader, ArticleFooter, MetricsGrid, StatusBadge, LessonsSection } from './articles/components'
import { H2, Prose, Callout, CardStack, StackGrid, FloatingToc } from './articles/content-types'
import { digitalCvContent as c } from './articles/digital-cv-content'

const ARTICLE_ID = 'digital-cv'
const config = articleRegistry.find(a => a.id === ARTICLE_ID)!
const s = c.sections

const STACK_ICONS: Record<string, React.ReactNode> = {
  'React 19 + Vite': <Atom className="w-7 h-7 text-primary" aria-hidden="true" />,
  Vercel: <Triangle className="w-7 h-7 text-primary" aria-hidden="true" />,
  Claude: <Sparkles className="w-7 h-7 text-primary" aria-hidden="true" />,
  Gemini: <AudioLines className="w-7 h-7 text-primary" aria-hidden="true" />,
  Supabase: <Database className="w-7 h-7 text-primary" aria-hidden="true" />,
  Langfuse: <Activity className="w-7 h-7 text-primary" aria-hidden="true" />,
  Pino: <ScrollText className="w-7 h-7 text-primary" aria-hidden="true" />,
  Playwright: <MonitorCheck className="w-7 h-7 text-primary" aria-hidden="true" />,
}

/** A section's paragraphs, in order. */
function Paragraphs({ items }: { items: readonly string[] }) {
  return <>{items.map((p, i) => <Prose key={i}>{p}</Prose>)}</>
}

// ---------------------------------------------------------------------------
// Architecture diagram — inline SVG on theme tokens so it follows light/dark
// ---------------------------------------------------------------------------

const C = {
  card: 'hsl(var(--card))',
  border: 'hsl(var(--border))',
  fg: 'hsl(var(--foreground))',
  muted: 'hsl(var(--muted-foreground))',
  primary: 'hsl(var(--primary))',
  accent: 'hsl(var(--accent))',
}

function Box({ x, y, w, h, title, lines = [], stroke = C.border }: { x: number; y: number; w: number; h: number; title: string; lines?: string[]; stroke?: string }) {
  const top = y + h / 2 - (lines.length * 15) / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={C.card} stroke={stroke} strokeWidth={1.5} />
      <text x={x + w / 2} y={top + 4} textAnchor="middle" fontSize={13} fontWeight={600} fill={C.fg}>{title}</text>
      {lines.map((l, i) => (
        <text key={l} x={x + w / 2} y={top + 21 + i * 15} textAnchor="middle" fontSize={11} fill={C.muted}>{l}</text>
      ))}
    </g>
  )
}

function ArchitectureDiagram() {
  const services = ['Claude — chat, rerank, judge', 'Supabase pgvector', 'Langfuse', 'Gemini embeddings']
  return (
    <figure className="mb-8">
      <div className="overflow-x-auto rounded-lg border border-border bg-card/50 p-3">
        <svg
          viewBox="0 0 720 370"
          className="w-full min-w-[600px] h-auto"
          role="img"
          aria-labelledby="arch-title arch-desc"
          fontFamily="inherit"
        >
          <title id="arch-title">Architecture of this site</title>
          <desc id="arch-desc">
            The browser talks to cv-ui, whose server-side proxies call cv-chat-service with a shared secret.
            cv-chat-service calls Claude, Supabase pgvector, Langfuse and Gemini embeddings. For voice, the browser
            opens a WebSocket directly to the Gemini Live API using an ephemeral token minted by cv-chat-service.
          </desc>
          <defs>
            <marker id="arch-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={C.muted} />
            </marker>
          </defs>

          <Box x={10} y={135} w={120} h={70} title="Browser" lines={['chat widget', 'voice orb']} />
          <Box x={180} y={115} w={150} h={110} title="cv-ui" lines={['Vercel project 1', 'React site', 'thin proxies']} />
          <Box x={390} y={95} w={170} h={150} title="cv-chat-service" lines={['Vercel project 2', 'chat · agentic RAG', 'voice token · RAG search', '/ops API · daily cron']} stroke={C.primary} />
          {services.map((name, i) => (
            <Box key={name} x={600} y={30 + i * 72} w={112} h={48} title={name.split(' — ')[0]} lines={name.includes(' — ') ? [name.split(' — ')[1]] : []} />
          ))}
          <Box x={390} y={300} w={170} h={50} title="Gemini Live API" lines={['real-time audio']} stroke={C.accent} />

          {/* Browser → cv-ui → chat service */}
          <line x1={130} y1={170} x2={178} y2={170} stroke={C.muted} strokeWidth={1.5} markerEnd="url(#arch-arrow)" />
          <line x1={330} y1={170} x2={388} y2={170} stroke={C.primary} strokeWidth={2} markerEnd="url(#arch-arrow)" />
          <text x={359} y={160} textAnchor="middle" fontSize={10} fill={C.primary}>shared</text>
          <text x={359} y={188} textAnchor="middle" fontSize={10} fill={C.primary}>secret</text>

          {/* chat service → external services */}
          {services.map((name, i) => (
            <line key={name} x1={560} y1={170} x2={598} y2={54 + i * 72} stroke={C.muted} strokeWidth={1.2} markerEnd="url(#arch-arrow)" />
          ))}

          {/* Voice: token from chat service, audio straight to Google */}
          <line x1={475} y1={245} x2={475} y2={298} stroke={C.accent} strokeWidth={1.2} strokeDasharray="4 3" markerEnd="url(#arch-arrow)" />
          <text x={483} y={276} fontSize={10} fill={C.accent}>mints locked token</text>
          <path d="M70,205 L70,325 L388,325" fill="none" stroke={C.accent} strokeWidth={1.8} strokeDasharray="6 4" markerEnd="url(#arch-arrow)" />
          <text x={225} y={317} textAnchor="middle" fontSize={10} fill={C.accent}>WebSocket · audio never touches the backend</text>
        </svg>
      </div>
      <figcaption className="text-xs text-muted-foreground text-center mt-2">{s.architecture.diagramCaption}</figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function DigitalCvCaseStudy() {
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
      <ArticleHeader {...c.header} />
      <StatusBadge text="Live — open the chat to try it" />
      <MetricsGrid items={c.heroMetrics} columns={4} />
      <Prose variant="hook">{c.tldr}</Prose>
      <Callout>{c.metaCallout}</Callout>

      <H2 id="architecture">{s.architecture.heading}</H2>
      <Paragraphs items={s.architecture.body} />
      <ArchitectureDiagram />
      <CardStack items={s.architecture.points} />

      <H2 id="rag">{s.rag.heading}</H2>
      <Paragraphs items={s.rag.body} />
      <CardStack items={s.rag.points} />

      <H2 id="evals-defense">{s.evalsDefense.heading}</H2>
      <Paragraphs items={s.evalsDefense.body} />
      <CardStack items={s.evalsDefense.layers} />
      <CardStack items={s.evalsDefense.points} />

      <H2 id="ops">{s.ops.heading}</H2>
      <Paragraphs items={s.ops.body} />
      <CardStack items={s.ops.points} />

      <H2 id="voice">{s.voice.heading}</H2>
      <Paragraphs items={s.voice.body} />
      <CardStack items={s.voice.points} />

      <H2 id="security">{s.security.heading}</H2>
      <Paragraphs items={s.security.body} />
      <CardStack items={s.security.points} />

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
