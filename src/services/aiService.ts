import { useUserStore } from '../stores/userStore';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const streamChat = async (
  messages: Message[],
  onMessage: (text: string) => void,
  sessionId?: string
) => {
  const token = useUserStore.getState().token;

  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      messages,
      user_id: 'current',
      session_id: sessionId,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) throw new Error('Response body is null');

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n').filter(line => line.trim().startsWith('data:'));

    for (const line of lines) {
      const jsonStr = line.replace('data:', '').trim();
      if (jsonStr === '[DONE]') continue;

      try {
        const data = JSON.parse(jsonStr);

        if (data.error) {
          throw new Error(data.error);
        }

        if (data.answer !== undefined) {
          onMessage(data.answer);
        } else {
          const content = data.choices?.[0]?.delta?.content || '';
          if (content) {
            onMessage(content);
          }
        }
      } catch (e) {
        if (e instanceof Error && e.message !== 'Unexpected token') {
          throw e;
        }
      }
    }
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
