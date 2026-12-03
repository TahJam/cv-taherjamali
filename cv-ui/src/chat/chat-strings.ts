/** English-only chat UI strings, shared by the chat shells. (This used to come from the bilingual
 *  src/i18n.ts, removed in Phase 1.) */
export const CHAT_STRINGS = {
  title: 'TJ',
  launcherLabel: "Ask TJ, Taher's AI, about his work, by text or voice",
  subtitle: "Taher's AI · text or voice",
  greeting: "Hi! I'm **TJ**, Taher's AI. Ask me anything about his work. Type it, or tap the mic and say it out loud.",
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
};
