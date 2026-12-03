import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Link } from 'react-router-dom'
import { List, ArrowRight, ChevronDown } from 'lucide-react'
import { useHomeSeo } from './articles/use-article-seo'
import { PROFILE, SKILLS, EXPERIENCE, PROJECTS, EDUCATION } from './cv-data'
import FirstScreen from './home/FirstScreen'
import AskTJ from './home/AskTJ'
import { openChat } from './open-chat'
import './home/sections.css'

// ---------------------------------------------------------------------------
// Scroll-spy table of contents
// ---------------------------------------------------------------------------
const HOME_TOC_SECTIONS = [
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'tech', label: 'Skills & stack' },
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
// Daylight sections
// ---------------------------------------------------------------------------

/** Figures in the CV text (95%, 68x, 100+, 24-case) get one consistent treatment: semibold, tabular. */
function withFigures(text: string) {
  return text.split(/(\b\d+(?:\.\d+)?(?:%|x\b|\+)?)/).map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="tabular-nums">{part}</strong> : part,
  )
}

/** Questions to hand TJ from each role and project (new UI copy; questions, not claims). */
const EXPERIENCE_QUESTIONS: ({ label: string; query: string } | undefined)[] = [
  { label: 'Ask TJ how the pentesting agent decides which model to trust', query: "How does Taher's pentesting agent decide which model to use for each scan?" },
  { label: 'Ask TJ about his data science work', query: 'What did Taher do as a data scientist at Chirality Research?' },
]
const PROJECT_QUESTIONS: ({ label: string; query: string } | undefined)[] = [
  { label: 'Ask TJ how this site was built', query: 'How was this site built?' },
  { label: 'Ask TJ what he changed in the fork', query: 'What did Taher change in the career-ops fork?' },
  { label: 'Ask TJ about the RAG agent', query: "Tell me about Taher's LangChain RAG agent." },
]

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function App() {
  useHomeSeo({
    title: `${PROFILE.name} — ${PROFILE.title}`,
    description: seoDescription(PROFILE.summary),
  })

  return (
    <main className="min-h-screen bg-background">
      <HomeToc />

      <FirstScreen />

      {/* Experience */}
      <section id="experience" className="hs hs-dawn" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 1700px' }}>
        <svg className="hs-contours" viewBox="0 0 640 520" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
          <path d="M640 40 C 520 60, 470 120, 520 190 S 640 260, 640 300" />
          <path d="M640 10 C 480 30, 410 120, 460 200 S 600 300, 640 340" />
          <path d="M640 -10 C 440 0, 350 110, 400 210 S 560 330, 640 380" opacity=".8" />
          <path d="M640 -30 C 400 -30, 290 100, 340 220 S 520 360, 640 420" opacity=".6" />
          <path d="M640 -50 C 360 -60, 230 90, 280 230 S 480 390, 640 470" opacity=".45" />
          <path d="M640 -70 C 320 -90, 170 80, 220 240 S 440 420, 640 520" opacity=".3" />
        </svg>
        <p className="hs-intro">{PROFILE.summary}</p>
        <h2>Experience</h2>
        {EXPERIENCE.map((entry, i) => (
          <article key={entry.company} className="hs-row">
            <div className="hs-side"><b>{entry.period.replace('Present', 'now')}</b>{entry.location}</div>
            <div>
              <h3>{entry.role}</h3>
              <p className="hs-where">{entry.company}</p>
              {entry.bullets.map((bullet, bi) => (
                <p key={bi} className={bi === 0 ? 'hs-text hs-lead' : 'hs-text'}>{withFigures(bullet)}</p>
              ))}
              {EXPERIENCE_QUESTIONS[i] && (
                <AskTJ question={EXPERIENCE_QUESTIONS[i].query}>{EXPERIENCE_QUESTIONS[i].label}</AskTJ>
              )}
            </div>
          </article>
        ))}
      </section>

      {/* Projects */}
      <section id="projects" className="hs" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 1300px' }}>
        <h2>Selected projects</h2>
        {PROJECTS.map((project, i) => (
          <article key={project.title} className="hs-row hs-project">
            <div className="hs-side">
              <ul aria-label="Built with">{project.tech.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
            <div>
              <h3>{project.href ? <Link to={project.href}>{project.title}</Link> : project.title}</h3>
              <p className="hs-text">{withFigures(project.description)}</p>
              <div className="hs-actions">
                {project.href && (
                  <Link to={project.href} className="hs-link">
                    Read the case study
                    <ArrowRight aria-hidden="true" />
                  </Link>
                )}
                {PROJECT_QUESTIONS[i] && <AskTJ question={PROJECT_QUESTIONS[i].query}>{PROJECT_QUESTIONS[i].label}</AskTJ>}
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Education */}
      <section id="education" className="hs hs-tight" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 230px' }}>
        <h2>Education</h2>
        <div className="hs-row">
          <div className="hs-side"><b>{EDUCATION.period.replace(/[A-Z][a-z]{2} /g, '')}</b></div>
          <div>
            <p className="hs-plain"><strong>{EDUCATION.degree}</strong>, {EDUCATION.school}</p>
          </div>
        </div>
      </section>

      {/* Skills */}
      <section id="tech" className="hs hs-tight" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 650px' }}>
        <h2>Skills &amp; stack</h2>
        {SKILLS.map((group) => (
          <div key={group.category} className="hs-row">
            <div className="hs-side"><b>{group.category}</b></div>
            <div><p className="hs-plain">{group.skills.join(' · ')}</p></div>
          </div>
        ))}
      </section>

      {/* Contact: the page closes back at night, with TJ still on */}
      <footer id="contact" className="hs-close">
        <h2 className="font-display">Let's talk</h2>
        <div className="hs-close-body">
          {PROFILE.photo && <img className="hs-portrait" src={PROFILE.photo} alt={PROFILE.name} width={240} height={240} />}
          <div>
            <p>{PROFILE.availability}</p>
            <div className="hs-close-links">
              <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
              <a href={PROFILE.linkedin} target="_blank" rel="me noopener noreferrer">LinkedIn</a>
              <a href={PROFILE.github} target="_blank" rel="me noopener noreferrer">GitHub</a>
              {PROFILE.resumeUrl && <a href={PROFILE.resumeUrl} download>Résumé (PDF)</a>}
            </div>
            <button type="button" className="hs-close-ask" onClick={() => openChat()}>
              <span className="w-3 h-3 rounded-full bg-lamp-ink/80" aria-hidden="true" />
              Ask TJ <small>text or voice</small>
            </button>
          </div>
        </div>
        <p className="hs-copyright">&copy; {new Date().getFullYear()} {PROFILE.name}</p>
      </footer>
    </main>
  )
}
