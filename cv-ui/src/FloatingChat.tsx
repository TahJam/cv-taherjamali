import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
import MessageMarkdown from './chat/MessageMarkdown';
import { useNavigate, useLocation } from 'react-router-dom';
import { getPageTitles } from './articles/registry';
import { goToSource, sourceLabel } from './chat/sources';
import VoiceOrb from './VoiceOrb';
import { useChat } from './chat/chat-context';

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

export default function FloatingChat() {
  // The conversation, stream, voice session and handoff live in ChatProvider (phase 9 T4 spike), shared with
  // the first screen; this panel keeps only its own UI state.
  const chat = useChat();
  const { t, isOpen, setIsOpen, messages, isLoading, isStreaming, showPrompts, voice, voiceActive, voiceStatus, startVoice, endVoice, retryLast } = chat;

  const [immersive, setImmersive] = useState(false);

  // Hide when immersive mode is active (architecture diagram, etc.)
  useEffect(() => {
    const onImmersive = (e: Event) => setImmersive((e as CustomEvent).detail?.active ?? false)
    window.addEventListener('immersive', onImmersive)
    return () => window.removeEventListener('immersive', onImmersive)
  }, [])

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Scroll-up detection: don't yank user back down during streaming
  const isAtBottomRef = useRef(true);

  const isMobile = useIsMobile();

  const userMessageCount = messages.filter((m) => m.role === 'user').length;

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

  useEffect(() => {
    if (!isOpen || !isAtBottomRef.current) return;
    messagesEndRef.current?.scrollIntoView({
      behavior: isLoading || isStreaming ? 'instant' : 'smooth',
      block: 'end'
    });
  }, [messages, isLoading, isStreaming, isOpen]);

  useEffect(() => {
    if (isOpen && !isMobile) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMobile]);

  // Lock body scroll while the chat is open on phones
  useEffect(() => {
    if (isMobile && isOpen) {
      const scrollY = window.scrollY;
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = `-${scrollY}px`;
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

  const navigate = useNavigate();
  const location = useLocation();

  // A page's own chat ([data-chat-cta], the homepage's first screen) stands in for the docked pill while
  // it's on screen, at every width; the pill takes over once it scrolls away. Pages without one keep it.
  // null = not measured yet: keep the pill hidden until we know, so it never flashes in.
  const [ctaInView, setCtaInView] = useState<boolean | null>(null);
  useEffect(() => {
    const cta = document.querySelector('[data-chat-cta]');
    if (!cta) {
      // no CTA on this page: show the launcher (from a frame callback, not synchronously in the effect)
      const id = requestAnimationFrame(() => setCtaInView(false));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(([entry]) => setCtaInView(entry.isIntersecting));
    io.observe(cta);
    return () => io.disconnect();
  }, [location.pathname]);
  const hideLauncher = ctaInView !== false && !isOpen;

  const sendMessage = (messageText?: string) => {
    const text = messageText || input.trim();
    if (chat.send(text) && !messageText) setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handlePromptClick = (query: string) => {
    sendMessage(query);
  };

  if (immersive) return null;

  return (
    <>
      {/* Docked TJ: a lamp pill that takes over once the page's own chat (the first screen) is off screen */}
      <AnimatePresence>
      {!hideLauncher && (
        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => {
            setIsOpen(!isOpen);
          }}
          data-print-hide
          className="fixed z-50 h-14 rounded-full inline-flex items-center gap-3 pl-[18px] pr-5 bg-sky-top text-moon border border-white/10 font-semibold shadow-[0_14px_36px_-12px_rgba(14,29,51,0.55)] hover:bg-sky-mid transition-colors"
          style={{
            bottom: 'max(1.5rem, env(safe-area-inset-bottom, 0px) + 0.5rem)',
            right: 'max(1.5rem, env(safe-area-inset-right, 0px) + 0.5rem)',
          }}
          aria-label={isOpen ? 'Close chat with TJ' : t.launcherLabel}
        >
          {isOpen ? (
            <>
              <X className="w-5 h-5" aria-hidden="true" />
              <span>Close</span>
            </>
          ) : (
            <>
              <span
                className="w-3 h-3 rounded-full bg-lamp shadow-[0_0_0_4px_rgba(255,181,71,0.2),0_0_16px_4px_rgba(255,181,71,0.4)]"
                aria-hidden="true"
              />
              <span>Ask TJ</span>
              <span className="hidden sm:inline text-fog font-medium text-sm">text or voice</span>
            </>
          )}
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
              className="p-4 border-b border-border bg-muted flex items-center justify-between"
              style={
                isMobile
                  ? { paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))' }
                  : undefined
              }
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full bg-lamp flex items-center justify-center text-lamp-ink font-display font-bold text-sm"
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
                            ? 'bg-primary text-primary-foreground rounded-br-md'
                            : 'bg-muted text-foreground rounded-bl-md'
                        } ${isMobile ? 'text-base' : 'text-sm'} ${
                          isStreaming && i === messages.length - 1 && message.role === 'assistant'
                            ? 'streaming-cursor'
                            : ''
                        }`}
                        aria-busy={isStreaming && i === messages.length - 1 && message.role === 'assistant' ? true : undefined}
                      >
                        {message.role === 'assistant' ? (
                          <MessageMarkdown
                            content={message.content}
                            streaming={isStreaming && i === messages.length - 1}
                          />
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
                          {message.ragSources.map((source, si) => (
                              <button
                                key={`${source.article_id}-${source.section_id}-${si}`}
                                onClick={() => goToSource(source, {
                                  pathname: location.pathname,
                                  navigate,
                                  onLeave: () => { if (isMobile) setIsOpen(false); },
                                })}
                                className={`flex items-start gap-1.5 rounded-full font-medium text-left bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/40 active:bg-primary/30 transition-colors duration-200 ${
                                  isMobile
                                    ? 'px-3 py-1.5 text-xs'
                                    : 'px-2.5 py-1 text-[10px]'
                                }`}
                              >
                                <FileText className="w-3 h-3 shrink-0" />
                                {sourceLabel(source)}
                              </button>
                          ))}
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
                  <div className="p-3 rounded-xl bg-muted border border-border text-center">
                    <p className="text-sm font-medium text-foreground mb-2">
                      {t.contactCtaTitle}
                    </p>
                    <a
                      href={`mailto:${t.email}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:brightness-110 active:brightness-95 transition-all duration-200"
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
                  className={`rounded-xl bg-primary flex items-center justify-center text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-opacity ${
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
