import { create } from 'zustand';
import { Chat as ChatType } from '../types';

interface ChatStore {
  chats: ChatType[];
  currentChat: ChatType | null;
  setChats: (chats: ChatType[]) => void;
  setCurrentChat: (chat: ChatType) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  chats: [],
  currentChat: null,
  
  setChats: (chats) => set({ chats }),
  setCurrentChat: (chat) => set({ currentChat: chat })
}));
