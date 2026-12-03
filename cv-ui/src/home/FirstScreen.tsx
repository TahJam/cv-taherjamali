/**
 * The first screen: the Automated Light (docs/plans/phase-9-redesign-automated-light.md, Step 3).
 *
 * The tagline in the sky; TJ's lamp on the horizon with its greeting in first person; on the sea, the
 * ask-or-talk controls and TJ's latest answer, given in place. The conversation is the shared one
 * (ChatProvider), so it continues in the docked panel once the visitor scrolls on. While voice is on, the
 * lamp is TJ's voice: it listens and speaks, and the greeting becomes a rolling caption.
 */
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ArrowRight, Check, Copy, Mic } from 'lucide-react'
import { PROFILE, EXPERIENCE } from '../cv-data'
import { useChat } from '../chat/chat-context'
import { CHAT_STRINGS } from '../chat/chat-strings'
import MessageMarkdown from '../chat/MessageMarkdown'
import { goToSource, sourceLabel } from '../chat/sources'
import { articleRegistry } from '../articles/registry'
import './first-screen.css'

const NAV_BEFORE = [
  { href: '#experience', label: 'Experience' },
  { href: '#projects', label: 'Projects' },
] as const
const NAV_AFTER = [
  { href: '#tech', label: 'Skills' },
  { href: '#contact', label: 'Contact' },
] as const

/** The first three of the chat's own suggested questions */
const SUGGESTIONS = CHAT_STRINGS.prompts.slice(0, 3).map((p) => p.query)

const VOICE_STATUS: Record<string, string> = {
  connecting: 'Connecting…',
  listening: 'Listening',
  thinking: 'Thinking…',
  speaking: 'TJ is speaking',
}

function CopyEmail() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])
  return (
    <span className="fs-copy">
      <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(PROFILE.email)
            setCopied(true)
          } catch { /* clipboard blocked: the mailto link beside it still works */ }
        }}
        aria-label={copied ? 'Email address copied' : 'Copy email address'}
      >
        {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
        <span className="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</span>
      </button>
    </span>
  )
}

/** While voice is on, feed the lamp the live mic / voice levels as CSS variables (no React re-render). */
function useLampLevels(rootRef: React.RefObject<HTMLElement | null>, active: boolean, getIn: () => number, getOut: () => number) {
  // The getters are new functions on every render, and the caption re-renders this screen almost every
  // frame while TJ speaks. Read them through refs so the loop (and its smoothing) runs for the whole
  // session instead of restarting from zero on each render.
  const getInRef = useRef(getIn)
  const getOutRef = useRef(getOut)
  useEffect(() => {
    getInRef.current = getIn
    getOutRef.current = getOut
  })
  useEffect(() => {
    const root = rootRef.current
    if (!active || !root) return
    let raf = 0
    let si = 0
    let so = 0
    const tick = () => {
      si += (getInRef.current() - si) * 0.2
      so += (getOutRef.current() - so) * 0.2
      root.style.setProperty('--in', si.toFixed(3))
      root.style.setProperty('--out', so.toFixed(3))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      root.style.setProperty('--in', '0')
      root.style.setProperty('--out', '0')
    }
  }, [rootRef, active])
}

export default function FirstScreen() {
  const chat = useChat()
  const { messages, isLoading, isStreaming, voice, voiceActive } = chat
  const navigate = useNavigate()
  const location = useLocation()
  const rootRef = useRef<HTMLElement>(null)
  const [input, setInput] = useState('')

  // The beam pauses while the first screen is off screen
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const io = new IntersectionObserver(([e]) => root.classList.toggle('is-offscreen', !e.isIntersecting))
    io.observe(root)
    return () => io.disconnect()
  }, [])

  useLampLevels(rootRef, voiceActive, voice.getInputLevel, voice.getOutputLevel)

  /** Sends a question; true if it went. Only the field's own question clears the field (a suggestion leaves
   *  the visitor's draft alone). */
  const ask = (text: string): boolean => {
    // A voice session only learns the conversation when it starts, and its transcript joins the thread when
    // it ends, so a typed question mid-voice would land out of order. The panel hides its input for the same
    // reason.
    if (voiceActive) return false
    return chat.send(text.trim())
  }

  // The latest exchange: the last question and TJ's answer to it
  let lastUser = -1
  for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role === 'user') { lastUser = i; break }
  const question = lastUser >= 0 ? messages[lastUser] : null
  const answer = lastUser >= 0 ? messages[lastUser + 1] : undefined
  const answering = isLoading && (!answer || answer.content === '')
  const streamingAnswer = isStreaming && lastUser + 1 === messages.length - 1
  const earlier = messages.filter((m) => m.role === 'user').length > 1

  const voiceStatus = voice.state.status
  const voiceState = voiceActive && voiceStatus !== 'idle' && voiceStatus !== 'error' ? voiceStatus : undefined
  const voiceError = voiceActive && voice.state.error
    ? CHAT_STRINGS.voiceErrors[voice.state.error as keyof typeof CHAT_STRINGS.voiceErrors] ?? CHAT_STRINGS.voiceErrors.connection
    : null
  const liveStatus = voice.isSearching ? 'Searching Taher’s work…' : VOICE_STATUS[voiceStatus] ?? ''

  const role = EXPERIENCE[0]

  return (
    <header ref={rootRef} className="fs" data-voice={voiceState}>
      <nav className="fs-nav" aria-label="Sections">
        <Link className="fs-wordmark" to="/">{PROFILE.name}</Link>
        <ul>
          {NAV_BEFORE.map((n) => <li key={n.href}><a href={n.href}>{n.label}</a></li>)}
          <li>
            {/* the two case studies are the proof: one click from the first screen */}
            <details className="fs-cases">
              <summary>Case studies</summary>
              <ul>
                {articleRegistry.map((a) => <li key={a.slug}><Link to={`/${a.slug}`}>{a.title}</Link></li>)}
              </ul>
            </details>
          </li>
          {NAV_AFTER.map((n) => <li key={n.href}><a href={n.href}>{n.label}</a></li>)}
        </ul>
      </nav>

      <div className="fs-sky">
        <div className="fs-light" aria-hidden="true" data-print-hide><div className="fs-beam" /></div>
        <h1>{PROFILE.tagline}</h1>
        <p className="fs-summary">{PROFILE.summary}</p>

        <div className="fs-tj">
          <span className="fs-lamp" aria-hidden="true" />
          {voiceActive ? (
            <p className="fs-live">
              {/* only the status is announced: the caption changes almost every frame while TJ speaks, and his
                  audio already says it (the transcript joins the conversation when voice ends). As in VoiceOrb. */}
              <span className="fs-live-status" aria-live="polite">{voiceError ? 'Voice is off' : liveStatus}</span>
              <span className="fs-live-words"><span>{voice.liveTranscript}</span></span>
            </p>
          ) : (
            <p className="fs-says">
              I'm <b>TJ</b>, Taher's AI. Ask me anything about his work. Type it, or just say it out loud.
            </p>
          )}
        </div>
      </div>

      <div className="fs-sea">
        <div>
          <form
            className="fs-ask"
            data-chat-cta
            data-print-hide
            onSubmit={(e) => { e.preventDefault(); if (ask(input)) setInput('') }}
          >
            <div className="fs-ask-row">
              <div className="fs-field">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="What did Taher build at Apple?"
                  aria-label="Ask TJ about Taher's work"
                  disabled={isLoading || voiceActive}
                  enterKeyHint="send"
                  autoComplete="off"
                />
                <button type="submit" className="fs-btn fs-btn-send" disabled={isLoading || voiceActive || !input.trim()}>
                  <ArrowRight aria-hidden="true" />
                  <span>Ask</span>
                </button>
              </div>
              {voiceActive ? (
                <button type="button" className="fs-btn fs-btn-end" onClick={chat.endVoice}>End voice</button>
              ) : voice.isSupported && (
                // no mic or WebSocket in this browser: offer typing only, as the panel does
                <button type="button" className="fs-btn fs-btn-talk" onClick={chat.startVoice}>
                  <Mic aria-hidden="true" />
                  Talk to TJ
                </button>
              )}
            </div>
            {voiceError && <p className="fs-voice-error" role="alert">{voiceError}</p>}
            {chat.showPrompts && !question && !voiceActive && (
              <ul className="fs-suggest" aria-label="Suggested questions">
                {SUGGESTIONS.map((q) => (
                  <li key={q}><button type="button" onClick={() => ask(q)} disabled={isLoading}>{q}</button></li>
                ))}
              </ul>
            )}
          </form>

          {question && (
            <section className="fs-exchange" aria-label="TJ's latest answer">
              <p className="fs-question">{question.content}</p>
              <div className="fs-answer">
                <span className="fs-dot" aria-hidden="true" />
                <div className="fs-answer-body" aria-live="polite" aria-busy={streamingAnswer || answering || undefined}>
                  {answering ? (
                    <p className="fs-thinking">TJ is thinking…</p>
                  ) : answer ? (
                    <>
                      <MessageMarkdown
                        content={answer.content}
                        streaming={streamingAnswer}
                        strongClass=""
                        linkClass="underline"
                        paragraphClass="mb-3 last:mb-0"
                      />
                      {answer.ragSources && answer.ragSources.length > 0 && !isLoading && !isStreaming && (
                        <div className="fs-sources" aria-label="Sources">
                          {answer.ragSources.map((source, si) => (
                            <button
                              type="button"
                              key={`${source.article_id}-${source.section_id}-${si}`}
                              onClick={() => goToSource(source, { pathname: location.pathname, navigate })}
                            >
                              {sourceLabel(source)}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : null}
                  {(answer?.failed || earlier) && !isLoading && (
                    <div className="fs-more">
                      {answer?.failed && <button type="button" onClick={chat.retryLast}>{CHAT_STRINGS.retry}</button>}
                      {answer?.failed && <a href={`mailto:${PROFILE.email}`}>{CHAT_STRINGS.emailInstead}</a>}
                      {earlier && <button type="button" onClick={() => chat.setIsOpen(true)}>See the whole conversation</button>}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="fs-byline">
          {PROFILE.photo && <img className="fs-portrait" src={PROFILE.photo} alt={PROFILE.name} width={128} height={128} />}
          <div><strong>{PROFILE.title}</strong> · {role.company} · {PROFILE.location}</div>
          <div>{PROFILE.availability}</div>
          <div className="fs-links">
            <CopyEmail />
            <a href={PROFILE.github} target="_blank" rel="me noopener noreferrer">GitHub</a>
            <a href={PROFILE.linkedin} target="_blank" rel="me noopener noreferrer">LinkedIn</a>
            {PROFILE.resumeUrl && <a href={PROFILE.resumeUrl} download>Résumé (PDF)</a>}
          </div>
        </div>
      </div>
    </header>
  )
}
