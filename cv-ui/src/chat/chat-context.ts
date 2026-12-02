import { createContext, useContext } from 'react';
import type { ChatController } from './ChatProvider';

/** The shared conversation (see ChatProvider). Kept apart from the provider component so that file
 *  exports only a component, which React fast refresh needs. */
export const ChatContext = createContext<ChatController | null>(null);

export function useChat(): ChatController {
  const chat = useContext(ChatContext);
  if (!chat) throw new Error('useChat outside ChatProvider');
  return chat;
}
