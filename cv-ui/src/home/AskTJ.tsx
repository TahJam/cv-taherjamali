import { openChat } from '../open-chat'

/**
 * An "Ask TJ" line in the daylight sections: the lamp's amber, which means TJ and nothing else. It hands
 * TJ the question through the page → chat handoff, so the docked panel opens and sends it once.
 */
export default function AskTJ({ question, children }: { question: string; children: React.ReactNode }) {
  return (
    <button type="button" className="hs-ask" onClick={() => openChat(question)}>
      <span className="hs-ask-dot" aria-hidden="true" />
      <span>{children}</span>
    </button>
  )
}
