import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  X,
  Send,
  Loader2,
  Briefcase,
  Rocket,
  HelpCircle,
  Mail,
  ChevronDown,
  FileText,
  Mic,
  PhoneOff,
  RotateCcw,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useNavigate, useLocation } from 'react-router-dom';
import { getSectionLabels, getPageTitles } from './articles/registry';
import type { RagSource } from './types';
import { useVoiceMode } from './useVoiceMode';
import VoiceOrb from './VoiceOrb';
import { OPEN_CHAT_EVENT, type OpenChatDetail } from './open-chat';

// English-only chat UI strings. This used to come from src/i18n.ts (bilingual,
// removed in Phase 1) — inlined here since it's ~15 strings for a
// single-language site, not worth a translation layer.
const CHAT_STRINGS = {
  title: 'TJ',
  launcherLabel: "Ask TJ, Taher's AI, about his work",
  subtitle: 'Ask me about my experience',
  greeting: "Hi! I'm **TJ**, the AI version of Taher. Ask me anything: experience, projects, what drives me.",
  placeholder: 'Type your question...',
  error: "That message didn't go through.",
  offline: "You're offline, so that message didn't go through. Reconnect and try again.",
  retry: 'Try again',
  emailInstead: 'Email Taher instead',
  contactCtaTitle: 'Want to talk directly?',
  email: 'taher2152@gmail.com',
  typingIndicator: 'Typing...',
  voiceStart: 'Talk to TJ',
  voiceEnd: 'End voice',
  voiceStatus: {
    connecting: 'Connecting…',
    listening: 'Listening',
    thinking: 'Thinking…',
    speaking: 'Speaking',
    idle: 'Tap to start',
    error: 'Something went wrong',
  },
  voiceErrors: {
    micDenied: 'Microphone access was denied. Enable it in your browser settings to use voice.',
    rateLimited: "You've hit the limit of 3 voice sessions per day. The text chat is still open.",
    unsupported: "This browser doesn't support voice mode. Try the text chat instead.",
    connection: 'Voice connection failed. Please try again.',
  },
  prompts: [
    { icon: 'briefcase', label: 'AI Experience', query: "What is Taher's experience with AI and automation?" },
    { icon: 'rocket', label: 'Top Projects', query: "What are Taher's most notable projects?" },
    { icon: 'help', label: 'Why hire him?', query: 'Why should I hire Taher?' },
    { icon: 'mail', label: 'Contact', query: 'How can I contact Taher?' },
  ],
}



interface Message {
  role: 'user' | 'assistant';
  content: string;
  ragSources?: RagSource[];
  ragDegraded?: boolean;
  /** Set on the assistant bubble that replaced a reply which never arrived. */
  failed?: boolean;
}

/** History sent to the API: drops failed replies and the question each one belongs to, so a
 *  retry (or the next question) never carries the error text or a duplicate question. */
function historyForApi(list: Message[], greeting: string): Message[] {
  return list.filter(
    (m, i) =>
      !m.failed &&
      !(m.role === 'user' && list[i + 1]?.failed) &&
      (m.role !== 'assistant' || m.content !== greeting),
  );
}

const PromptIcon = ({ icon }: { icon: string }) => {
  const icons = {
    briefcase: Briefcase,
    rocket: Rocket,
    help: HelpCircle,
    mail: Mail,
  };
  const Icon = icons[icon as keyof typeof icons] || HelpCircle;
  return <Icon className="w-3.5 h-3.5" aria-hidden="true" />;
};

// Hook para detectar móvil
function useIsMobile() {
  // Read the width up front (this widget is client-only) so the first paint is already right.
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
}

/** Auto-close unclosed bold markers for progressive markdown rendering during streaming */
function autoCloseMarkdown(text: string): string {
  const boldCount = (text.match(/\*\*/g) || []).length;
  if (boldCount % 2 === 1) text += '**';
  return text;
}

/** Convert bare URLs in text to markdown links so ReactMarkdown renders them */
function linkifyUrls(text: string): string {
  // First: fix malformed markdown links — [text](url without closing )
  let fixed = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)(?:\)\s*)?/g,
    (_match, label, url) => {
      const cleanUrl = url.replace(/[.,;:!?]+$/, '');
      return `[${label}](${cleanUrl})`;
    },
  );

  // Then: linkify bare URLs not already inside markdown link syntax
  fixed = fixed.replace(
    /(https?:\/\/[^\s)]+|(?:[\w-]+\.)+(?:io|com|org|net|dev|app|co)(?:\/[^\s)]*)?)/g,
    (match, _url, offset) => {
      // Skip if inside a markdown link: check for [...]( before or [ before
      const before = fixed.slice(Math.max(0, offset - 200), offset);
      if (/\]\($/.test(before)) return match;
      if (/\[[^\]]*$/.test(before)) return match;
      return `[${match}](${match.startsWith('http') ? match : `https://${match}`})`;
    },
  );

  return fixed;
}

const STORAGE_KEY = 'tj-chat';

function loadSession(fallbackGreeting: string): { messages: Message[]; sessionId: string; showPrompts: boolean } {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data.messages) && data.messages.length > 0 && typeof data.sessionId === 'string') {
        const hasUserMessages = data.messages.some((m: Message) => m.role === 'user');
        return { messages: data.messages, sessionId: data.sessionId, showPrompts: !hasUserMessages };
      }
    }
  } catch { /* ignore corrupt storage */ }
  const sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return { messages: [{ role: 'assistant', content: fallbackGreeting }], sessionId, showPrompts: true };
}

function saveSession(messages: Message[], sessionId: string) {
  try {
    // Don't persist empty assistant messages (loading placeholders)
    const clean = messages.filter((m) => m.content !== '');
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ messages: clean, sessionId }));
  } catch { /* storage full or unavailable */ }
}

export default function FloatingChat() {
  const t = CHAT_STRINGS;
  const [isOpen, setIsOpen] = useState(() => window.location.hash === '#chat');
  // A question handed over by a page (open-chat.ts), sent once the chat is idle
  const [pendingQuery, setPendingQuery] = useState<string | null>(null);

  // Open chat when navigating to #chat, or when a page CTA asks (App's "Ask my AI" button)
  useEffect(() => {
    const onHash = () => { if (window.location.hash === '#chat') setIsOpen(true) }
    const onOpen = (e: Event) => {
      setIsOpen(true)
      const query = (e as CustomEvent<OpenChatDetail | undefined>).detail?.query?.trim()
      if (query) setPendingQuery(query)
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener(OPEN_CHAT_EVENT, onOpen)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener(OPEN_CHAT_EVENT, onOpen)
    }
  }, [])

  const [immersive, setImmersive] = useState(false);

  // Hide when immersive mode is active (architecture diagram, etc.)
  useEffect(() => {
    const onImmersive = (e: Event) => setImmersive((e as CustomEvent).detail?.active ?? false)
    window.addEventListener('immersive', onImmersive)
    return () => window.removeEventListener('immersive', onImmersive)
  }, [])

  const [session] = useState(() => loadSession(t.greeting));
  const [messages, setMessages] = useState<Message[]>(session.messages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showPrompts, setShowPrompts] = useState(session.showPrompts);
  const [sessionId] = useState(session.sessionId);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Word-by-word streaming refs
  const fullTextRef = useRef('');        // full accumulated text from SSE
  const drainPosRef = useRef(0);         // how far we've rendered into fullTextRef
  const isStreamingRef = useRef(false);
  const drainTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingRagSourcesRef = useRef<RagSource[]>([]);
  const pendingRagDegradedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  // Scroll-up detection: don't yank user back down during streaming
  const isAtBottomRef = useRef(true);

  const isMobile = useIsMobile();
  const reduceMotion = useReducedMotion();


  // --- Voice mode (Phase 5b) ---
  const voice = useVoiceMode();
  const [voiceActive, setVoiceActive] = useState(false);
  const voiceStatus = voice.state.status;

  // Fold the spoken exchange back into the text conversation when voice ends,
  // so the two modes are one continuous conversation rather than two.
  const endVoice = () => {
    const spoken = voice.state.transcript;
    voice.stop();
    setVoiceActive(false);
    if (spoken.length > 0) {
      setMessages((prev) => [
        ...prev,
        ...spoken.map((e) => ({ role: e.role, content: e.text }) as Message),
      ]);
      setShowPrompts(false);
    }
  };

  const startVoice = () => {
    setVoiceActive(true);
    voice.start(
      messages.filter((m) => m.content && m.content !== t.greeting),
      sessionId,
      location.pathname,
    );
  };

  // A failed session shouldn't strand the user in the orb view.
  useEffect(() => {
    if (voiceActive && voiceStatus === 'error') {
      const id = setTimeout(() => setVoiceActive(false), 3500);
      return () => clearTimeout(id);
    }
  }, [voiceActive, voiceStatus]);

  // Emit chatToggle event for ambient music ducking
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('chatToggle', { detail: { open: isOpen } }));
  }, [isOpen]);

  const userMessageCount = messages.filter((m) => m.role === 'user').length;

  // Cleanup drain timer on unmount
  useEffect(() => {
    return () => {
      if (drainTimerRef.current) clearInterval(drainTimerRef.current);
    };
  }, []);

  // Track whether user has scrolled up (to suppress auto-scroll during streaming)
  useEffect(() => {
    const container = chatContainerRef.current?.querySelector('.custom-scrollbar');
    if (!container) return;
    const onScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      isAtBottomRef.current = scrollHeight - scrollTop - clientHeight < 40;
    };
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, [isOpen]);

  // Scroll automático: only if user hasn't scrolled up
  useEffect(() => {
    if (!isOpen || !isAtBottomRef.current) return;
    messagesEndRef.current?.scrollIntoView({
      behavior: isLoading || isStreaming ? 'instant' : 'smooth',
      block: 'end'
    });
  }, [messages, isLoading, isStreaming, isOpen]);

  // Focus en input al abrir
  useEffect(() => {
    if (isOpen && !isMobile) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMobile]);

  // Escuchar evento global para abrir chat desde otros componentes
  useEffect(() => {
    const handleOpenChat = () => setIsOpen(true);
    window.addEventListener('openChat', handleOpenChat);
    return () => window.removeEventListener('openChat', handleOpenChat);
  }, []);

  // Bloquear scroll del body cuando el chat está abierto en móvil
  useEffect(() => {
    if (isMobile && isOpen) {
      const scrollY = window.scrollY;
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = `-${scrollY}px`;

      // Prevenir cualquier scroll del body
      const preventScroll = (e: TouchEvent) => {
        if (!(e.target as HTMLElement).closest('.custom-scrollbar')) {
          e.preventDefault();
        }
      };
      document.addEventListener('touchmove', preventScroll, { passive: false });

      return () => {
        document.removeEventListener('touchmove', preventScroll);
        document.body.style.overflow = '';
        document.body.style.position = '';
        document.body.style.width = '';
        document.body.style.top = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [isMobile, isOpen]);

  // Persist messages to sessionStorage
  useEffect(() => {
    if (!isLoading) {
      saveSession(messages, sessionId);
    }
  }, [messages, isLoading, sessionId]);

  const navigate = useNavigate();
  const location = useLocation();

  // On phones, a page's own "ask the AI" CTA ([data-chat-cta]) stands in for the launcher while it's
  // on screen, so the fixed circle doesn't sit on top of the hero's links. Pages without one keep it.
  // null = not measured yet: keep the launcher hidden on phones until we know, so it never flashes in.
  const [ctaInView, setCtaInView] = useState<boolean | null>(null);
  useEffect(() => {
    const cta = document.querySelector('[data-chat-cta]');
    if (!cta) { setCtaInView(false); return; }
    const io = new IntersectionObserver(([entry]) => setCtaInView(entry.isIntersecting));
    io.observe(cta);
    return () => io.disconnect();
  }, [location.pathname]);
  const hideLauncher = isMobile && ctaInView !== false && !isOpen;

  /** Drain fullTextRef character-by-character for smooth typing effect */
  const startDrain = () => {
    if (drainTimerRef.current) return; // already draining
    drainTimerRef.current = setInterval(() => {
      const full = fullTextRef.current;
      const pos = drainPosRef.current;

      if (pos < full.length) {
        drainPosRef.current = pos + 1;

        const currentText = full.slice(0, drainPosRef.current);
        const sources = pendingRagSourcesRef.current;
        const degraded = pendingRagDegradedRef.current;
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = {
            role: 'assistant',
            content: currentText,
            ragSources: sources.length > 0 ? sources : undefined,
            ragDegraded: degraded || undefined,
          };
          return newMessages;
        });
      } else if (!isStreamingRef.current) {
        // Fully drained and stream done — stop
        if (drainTimerRef.current) {
          clearInterval(drainTimerRef.current);
          drainTimerRef.current = null;
        }
        setIsStreaming(false);
      }
      // pos === full.length but stream active — wait for more text
    }, 30);
  };

  const sendMessage = async (messageText?: string, baseHistory?: Message[]) => {
    const text = messageText || input.trim();
    if (!text || isLoading) return;

    if (!baseHistory) setInput('');
    setShowPrompts(false);
    setMessages((prev) => [...(baseHistory ?? prev), { role: 'user', content: text }]);
    setIsLoading(true);

    // Reset streaming state
    fullTextRef.current = '';
    drainPosRef.current = 0;
    isStreamingRef.current = false;
    pendingRagSourcesRef.current = [];
    pendingRagDegradedRef.current = false;
    if (drainTimerRef.current) {
      clearInterval(drainTimerRef.current);
      drainTimerRef.current = null;
    }

    // Add empty assistant message BEFORE fetch so loading indicator shows
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    try {
      if (!navigator.onLine) {
        throw new Error('offline');
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi([...(baseHistory ?? messages), { role: 'user', content: text }], t.greeting),
          sessionId,
          currentPage: location.pathname,
        }),
      });

      if (!response.ok) throw new Error('Failed to send message');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error('No reader available');

      let buffer = '';
      let fullText = '';
      let currentEventType = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Process complete lines only
        let newlineIndex;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);

          // Parse SSE event type
          if (line.startsWith('event: ')) {
            currentEventType = line.slice(7);
            continue;
          }

          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.slice(6));

              if (currentEventType === 'rag-sources') {
                pendingRagSourcesRef.current = data as RagSource[];
                currentEventType = '';
                continue;
              }

              if (currentEventType === 'rag-status') {
                pendingRagDegradedRef.current = data.status === 'degraded';
                currentEventType = '';
                continue;
              }

              currentEventType = '';

              if (data.text) {
                if (data.replace) {
                  // Leak blocked — bypass buffer, render immediately
                  fullText = data.text;
                  fullTextRef.current = data.text;
                  drainPosRef.current = data.text.length;
                  const sources = pendingRagSourcesRef.current;
                  const degraded = pendingRagDegradedRef.current;
                  setMessages((prev) => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1] = {
                      role: 'assistant',
                      content: data.text,
                      ragSources: sources.length > 0 ? sources : undefined,
                      ragDegraded: degraded || undefined,
                    };
                    return newMessages;
                  });
                } else {
                  // First chunk — activate streaming
                  if (!isStreamingRef.current) {
                    isStreamingRef.current = true;
                    setIsStreaming(true);
                  }

                  fullText += data.text;
                  fullTextRef.current = fullText;
                  startDrain();
                }
              }
            } catch {
              // Skip malformed JSON
              currentEventType = '';
            }
          }
        }
      }

      // Stream ended — signal drain to flush remaining words
      isStreamingRef.current = false;

      // Fallback: if stream ended but no text was received, show error
      if (!fullText) {
        const errorMsg = t.error;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && last.content === '') {
            return [
              ...prev.slice(0, -1),
              { role: 'assistant', content: errorMsg, failed: true },
            ];
          }
          return prev;
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      const isOffline = !navigator.onLine || (err instanceof Error && err.message === 'offline');
      const errorMsg = isOffline ? t.offline : t.error;
      // Clear streaming state on error
      fullTextRef.current = '';
      drainPosRef.current = 0;
      if (drainTimerRef.current) {
        clearInterval(drainTimerRef.current);
        drainTimerRef.current = null;
      }
      setIsStreaming(false);
      isStreamingRef.current = false;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant' && last.content === '') {
          return [
            ...prev.slice(0, -1),
            { role: 'assistant', content: errorMsg, failed: true },
          ];
        }
        return [...prev, { role: 'assistant', content: errorMsg, failed: true }];
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Send a handed-over question exactly once, waiting out any reply still in flight
  useEffect(() => {
    if (!pendingQuery || isLoading) return
    setPendingQuery(null)
    sendMessage(pendingQuery)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery, isLoading])

  const handlePromptClick = (query: string) => {
    sendMessage(query);
  };

  // Re-send the question whose reply failed, without the failed pair in the history.
  const retryLast = () => {
    const last = messages.length - 1;
    const question = messages[last - 1];
    if (!messages[last]?.failed || question?.role !== 'user') return;
    sendMessage(question.content, messages.slice(0, last - 1));
  };

  if (immersive) return null;

  return (
    <>
      {/* Chat Button — hidden on phones while the page's own chat CTA is on screen */}
      <AnimatePresence>
      {!hideLauncher && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          onClick={() => {
            if (isOpen) abortRef.current?.abort();
            setIsOpen(!isOpen);
          }}
          data-print-hide
          className="group/launcher fixed z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow"
          style={{
            bottom: 'max(1.5rem, env(safe-area-inset-bottom, 0px) + 0.5rem)',
            right: 'max(1.5rem, env(safe-area-inset-right, 0px) + 0.5rem)',
          }}
          aria-label={isOpen ? 'Close chat with TJ' : t.launcherLabel}
        >
          {/* Says what the circle is: an AI that answers questions about Taher, not a live human chat */}
          {!isOpen && (
            <span
              aria-hidden="true"
              className="hidden sm:block pointer-events-none absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-card border border-border px-3 py-1.5 text-sm font-medium text-foreground shadow-lg opacity-0 translate-x-1 transition-all duration-200 group-hover/launcher:opacity-100 group-hover/launcher:translate-x-0 group-focus-visible/launcher:opacity-100 group-focus-visible/launcher:translate-x-0"
            >
              {t.launcherLabel}
            </span>
          )}
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full h-full rounded-full bg-gradient-theme flex items-center justify-center"
              >
                <X className="w-6 h-6 text-white" aria-hidden="true" />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="relative w-full h-full"
              >
                {/* Avatar — monogram placeholder until a real headshot is wired in (same as hero) */}
                <div
                  className="w-full h-full rounded-full bg-gradient-theme flex items-center justify-center text-white font-display font-bold text-lg"
                  aria-hidden="true"
                >
                  TJ
                </div>
                {/* Pulse ring: a short "this is here" hint after the launcher appears (two
                    ripples, then gone), not a loop competing with the page. Not rendered under
                    reduced motion, where MotionConfig would still animate its opacity. */}
                {!reduceMotion && <motion.div
                  className="absolute inset-0 rounded-full border-2 border-primary pointer-events-none"
                  initial={{ scale: 1, opacity: 0 }}
                  animate={{
                    scale: [1, 1.25],
                    opacity: [0.6, 0],
                  }}
                  transition={{
                    duration: 1.4,
                    delay: 1.2,
                    repeat: 1,
                    repeatDelay: 0.4,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      )}
      </AnimatePresence>

      {/* Chat Panel - Fullscreen en móvil, flotante en desktop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={chatContainerRef}
            role="dialog"
            data-print-hide
            aria-modal="true"
            aria-label="Chat with TJ"
            initial={isMobile ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.95 }}
            animate={isMobile ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={isMobile ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.95 }}
            transition={isMobile ? { duration: 0.2, ease: 'easeOut' } : { type: 'spring', stiffness: 300, damping: 30 }}
            className={`fixed z-50 flex flex-col bg-card border-border shadow-2xl ${
              isMobile
                ? 'inset-0 h-dvh rounded-none border-0 overscroll-contain'
                : 'bottom-24 right-6 w-[360px] max-w-[calc(100vw-3rem)] h-[500px] max-h-[calc(100vh-8rem)] rounded-2xl border overflow-hidden'
            }`}
          >
            {/* Header - con avatar y botón de cerrar en móvil */}
            <div
              className="p-4 border-b border-border bg-gradient-theme-10 flex items-center justify-between"
              style={
                isMobile
                  ? { paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))' }
                  : undefined
              }
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full bg-gradient-theme flex items-center justify-center text-white font-display font-bold text-sm ring-2 ring-primary/20"
                  aria-hidden="true"
                >
                  TJ
                </div>
                <div>
                  <h3 className="font-display font-semibold text-foreground">
                    {t.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t.subtitle}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {voice.isSupported && !voiceActive && (
                  <button
                    onClick={startVoice}
                    className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                    aria-label={t.voiceStart}
                    title={t.voiceStart}
                  >
                    <Mic className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
                {isMobile && (
                  <button
                    onClick={() => {
                      abortRef.current?.abort();
                      setIsOpen(false);
                    }}
                    className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    aria-label="Close chat"
                  >
                    <ChevronDown className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {voiceActive ? (
              /* ---------- Voice mode ---------- */
              <div className="flex-1 flex flex-col items-center justify-center gap-5 p-6 overflow-y-auto">
                <VoiceOrb
                  status={voiceStatus}
                  getInputLevel={voice.getInputLevel}
                  getOutputLevel={voice.getOutputLevel}
                  remainingSeconds={voice.state.remainingSeconds}
                  transcript={voice.liveTranscript}
                  statusText={
                    voice.isSearching
                      ? 'Searching my portfolio…'
                      : t.voiceStatus[voiceStatus]
                  }
                  isMobile={isMobile}
                />

                {voice.state.error && (
                  <p className="text-sm text-center text-muted-foreground max-w-xs" role="alert">
                    {t.voiceErrors[voice.state.error as keyof typeof t.voiceErrors] ?? t.voiceErrors.connection}
                  </p>
                )}

                {/* RAG source badges surfaced by search_portfolio during the call */}
                {voice.voiceSources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {voice.voiceSources.map((source, si) => {
                      const targetPath = source.page_path;
                      const articleName =
                        getPageTitles()[targetPath] ||
                        source.article_id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
                      return (
                        <button
                          key={`${source.article_id}-${source.section_id}-${si}`}
                          onClick={() => {
                            if (!targetPath) return;
                            if (isMobile) setIsOpen(false);
                            navigate(targetPath + (source.section_anchor || ''));
                          }}
                          className="flex items-center gap-1.5 rounded-full font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors px-3 py-1.5 text-xs"
                        >
                          <FileText className="w-3 h-3 shrink-0" aria-hidden="true" />
                          {articleName}
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  onClick={endVoice}
                  className="flex items-center gap-2 rounded-xl bg-muted hover:bg-muted/70 border border-border text-foreground transition-colors px-4 py-2.5 text-sm font-medium"
                  aria-label={t.voiceEnd}
                >
                  <PhoneOff className="w-4 h-4" aria-hidden="true" />
                  {t.voiceEnd}
                </button>
              </div>
            ) : (
              <>
            {/* Messages */}
            <div
              aria-live="polite"
              className={`flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar overscroll-contain ${
                isMobile ? 'pb-2' : ''
              }`}
            >
              {messages.map((message, i) =>
                // Skip empty assistant messages (they show the loading indicator instead)
                message.role === 'assistant' &&
                message.content === '' ? null : (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className="max-w-[85%]">
                      {/* Degradation banner */}
                      {message.role === 'assistant' && message.ragDegraded && (
                        <div className={`mb-1 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 ${isMobile ? 'text-xs' : 'text-[11px]'}`}>
                          Answering without full access to my articles.
                        </div>
                      )}
                      <div
                        className={`px-4 py-2.5 rounded-2xl leading-relaxed ${
                          message.role === 'user'
                            ? 'bg-gradient-theme text-white rounded-br-md'
                            : 'bg-muted text-foreground rounded-bl-md'
                        } ${isMobile ? 'text-base' : 'text-sm'} ${
                          isStreaming && i === messages.length - 1 && message.role === 'assistant'
                            ? 'streaming-cursor'
                            : ''
                        }`}
                        aria-busy={isStreaming && i === messages.length - 1 && message.role === 'assistant' ? true : undefined}
                      >
                        {message.role === 'assistant' ? (
                          <ReactMarkdown
                            components={{
                              strong: ({ children }) => (
                                <strong className="font-semibold text-primary">
                                  {children}
                                </strong>
                              ),
                              p: ({ children }) => (
                                <p className="mb-3 last:mb-0">{children}</p>
                              ),
                              a: ({ href, children }) => (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary underline hover:text-primary/80 transition-colors"
                                >
                                  {children}
                                </a>
                              ),
                            }}
                            urlTransform={(url) => {
                              // Auto-linkify emails
                              if (url.includes('@') && !url.startsWith('mailto:')) {
                                return `mailto:${url}`;
                              }
                              // Add https:// if missing
                              if (!url.startsWith('http') && !url.startsWith('mailto:')) {
                                return `https://${url}`;
                              }
                              return url;
                            }}
                          >
                            {linkifyUrls(
                              isStreaming && i === messages.length - 1
                                ? autoCloseMarkdown(message.content)
                                : message.content
                            )}
                          </ReactMarkdown>
                        ) : (
                          message.content
                        )}
                      </div>
                      {/* Failed reply: re-send the same question, or reach Taher directly */}
                      {message.failed && (
                        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2 px-1 ${isMobile ? 'text-sm' : 'text-xs'}`}>
                          {i === messages.length - 1 && !isLoading && (
                            <button
                              onClick={retryLast}
                              className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/40 active:bg-primary/30 transition-colors duration-200 ${
                                isMobile ? 'px-4 py-2 min-h-[44px]' : 'px-3 py-1'
                              }`}
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              {t.retry}
                            </button>
                          )}
                          <a
                            href={`mailto:${t.email}`}
                            className="text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
                          >
                            {t.emailInstead}
                          </a>
                        </div>
                      )}
                      {/* RAG source badges — shown after streaming completes */}
                      {message.role === 'assistant' && message.ragSources && message.ragSources.length > 0 && !isLoading && !isStreaming && (
                        <div className="flex flex-wrap gap-1.5 mt-2 px-1">
                          {message.ragSources.map((source, si) => {
                            const targetPath = source.page_path;
                            const sectionLabels = getSectionLabels()[targetPath] || {};
                            const anchorId = source.section_anchor.replace(/^#/, '');
                            const sectionName = sectionLabels[anchorId] || '';
                            const articleName = getPageTitles()[targetPath] || source.article_id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                            const isCurrentPage = location.pathname === targetPath;

                            return (
                              <button
                                key={`${source.article_id}-${source.section_id}-${si}`}
                                onClick={() => {
                                  if (isCurrentPage && source.section_anchor) {
                                    const el = document.querySelector(source.section_anchor);
                                    if (el instanceof HTMLElement) {
                                      el.scrollIntoView({ behavior: 'instant' });
                                      el.classList.remove('hash-highlight');
                                      void el.offsetWidth;
                                      el.classList.add('hash-highlight');
                                      el.addEventListener('animationend', () => el.classList.remove('hash-highlight'), { once: true });
                                    }
                                  } else if (targetPath) {
                                    if (isMobile) setIsOpen(false);
                                    navigate(targetPath + (source.section_anchor || ''));
                                  }
                                }}
                                className={`flex items-start gap-1.5 rounded-full font-medium text-left bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/40 active:bg-primary/30 transition-colors duration-200 ${
                                  isMobile
                                    ? 'px-3 py-1.5 text-xs'
                                    : 'px-2.5 py-1 text-[10px]'
                                }`}
                              >
                                <FileText className="w-3 h-3 shrink-0" />
                                {articleName}{sectionName ? ` · ${sectionName}` : ''}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ),
              )}

              {/* Quick Prompts - animación estilo Story, colores originales */}
              {showPrompts && !isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className={`flex flex-wrap gap-2 pt-2 ${isMobile ? 'gap-2.5' : ''}`}
                >
                  {t.prompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handlePromptClick(prompt.query)}
                      className={`flex items-center gap-1.5 rounded-full font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/40 active:bg-primary/30 transition-colors duration-200 ${
                        isMobile
                          ? 'px-4 py-2.5 text-sm min-h-[44px]'
                          : 'px-3 py-1.5 text-xs'
                      }`}
                    >
                      <PromptIcon icon={prompt.icon} />
                      {prompt.label}
                    </button>
                  ))}
                </motion.div>
              )}

              {/* Contact CTA after 2+ exchanges */}
              {userMessageCount >= 2 && !isLoading && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 }}
                  className="pt-3"
                >
                  <div className="p-3 rounded-xl bg-gradient-theme-10 border border-primary/20 text-center">
                    <p className="text-sm font-medium text-foreground mb-2">
                      {t.contactCtaTitle}
                    </p>
                    <a
                      href={`mailto:${t.email}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-theme-r text-white text-sm font-medium hover:brightness-110 hover:shadow-lg hover:shadow-primary/25 active:brightness-95 transition-all duration-200"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      {t.email}
                    </a>
                  </div>
                </motion.div>
              )}

              {isLoading && messages[messages.length - 1]?.content === '' && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div
                    className={`bg-muted px-4 py-2.5 rounded-2xl rounded-bl-md flex items-center gap-2 ${
                      isMobile ? 'py-3' : ''
                    }`}
                  >
                    <Loader2
                      className={`text-muted-foreground animate-spin ${isMobile ? 'w-5 h-5' : 'w-4 h-4'}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`text-muted-foreground ${isMobile ? 'text-sm' : 'text-xs'}`}
                    >
                      {t.typingIndicator}
                    </span>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input area */}
            <div
              className="p-4 border-t border-border bg-card"
              style={
                isMobile
                  ? {
                      paddingBottom:
                        'max(1rem, env(safe-area-inset-bottom, 0px))',
                    }
                  : undefined
              }
            >
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t.placeholder}
                  aria-label={t.placeholder}
                  disabled={isLoading}
                  enterKeyHint="send"
                  autoComplete="off"
                  autoCorrect="off"
                  className={`flex-1 px-4 rounded-xl bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-colors disabled:opacity-50 ${
                    isMobile ? 'py-3 text-base' : 'py-2.5 text-sm'
                  }`}
                />
                {/* Send button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => sendMessage()}
                  disabled={isLoading || !input.trim()}
                  aria-label="Send message"
                  className={`rounded-xl bg-gradient-theme flex items-center justify-center text-white disabled:opacity-50 disabled:cursor-not-allowed transition-opacity ${
                    isMobile ? 'w-12 h-12' : 'w-10 h-10'
                  }`}
                >
                  <Send className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} aria-hidden="true" />
                </motion.button>
              </div>
            </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
