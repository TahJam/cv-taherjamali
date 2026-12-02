/**
 * Page → chat handoff. Any page can open TJ's chat panel, and optionally hand it a question to send.
 * FloatingChat listens for the event; a question arriving while a reply is still streaming waits
 * until the chat is idle and is then sent exactly once (docs/plans/phase-8-redesign-assessment-report.md, T4).
 */
export const OPEN_CHAT_EVENT = 'tj:open-chat'

export interface OpenChatDetail {
  query?: string
}

export function openChat(query?: string) {
  const q = query?.trim()
  window.dispatchEvent(new CustomEvent<OpenChatDetail>(OPEN_CHAT_EVENT, q ? { detail: { query: q } } : undefined))
}
