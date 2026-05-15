import { useUserStore } from '../stores/userStore';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface StreamChatOptions {
  messages: Message[];
  onMessage: (text: string) => void;
  onError?: (error: Error) => void;
  onDone?: () => void;
  sessionId?: string;
  signal?: AbortSignal;
}

/**
 * 流式 AI 对话 — 支持 AbortController 中断
 *
 * 用法:
 * const controller = new AbortController();
 * streamChat({ messages, onMessage, signal: controller.signal });
 * // 取消: controller.abort();
 */
export const streamChat = async (
  messagesOrOptions: Message[] | StreamChatOptions,
  onMessage?: (text: string) => void,
  sessionId?: string
): Promise<void> => {
  // 兼容旧的调用方式
  let options: StreamChatOptions;
  if (Array.isArray(messagesOrOptions)) {
    options = { messages: messagesOrOptions, onMessage: onMessage!, sessionId };
  } else {
    options = messagesOrOptions;
  }

  const token = useUserStore.getState().token;

  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      messages: options.messages,
      user_id: 'current',
      session_id: options.sessionId,
    }),
    signal: options.signal,
  });

  if (!response.ok) {
    const error = new Error(`AI 服务错误: ${response.status}`);
    options.onError?.(error);
    throw error;
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) throw new Error('Response body is null');

  try {
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      // 保留最后一个可能不完整的行
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;

        const jsonStr = trimmed.slice(5).trim();
        if (jsonStr === '[DONE]') continue;

        try {
          const data = JSON.parse(jsonStr);

          if (data.error) {
            const error = new Error(data.error);
            options.onError?.(error);
            throw error;
          }

          // 兼容 Dify 和 OpenAI 格式
          if (data.answer !== undefined) {
            options.onMessage(data.answer);
          } else {
            const content = data.choices?.[0]?.delta?.content || '';
            if (content) {
              options.onMessage(content);
            }
          }
        } catch (e) {
          // 忽略 JSON 解析错误（可能是不完整的 chunk）
          if (e instanceof SyntaxError) continue;
          throw e;
        }
      }
    }
  } finally {
    reader.releaseLock();
    options.onDone?.();
  }
};

export interface TextToSqlResult {
  success: boolean;
  sql?: string;
  columns?: string[];
  data?: Record<string, unknown>[];
  total?: number;
  error?: string;
}

export const textToSql = async (query: string): Promise<TextToSqlResult> => {
  const token = useUserStore.getState().token;

  const response = await fetch('/api/ai/text-to-sql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ query, user_id: 'current' }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

export const generateAnalysis = async (type: string, params: Record<string, unknown>) => {
  const token = useUserStore.getState().token;

  const response = await fetch('/api/ai/analysis', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ type, params, user_id: 'current' }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

export const ragQuery = async (query: string) => {
  const token = useUserStore.getState().token;

  const response = await fetch('/api/ai/rag-query', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ query, user_id: 'current' }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};
