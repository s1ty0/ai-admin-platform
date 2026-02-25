// src/stores/chatStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 消息类型
export interface Message {
  id: string; // 唯一标识
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

// 会话类型
export interface Session {
  id: string;
  title: string; // 会话标题（通常取第一条消息）
  messages: Message[];
  createdAt: number;
}

interface ChatState {
  sessions: Session[]; // 所有会话列表
  currentSessionId: string | null; // 当前激活的会话 ID

  // Actions
  createSession: () => void; // 新建会话
  deleteSession: (id: string) => void; // 删除会话
  selectSession: (id: string) => void; // 切换会话

  // 向当前会话添加消息
  addMessageToCurrentSession: (message: Message) => void;
  // 更新最后一条消息（用于流式输出）
  updateLastMessage: (content: string) => void;
  // 获取当前会话（计算属性）
  getCurrentSession: () => Session | undefined;
}

// 生成简单的唯一 ID
const generateId = () => Math.random().toString(36).substring(2, 15);

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      sessions: [],
      currentSessionId: null,

      // 1. 新建会话
      createSession: () => {
        const newSession: Session = {
          id: generateId(),
          title: '新对话',
          messages: [],
          createdAt: Date.now(),
        };
        set((state) => ({
          sessions: [newSession, ...state.sessions], // 新建的在最上面
          currentSessionId: newSession.id,
        }));
      },

      // 2. 删除会话
      deleteSession: (id) => {
        set((state) => {
          const remaining = state.sessions.filter((s) => s.id !== id);
          let newActiveId = state.currentSessionId;
          
          // 如果删除的是当前激活的会话，自动切换到第一个，或者 null
          if (id === state.currentSessionId) {
            newActiveId = remaining.length > 0 ? remaining[0].id : null;
          }
          
          return {
            sessions: remaining,
            currentSessionId: newActiveId,
          };
        });
      },

      // 3. 切换会话
      selectSession: (id) => {
        set({ currentSessionId: id });
      },

      // 4. 添加消息
      addMessageToCurrentSession: (message) => {
        const { sessions, currentSessionId } = get();
        if (!currentSessionId) return;

        set({
          sessions: sessions.map((session) => {
            if (session.id === currentSessionId) {
              const updatedMessages = [...session.messages, message];
              
              // 智能标题：如果是第一条用户消息，将其设为标题
              let newTitle = session.title;
              if (message.role === 'user' && session.messages.length === 0) {
                newTitle = message.content.slice(0, 15) + (message.content.length > 15 ? '...' : '');
              }

              return { ...session, messages: updatedMessages, title: newTitle };
            }
            return session;
          }),
        });
      },

      // 5. 更新最后一条消息 (流式输出专用)
      updateLastMessage: (content) => {
        const { sessions, currentSessionId } = get();
        if (!currentSessionId) return;

        set({
          sessions: sessions.map((session) => {
            if (session.id === currentSessionId) {
              const messages = [...session.messages];
              const lastMsg = messages[messages.length - 1];
              if (lastMsg && lastMsg.role === 'assistant') {
                lastMsg.content = content;
              }
              return { ...session, messages };
            }
            return session;
          }),
        });
      },

      // 6. 获取当前会话对象
      getCurrentSession: () => {
        const { sessions, currentSessionId } = get();
        return sessions.find((s) => s.id === currentSessionId);
      },
    }),
    {
      name: 'chat-history-storage', // localStorage 的 key
    }
  )
);


