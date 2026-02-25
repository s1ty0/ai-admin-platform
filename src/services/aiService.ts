// src/services/aiService.ts

// 定义消息类型
export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// 流式请求函数
export const streamChat = async (
  messages: Message[],
  onMessage: (text: string) => void // 每次收到新文字的回调
) => {
  const apiKey = import.meta.env.VITE_ZHIPU_API_KEY;

  // 如果没有配置 Key，启用 Mock 模式（方便你演示）
  if (!apiKey || apiKey === 'nokey') {
    console.warn('未检测到 API Key，启用 Mock 模式...');
    return mockStreamChat(messages, onMessage);
  }

  const response = await fetch('/api/zhipu/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'glm-4-flash', // 使用智谱的快速模型，性价比高
      messages: messages,
      stream: true, // 开启流式传输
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
    // 解析 SSE 数据块 (格式通常是 "data: {...}")
    const lines = chunk.split('\n').filter(line => line.trim().startsWith('data:'));

    for (const line of lines) {
      const jsonStr = line.replace('data:', '').trim();
      if (jsonStr === '[DONE]') continue;
      
      try {
        const data = JSON.parse(jsonStr);
        const content = data.choices?.[0]?.delta?.content || '';
        if (content) {
          onMessage(content); // 将新文字传递给回调
        }
      } catch (e) {
        // 忽略解析错误，继续处理
      }
    }
  }
};

// Mock 流式输出函数（用于没有 Key 时演示）
const mockStreamChat = async (messages: Message[], onMessage: (text: string) => void) => {
  const lastMsg = messages[messages.length - 1].content;
  let mockResponse = `这是一个 Mock 回复。你说的是："${lastMsg}"。如果你配置了真实的智谱 API Key，我会给你更智能的回答哦！`;
  
  for (let char of mockResponse) {
    await new Promise(resolve => setTimeout(resolve, 50)); // 模拟打字延迟
    onMessage(char);
  }
};
