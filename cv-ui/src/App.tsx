import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Link } from 'react-router-dom'
import {
  Mail, MapPin, Github, GraduationCap, Briefcase, FolderGit2, Code, List, BadgeCheck, ArrowRight, ChevronDown,
  Copy, Check, FileDown,
} from 'lucide-react'
import { useHomeSeo } from './articles/use-article-seo'
import { PROFILE, SKILLS, EXPERIENCE, PROJECTS, EDUCATION } from './cv-data'

// ---------------------------------------------------------------------------
// Small shared pieces
// ---------------------------------------------------------------------------

function LinkedInLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z" />
    </svg>
  )
}

function useHydrated() {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  return hydrated
}

// ---------------------------------------------------------------------------
// GridSnakes — subtle animated trails on the dot grid (hero only)
// ---------------------------------------------------------------------------
const GRID = 24
const SNAKE_COUNT = 3
const SNAKE_LENGTH = 8
const TICK_MS = 180
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]]

function GridSnakes() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const parent = canvas.parentElement
    if (!parent) return

    const resize = () => {
      canvas.width = parent.clientWidth
      canvas.height = parent.clientHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const cols = () => Math.floor(canvas.width / GRID)
    const rows = () => Math.floor(canvas.height / GRID)

    type Snake = { trail: [number, number][]; dir: [number, number] }
    const snakes: Snake[] = Array.from({ length: SNAKE_COUNT }, () => {
      const x = Math.floor(Math.random() * cols())
      const y = Math.floor(Math.random() * rows())
      return { trail: [[x, y]], dir: DIRS[Math.floor(Math.random() * 4)] }
    })

    const tick = () => {
      const c = cols()
      const r = rows()

      for (const snake of snakes) {
        if (Math.random() < 0.3) {
          snake.dir = DIRS[Math.floor(Math.random() * 4)]
        }
        const [hx, hy] = snake.trail[snake.trail.length - 1]
        let nx = hx + snake.dir[0]
        let ny = hy + snake.dir[1]

        if (nx < 0) nx = c - 1
        if (nx >= c) nx = 0
        if (ny < 0) ny = r - 1
        if (ny >= r) ny = 0

        snake.trail.push([nx, ny])
        if (snake.trail.length > SNAKE_LENGTH) snake.trail.shift()
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (const snake of snakes) {
        for (let i = 0; i < snake.trail.length; i++) {
          const [gx, gy] = snake.trail[i]
          const alpha = ((i + 1) / snake.trail.length) * 0.5
          ctx.beginPath()
          ctx.arc(gx * GRID + GRID / 2, gy * GRID + GRID / 2, 1.5, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(0, 217, 255, ${alpha})`
          ctx.fill()
        }
      }
    }

    let interval: ReturnType<typeof setInterval> | null = null
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = () => { if (!interval && !reduceMotion) interval = setInterval(tick, TICK_MS) }
    const stop = () => { if (interval) { clearInterval(interval); interval = null } }

    const io = new IntersectionObserver(
      entries => { entries[0].isIntersecting && document.visibilityState === 'visible' ? start() : stop() },
      { threshold: 0 },
    )
    io.observe(canvas)

    const onVisibility = () => { document.visibilityState === 'visible' && canvas.getBoundingClientRect().top < window.innerHeight ? start() : stop() }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stop()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} data-print-hide className="absolute inset-0 pointer-events-none z-[1]" />
}

// ---------------------------------------------------------------------------
// Scroll-spy table of contents
// ---------------------------------------------------------------------------
const HOME_TOC_SECTIONS = [
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'tech', label: 'Skills & Stack' },
  { id: 'contact', label: 'Contact' },
] as const

function HomeToc() {
  const [hasRevealed, setHasRevealed] = useState(false)
  const [visible, setVisible] = useState(false)
  const [activeId, setActiveId] = useState('')
  const [tocOpen, setTocOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Open menu: focus the current section, Escape closes and returns focus, Tab stays inside.
  useEffect(() => {
    if (!tocOpen) return
    const items = () => [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
    const current = menuRef.current?.querySelector<HTMLButtonElement>('button[aria-current]')
    ;(current ?? items()[0])?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setTocOpen(false)
        triggerRef.current?.focus()
      } else if (e.key === 'Tab') {
        const list = items()
        if (list.length === 0) return
        const idx = list.indexOf(document.activeElement as HTMLButtonElement)
        const next = e.shiftKey ? (idx <= 0 ? list.length - 1 : idx - 1) : (idx === list.length - 1 ? 0 : idx + 1)
        e.preventDefault()
        list[next].focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [tocOpen])

  useEffect(() => {
    const check = () => {
      const trigger = document.getElementById('experience')
      if (!trigger) return
      const show = trigger.getBoundingClientRect().top <= 100
      setVisible(show)
      if (show && !hasRevealed) setHasRevealed(true)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [hasRevealed])

  useEffect(() => {
    if (!hasRevealed) return
    const update = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50
      if (atBottom) {
        setActiveId(HOME_TOC_SECTIONS[HOME_TOC_SECTIONS.length - 1].id)
        return
      }
      const threshold = window.innerHeight * 0.4
      let current = ''
      for (const s of HOME_TOC_SECTIONS) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= threshold) current = s.id
      }
      if (current) setActiveId(current)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [hasRevealed])

  const scrollTo = useCallback((id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    setTocOpen(false)
    const isLast = id === HOME_TOC_SECTIONS[HOME_TOC_SECTIONS.length - 1].id
    const top = isLast
      ? document.documentElement.scrollHeight - window.innerHeight
      : el.getBoundingClientRect().top + window.scrollY - 96
    requestAnimationFrame(() => { window.scrollTo({ top, behavior: 'instant' }) })
  }, [])

  const activeIdx = HOME_TOC_SECTIONS.findIndex(s => s.id === activeId)
  const lastIdx = HOME_TOC_SECTIONS.length - 1
  const progressFrac = activeIdx >= 0 ? activeIdx / lastIdx : 0
  const activeLabel = activeIdx >= 0 ? HOME_TOC_SECTIONS[activeIdx].label : 'Sections'

  const tocNav = (
    <nav aria-label="Table of contents" className="relative">
      <div className="absolute left-[5.5px] top-[14px] w-px bg-border" style={{ height: 'calc(100% - 28px)' }} />
      <motion.div
        className="absolute left-[5.5px] top-[14px] w-px bg-primary origin-top"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: progressFrac }}
        style={{ height: 'calc(100% - 28px)' }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
      <ul className="relative space-y-1">
        {HOME_TOC_SECTIONS.map((section, i) => {
          const isActive = activeId === section.id
          const isPast = i <= activeIdx
          return (
            <li key={section.id} className="flex items-center gap-3">
              <motion.span
                className={`relative z-10 w-3 h-3 rounded-full border-2 shrink-0 transition-colors duration-300 ${
                  isActive ? 'border-primary bg-primary shadow-[0_0_8px_rgba(var(--primary-rgb),0.4)]'
                  : isPast ? 'border-primary/50 bg-card'
                  : 'border-border bg-card'
                }`}
                animate={isActive ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                transition={{ duration: 0.3 }}
              />
              <button
                onClick={() => scrollTo(section.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`text-left text-[13px] tracking-wide py-1 transition-all duration-300 ${
                  isActive ? 'text-primary font-semibold translate-x-0.5'
                  : isPast ? 'text-foreground/70'
                  : 'text-muted-foreground/60 hover:text-foreground/80'
                }`}
              >
                {section.label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )

  return (
    <AnimatePresence>
      {visible && (
        <>
          <motion.div
            initial={hasRevealed ? { opacity: 0, x: -12 } : false}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            data-print-hide
            className="hidden 2xl:block fixed top-24 left-[max(1rem,calc(50%-46rem))] w-48 max-h-[calc(100vh-8rem)] overflow-visible z-30"
          >
            {tocNav}
          </motion.div>

          {/* Below 2xl the sidebar would collide with the content column, so the menu lives in a
              top-left pill (same shape as GlobalNav's article breadcrumb). The bottom-right corner
              belongs to the chat launcher. */}
          <motion.button
            ref={triggerRef}
            initial={hasRevealed ? { opacity: 0, y: -8 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setTocOpen(o => !o)}
            aria-expanded={tocOpen}
            aria-controls="home-toc-menu"
            data-print-hide
            className="2xl:hidden fixed top-4 left-6 z-50 inline-flex items-center gap-2 h-10 pl-3.5 pr-3 rounded-full bg-card/90 backdrop-blur-md border border-border shadow-lg text-sm font-medium text-foreground hover:border-primary/50 transition-colors"
          >
            <List className="w-4 h-4 text-primary" aria-hidden="true" />
            <span><span className="sr-only">Section: </span>{activeLabel}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 ${tocOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </motion.button>
          {tocOpen && (
            <>
              <div className="2xl:hidden fixed inset-0 bg-background/60 z-40" onClick={() => setTocOpen(false)} aria-hidden="true" />
              <div
                ref={menuRef}
                id="home-toc-menu"
                data-print-hide
                className="2xl:hidden fixed top-16 left-6 z-50 w-64 max-h-[70vh] overflow-y-auto bg-card border border-border rounded-xl shadow-xl p-4"
              >
                {tocNav}
              </div>
            </>
          )}
        </>
      )}
    </AnimatePresence>
  )
}

// ---------------------------------------------------------------------------
// Scroll-reveal wrapper
// ---------------------------------------------------------------------------
function AnimatedSection({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const [ref, setRef] = useState<HTMLElement | null>(null)
  const [isInView, setIsInView] = useState(false)
  const [detected, setDetected] = useState(false)
  const hydrated = useHydrated()

  useEffect(() => {
    if (!ref) return
    let firstCallback = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (firstCallback) {
          firstCallback = false
          setDetected(true)
        }
        if (entry.isIntersecting) {
          setIsInView(true)
          observer.disconnect()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(ref)
    return () => observer.disconnect()
  }, [ref])

  return (
    <motion.div
      ref={setRef}
      initial={false}
      animate={
        !hydrated || !detected
          ? false
          : isInView
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 40 }
      }
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/** Meta description: as many whole sentences of the summary as fit in ~160 characters. */
function seoDescription(text: string, max = 160) {
  let out = ''
  for (const sentence of text.match(/[^.!?]+[.!?]+/g) ?? [text]) {
    if ((out + sentence).trim().length > max) break
    out += sentence
  }
  return (out || text.slice(0, max)).trim()
}

// ---------------------------------------------------------------------------
// Hero contact row
// ---------------------------------------------------------------------------
function CopyEmailButton() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(PROFILE.email)
          setCopied(true)
        } catch { /* clipboard blocked: the mailto link beside it still works */ }
      }}
      className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-border bg-background/80 text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
      aria-label={copied ? 'Email address copied' : 'Copy email address'}
    >
      {copied ? <Check className="w-4 h-4 text-primary" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
      <span className="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </button>
  )
}

/** Opens the chat widget without importing it: FloatingChat listens for this event. */
function openChat() {
  window.dispatchEvent(new CustomEvent('tj:open-chat'))
}

function SectionHeading({ icon: Icon, children }: { icon: typeof Briefcase; children: React.ReactNode }) {
  return (
    <h2 className="font-display text-2xl font-semibold mb-8 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      {children}
    </h2>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function App() {
  const hydrated = useHydrated()

  useHomeSeo({
    title: `${PROFILE.name} — ${PROFILE.title}`,
    description: seoDescription(PROFILE.summary),
  })

  return (
    <main className="min-h-screen bg-background bg-[length:24px_24px] [background-image:radial-gradient(circle,hsl(var(--dot-grid))_1px,transparent_1px)]">
      <HomeToc />

      {/* Hero */}
      <header className="relative overflow-hidden">
        <GridSnakes />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/5 to-transparent" />
        <div className="absolute top-0 right-[max(0px,calc(50%-40rem))] w-[600px] h-[600px] rounded-full blur-3xl -translate-y-1/3 translate-x-1/3 hidden sm:block animate-[hero-glow_8s_ease-in-out_infinite] motion-reduce:animate-none" data-print-hide style={{ backgroundColor: 'hsl(var(--hero-orb-primary))' }} />
        <div className="absolute bottom-0 left-[max(0px,calc(50%-40rem))] w-[550px] h-[550px] rounded-full blur-3xl translate-y-1/3 -translate-x-1/3 hidden sm:block animate-[hero-glow_11s_ease-in-out_infinite_reverse] motion-reduce:animate-none" data-print-hide style={{ backgroundColor: 'hsl(var(--hero-orb-accent))' }} />

        <div className="relative max-w-5xl mx-auto px-6 pt-16 pb-16 md:pt-32 md:pb-20">
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-12">
            {/* Avatar */}
            <motion.div
              initial={hydrated ? { opacity: 0, scale: 0.8 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="relative shrink-0"
            >
              <div className="relative w-28 h-28 sm:w-40 sm:h-40 md:w-48 md:h-48">
                <div className="absolute inset-0 rounded-full bg-gradient-theme-30 blur-xl" />
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/20 to-white/5 md:backdrop-blur-sm border border-white/20 shadow-2xl" />
                <div className="absolute inset-2 rounded-full bg-gradient-theme-50 p-[2px]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-card">
                    <picture>
                      {/* <source srcSet="/headshot.webp" type="image/webp" /> */}
                      <img
                        src="/headshot.png"
                        alt={PROFILE.name}
                        className="w-full h-full object-cover"
                        width={480}
                        height={480}
                      />
                    </picture>
                  </div>
                </div>
              </div>
              <motion.div
                initial={hydrated ? { scale: 0 } : false}
                animate={{ scale: 1 }}
                transition={{ delay: 0.4, type: 'spring', stiffness: 200 }}
                className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-gradient-theme flex items-center justify-center shadow-lg border-2 border-background"
              >
                <BadgeCheck className="w-6 h-6 text-white" />
              </motion.div>
            </motion.div>

            <motion.div
              initial={hydrated ? { opacity: 0, x: -20 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-center md:text-left"
            >
              <p className="text-base md:text-lg mb-3">
                <span className="font-semibold text-foreground">{PROFILE.name}</span>
                <span className="block sm:inline text-muted-foreground"><span className="hidden sm:inline" aria-hidden="true"> · </span>{PROFILE.title}</span>
              </p>
              <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight mb-4 leading-tight text-balance">
                {PROFILE.tagline}
              </h1>

              <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-xl mx-auto md:mx-0 mb-4">
                {PROFILE.summary}
              </p>
              <p className="text-sm font-medium text-foreground mb-6">{PROFILE.availability}</p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <div className="inline-flex items-center gap-1.5">
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:brightness-110 transition-all"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    {PROFILE.email}
                  </a>
                  <CopyEmailButton />
                </div>
                <button
                  type="button"
                  onClick={openChat}
                  data-chat-cta
                  className="group/ask inline-flex items-center gap-2 h-10 px-4 rounded-full border border-primary/40 text-sm font-medium text-primary hover:bg-primary/10 hover:border-primary/60 transition-colors"
                >
                  Ask my AI about my work
                  <ArrowRight className="w-4 h-4 transition-transform group-hover/ask:translate-x-0.5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {PROFILE.resumeUrl && (
                  <a href={PROFILE.resumeUrl} download className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
                    <FileDown className="w-4 h-4" aria-hidden="true" />
                    Résumé (PDF)
                  </a>
                )}
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <Github className="w-4 h-4" aria-hidden="true" />
                  {PROFILE.githubHandle}
                </a>
                <a
                  href={PROFILE.linkedin}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <LinkedInLogo className="w-4 h-4" />
                  LinkedIn
                </a>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  {PROFILE.location}
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Experience */}
      <section id="experience" className="py-16 md:py-24 bg-muted/30" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 1400px' }}>
        <div className="max-w-5xl mx-auto px-6">
          <AnimatedSection>
            <SectionHeading icon={Briefcase}>Experience</SectionHeading>
          </AnimatedSection>

          <div className="space-y-6">
            {EXPERIENCE.map((entry, i) => (
              <AnimatedSection key={entry.company} delay={0.1 + i * 0.1}>
                <div className="p-6 md:p-8 rounded-2xl bg-card border border-border hover:border-primary/30 transition-colors duration-200">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-1">
                    <h3 className="font-display text-xl md:text-2xl font-bold">{entry.role}</h3>
                    <span className="text-sm text-muted-foreground">{entry.period}</span>
                  </div>
                  <p className="text-primary font-medium mb-4">
                    {entry.company}
                    {entry.location && <span className="text-muted-foreground font-normal"> · {entry.location}</span>}
                  </p>
                  <ul className="text-sm md:text-base text-muted-foreground space-y-2">
                    {entry.bullets.map((bullet, bi) => (
                      <li key={bi} className="flex items-start gap-2">
                        <span className="text-primary mt-1.5">•</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* Projects */}
      <section id="projects" className="py-16 md:py-24" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 700px' }}>
        <div className="max-w-5xl mx-auto px-6">
          <AnimatedSection>
            <SectionHeading icon={FolderGit2}>Selected Projects</SectionHeading>
          </AnimatedSection>

          <div className="grid sm:grid-cols-2 gap-6">
            {PROJECTS.map((project, i) => (
              <AnimatedSection key={project.title} delay={0.1 + i * 0.1}>
                <div className="h-full flex flex-col p-6 rounded-2xl bg-card border border-border hover:border-primary/30 transition-colors duration-200">
                  <h3 className="font-display text-lg font-bold mb-2">{project.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">{project.description}</p>
                  <div className="flex flex-wrap gap-2">
                    {project.tech.map((t) => (
                      <span key={t} className="badge px-2.5 py-1 bg-muted text-muted-foreground text-xs">{t}</span>
                    ))}
                  </div>
                  {project.href && (
                    <Link
                      to={project.href}
                      className="inline-flex items-center gap-1.5 mt-auto pt-5 text-sm font-medium text-primary hover:text-primary/80 transition-colors group/cta"
                    >
                      Read the case study
                      <ArrowRight className="w-4 h-4 transition-transform group-hover/cta:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* Education */}
      <section id="education" className="py-16 md:py-24 bg-muted/30" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 400px' }}>
        <div className="max-w-5xl mx-auto px-6">
          <AnimatedSection>
            <SectionHeading icon={GraduationCap}>Education</SectionHeading>
          </AnimatedSection>
          <AnimatedSection delay={0.1}>
            <div className="p-5 rounded-2xl bg-card border border-border hover:border-primary/30 transition-colors duration-200 max-w-md">
              <span className="text-xs text-primary font-medium">{EDUCATION.period}</span>
              <h3 className="font-display font-semibold mt-1">{EDUCATION.school}</h3>
              <p className="text-sm text-muted-foreground mt-1">{EDUCATION.degree}</p>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Skills */}
      <section id="tech" className="py-16 md:py-24" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 600px' }}>
        <div className="max-w-5xl mx-auto px-6">
          <AnimatedSection>
            <SectionHeading icon={Code}>Skills &amp; Stack</SectionHeading>
          </AnimatedSection>

          <div className="grid sm:grid-cols-2 gap-6">
            {SKILLS.map((group, i) => (
              <AnimatedSection key={group.category} delay={0.1 + i * 0.05}>
                <div className="p-5 rounded-xl bg-card border border-border">
                  <span className="text-xs font-medium text-primary uppercase tracking-wide">{group.category}</span>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {group.skills.map((skill) => (
                      <span key={skill} className="inline-flex items-center px-2.5 py-1 rounded-md text-xs bg-muted text-foreground">{skill}</span>
                    ))}
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <footer id="contact" className="relative py-16 md:py-24">
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'linear-gradient(90deg, transparent 0%, hsl(var(--background)) 25%, hsl(var(--background)) 75%, transparent 100%)',
        }} />
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <AnimatedSection>
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">Let's talk</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              {PROFILE.availability}
            </p>
          </AnimatedSection>
          <AnimatedSection delay={0.1}>
            <div className="flex flex-wrap justify-center gap-4">
              <a
                href={`mailto:${PROFILE.email}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-primary-foreground font-medium hover:brightness-110 hover:shadow-lg hover:shadow-primary/25 active:brightness-95 transition-all duration-200"
              >
                <Mail className="w-4 h-4" />
                {PROFILE.email}
              </a>
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="me noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border hover:border-primary/50 transition-colors duration-200 hover:bg-primary/5"
              >
                <LinkedInLogo className="w-4 h-4 text-[hsl(var(--linkedin))]" />
                LinkedIn
              </a>
              {PROFILE.resumeUrl && (
                <a
                  href={PROFILE.resumeUrl}
                  download
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border hover:border-primary/50 transition-colors duration-200 hover:bg-primary/5"
                >
                  <FileDown className="w-4 h-4" aria-hidden="true" />
                  Résumé (PDF)
                </a>
              )}
            </div>
          </AnimatedSection>
          <p className="mt-12 text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} {PROFILE.name}
          </p>
        </div>
      </footer>
    </main>
  )
}
