import { useState, useEffect, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Sun, Moon, House, ChevronRight } from 'lucide-react'
import { getPageTitles } from './articles/registry'
import { PROFILE } from './cv-data'

/**
 * GlobalNav — theme toggle everywhere, plus a Home › Page breadcrumb on
 * article pages. Deliberately smaller than the original's sticky bar
 * (reference/santiago-original/GlobalNav.tsx): no language toggle, no
 * scroll-spy section label — add those back only if a page needs them.
 */

const PAGE_TITLE = getPageTitles()

function useTheme() {
  const [isDark, setIsDark] = useState(true)

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'))
  }, [])

  useEffect(() => {
    if (localStorage.getItem('theme')) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      setIsDark(e.matches)
      document.documentElement.classList.toggle('dark', e.matches)
      document.documentElement.classList.toggle('light', !e.matches)
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const toggleTheme = useCallback(() => {
    // Kill all transitions for instant theme switch
    document.documentElement.style.setProperty('--theme-transition', 'none')
    document.querySelectorAll('*').forEach(el => {
      (el as HTMLElement).style.transition = 'none'
    })

    const next = !isDark
    setIsDark(next)
    document.documentElement.classList.toggle('dark', next)
    document.documentElement.classList.toggle('light', !next)
    localStorage.setItem('theme', next ? 'dark' : 'light')

    // Re-enable transitions after repaint
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.style.removeProperty('--theme-transition')
        document.querySelectorAll('*').forEach(el => {
          (el as HTMLElement).style.transition = ''
        })
      })
    })
  }, [isDark])

  return { isDark, toggleTheme }
}

export default function GlobalNav() {
  const { isDark, toggleTheme } = useTheme()
  const { pathname } = useLocation()
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  if (!hydrated) return null

  const pageTitle = pathname !== '/' ? PAGE_TITLE[pathname] : undefined

  return (
    <>
    {pageTitle && (
      // left-16 on mobile leaves room for FloatingToc's fixed hamburger (left-4)
      <nav
        aria-label="Breadcrumb"
        data-print-hide
        className="fixed top-4 left-16 xl:left-6 z-50 max-w-[calc(100vw-9rem)] inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-card/90 backdrop-blur-md border border-border shadow-lg text-sm"
      >
        <Link to="/" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors shrink-0">
          <House className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{PROFILE.name}</span>
          <span className="sm:hidden">Home</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" aria-hidden="true" />
        <span className="text-foreground font-medium truncate" aria-current="page">{pageTitle}</span>
      </nav>
    )}
    <div className="fixed top-4 right-6 z-50" data-print-hide>
      <button
        onClick={toggleTheme}
        className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center shadow-lg hover:border-primary/50 hover:shadow-primary/20 hover:shadow-xl transition-colors"
        aria-label="Toggle theme"
      >
        {isDark ? <Sun className="w-5 h-5 text-primary" /> : <Moon className="w-5 h-5 text-primary" />}
      </button>
    </div>
    </>
  )
}
