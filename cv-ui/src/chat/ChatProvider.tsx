/**
 * The conversation with TJ, shared by every place that shows it: the first screen and the docked panel
 * (phase 9, D1). One thread, one stream, one voice session and the page → chat handoff live here; each
 * shell keeps only its own input text and layout. Moved out of FloatingChat.tsx (Test stage, T4).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { RagSource } from '../types';
import { useVoiceMode } from '../useVoiceMode';
import { OPEN_CHAT_EVENT, type OpenChatDetail } from '../open-chat';
import { CHAT_STRINGS } from './chat-strings';
import { ChatContext } from './chat-context';

export interface Message {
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
    const clean = messages.filter((m) => m.content !== '');
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ messages: clean, sessionId }));
  } catch { /* storage full or unavailable */ }
}

function useChatController() {
  const t = CHAT_STRINGS;
  const [isOpen, setIsOpen] = useState(() => window.location.hash === '#chat');
  // A question handed over by a page (open-chat.ts), sent once the chat is idle
  const [pendingQuery, setPendingQuery] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => { if (window.location.hash === '#chat') setIsOpen(true) }
    const onOpen = (e: Event) => {
      setIsOpen(true)
      const query = (e as CustomEvent<OpenChatDetail | undefined>).detail?.query?.trim()
      if (query) setPendingQuery(query)
    }
    const onLegacyOpen = () => setIsOpen(true)
    window.addEventListener('hashchange', onHash)
    window.addEventListener(OPEN_CHAT_EVENT, onOpen)
    window.addEventListener('openChat', onLegacyOpen)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener(OPEN_CHAT_EVENT, onOpen)
      window.removeEventListener('openChat', onLegacyOpen)
    }
  }, [])

  const [session] = useState(() => loadSession(t.greeting));
  const [messages, setMessages] = useState<Message[]>(session.messages);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showPrompts, setShowPrompts] = useState(session.showPrompts);
  const [sessionId] = useState(session.sessionId);

  // Word-by-word streaming refs
  const fullTextRef = useRef('');
  const drainPosRef = useRef(0);
  const isStreamingRef = useRef(false);
  const drainTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingRagSourcesRef = useRef<RagSource[]>([]);
  const pendingRagDegradedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  // --- Voice mode (Phase 5b): one session, whichever shell started it ---
  const voice = useVoiceMode();
  const [voiceActive, setVoiceActive] = useState(false);
  const voiceStatus = voice.state.status;

  const endVoice = () => {
    const spoken = voice.state.transcript;
    voice.stop();
    setVoiceActive(false);
    if (spoken.length > 0) {
      setMessages((prev) => [...prev, ...spoken.map((e) => ({ role: e.role, content: e.text }) as Message)]);
      setShowPrompts(false);
    }
  };

  const startVoice = () => {
    if (voiceActive) return;
    setVoiceActive(true);
    voice.start(messages.filter((m) => m.content && m.content !== t.greeting), sessionId, window.location.pathname);
  };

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

  useEffect(() => () => { if (drainTimerRef.current) clearInterval(drainTimerRef.current); }, []);

  useEffect(() => {
    if (!isLoading) saveSession(messages, sessionId);
  }, [messages, isLoading, sessionId]);

  const startDrain = () => {
    if (drainTimerRef.current) return;
    drainTimerRef.current = setInterval(() => {
      const full = fullTextRef.current;
      const pos = drainPosRef.current;
      if (pos < full.length) {
        drainPosRef.current = pos + 1;
        const currentText = full.slice(0, drainPosRef.current);
        const sources = pendingRagSourcesRef.current;
        const degraded = pendingRagDegradedRef.current;
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: 'assistant', content: currentText, ragSources: sources.length > 0 ? sources : undefined, ragDegraded: degraded || undefined };
          return next;
        });
      } else if (!isStreamingRef.current) {
        if (drainTimerRef.current) { clearInterval(drainTimerRef.current); drainTimerRef.current = null; }
        setIsStreaming(false);
      }
    }, 30);
  };

  /** Sends a question. Returns false when it can't (empty, or a reply is still in flight). */
  const send = (text: string, baseHistory?: Message[]): boolean => {
    if (!text || isLoading) return false;
    void stream(text, baseHistory);
    return true;
  };

  const stream = async (text: string, baseHistory?: Message[]) => {
    setShowPrompts(false);
    setMessages((prev) => [...(baseHistory ?? prev), { role: 'user', content: text }]);
    setIsLoading(true);
    fullTextRef.current = '';
    drainPosRef.current = 0;
    isStreamingRef.current = false;
    pendingRagSourcesRef.current = [];
    pendingRagDegradedRef.current = false;
    if (drainTimerRef.current) { clearInterval(drainTimerRef.current); drainTimerRef.current = null; }
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    try {
      if (!navigator.onLine) throw new Error('offline');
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
          currentPage: window.location.pathname,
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
        let newlineIndex;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          if (line.startsWith('event: ')) { currentEventType = line.slice(7); continue; }
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.slice(6));
              if (currentEventType === 'rag-sources') { pendingRagSourcesRef.current = data as RagSource[]; currentEventType = ''; continue; }
              if (currentEventType === 'rag-status') { pendingRagDegradedRef.current = data.status === 'degraded'; currentEventType = ''; continue; }
              currentEventType = '';
              if (data.text) {
                if (data.replace) {
                  fullText = data.text;
                  fullTextRef.current = data.text;
                  drainPosRef.current = data.text.length;
                  const sources = pendingRagSourcesRef.current;
                  const degraded = pendingRagDegradedRef.current;
                  setMessages((prev) => {
                    const next = [...prev];
                    next[next.length - 1] = { role: 'assistant', content: data.text, ragSources: sources.length > 0 ? sources : undefined, ragDegraded: degraded || undefined };
                    return next;
                  });
                } else {
                  if (!isStreamingRef.current) { isStreamingRef.current = true; setIsStreaming(true); }
                  fullText += data.text;
                  fullTextRef.current = fullText;
                  startDrain();
                }
              }
            } catch { currentEventType = ''; }
          }
        }
      }
      isStreamingRef.current = false;
      if (!fullText) {
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && last.content === '') return [...prev.slice(0, -1), { role: 'assistant', content: t.error, failed: true }];
          return prev;
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      const isOffline = !navigator.onLine || (err instanceof Error && err.message === 'offline');
      const errorMsg = isOffline ? t.offline : t.error;
      fullTextRef.current = '';
      drainPosRef.current = 0;
      if (drainTimerRef.current) { clearInterval(drainTimerRef.current); drainTimerRef.current = null; }
      setIsStreaming(false);
      isStreamingRef.current = false;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant' && last.content === '') return [...prev.slice(0, -1), { role: 'assistant', content: errorMsg, failed: true }];
        return [...prev, { role: 'assistant', content: errorMsg, failed: true }];
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Send a handed-over question exactly once, waiting out any reply still in flight
  useEffect(() => {
    if (!pendingQuery || isLoading) return
    setPendingQuery(null)
    send(pendingQuery)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery, isLoading])

  const retryLast = () => {
    const last = messages.length - 1;
    const question = messages[last - 1];
    if (!messages[last]?.failed || question?.role !== 'user') return;
    send(question.content, messages.slice(0, last - 1));
  };

  return {
    t, isOpen, setIsOpen, messages, isLoading, isStreaming, showPrompts, sessionId,
    send, retryLast, abort: () => abortRef.current?.abort(),
    voice, voiceActive, voiceStatus, startVoice, endVoice,
  };
}

export type ChatController = ReturnType<typeof useChatController>;

export function ChatProvider({ children }: { children: ReactNode }) {
  const chat = useChatController();
  return <ChatContext.Provider value={chat}>{children}</ChatContext.Provider>;
}
