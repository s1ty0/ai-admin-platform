// src/pages/AIChat/index.tsx
import React, { useState, useRef, useEffect } from 'react';
import { Layout, Input, Button, List, Card, Space, Spin, message, Popconfirm, Empty } from 'antd';
import { SendOutlined, PlusOutlined, MessageOutlined, DeleteOutlined } from '@ant-design/icons';
import { streamChat } from '../../services/aiService';
import { useChatStore, Message } from '../../stores/chatStore'; // 引入新的 Store

const { Sider, Content } = Layout;
const { TextArea } = Input;

const AIChat: React.FC = () => {
  // 从 Store 获取数据和方法
  const { 
    sessions, 
    currentSessionId, 
    createSession, 
    deleteSession, 
    selectSession,
    addMessageToCurrentSession,
    updateLastMessage,
    getCurrentSession
  } = useChatStore();

  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  
  // 获取当前激活的会话对象
  const currentSession = getCurrentSession();
  const chatBoxRef = useRef<HTMLDivElement>(null);

  // 自动滚动
  useEffect(() => {
    chatBoxRef.current?.scrollTo(0, chatBoxRef.current.scrollHeight);
  }, [currentSession?.messages]);

  // 初始化：如果没有会话，自动新建一个
  useEffect(() => {
    if (sessions.length === 0) {
      createSession();
    } else if (!currentSessionId) {
      selectSession(sessions[0].id);
    }
  }, []);

  // 发送消息逻辑
  const handleSend = async () => {
    if (!inputValue.trim() || loading || !currentSession) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: Date.now(),
    };

    // 1. 添加用户消息
    addMessageToCurrentSession(userMessage);
    setInputValue('');
    setLoading(true);

    // 2. 添加一个空的 AI 消息占位
    const aiMessageId = (Date.now() + 1).toString();
    addMessageToCurrentSession({
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    });

    try {
      let fullContent = '';
      // 构造发送给 API 的历史记录（取最近 10 条作为上下文）
      const historyForAPI = currentSession.messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
      
      // 3. 调用流式接口
      await streamChat([...historyForAPI, { role: 'user', content: userMessage.content }], (text) => {
        fullContent += text;
        // 实时更新 Store 中的最后一条消息
        updateLastMessage(fullContent);
      });
    } catch (error) {
      message.error('AI 响应出错');
      // 出错时也更新一下提示
      updateLastMessage('抱歉，发生了错误，请重试。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout style={{ height: 'calc(100vh - 112px)', background: '#fff' }}>
      {/* 左侧会话列表 */}
      <Sider width={260} theme="light" style={{ borderRight: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '16px' }}>
          <Button type="primary" icon={<PlusOutlined />} block onClick={createSession}>
            新建对话
          </Button>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <List
            dataSource={sessions}
            renderItem={(item) => (
              <List.Item
                style={{ 
                  padding: '12px 16px', 
                  cursor: 'pointer', 
                  background: item.id === currentSessionId ? '#e6f4ff' : 'transparent',
                  borderBottom: '1px solid #f0f0f0'
                }}
                onClick={() => selectSession(item.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <Space>
                    <MessageOutlined />
                    <span style={{ 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis', 
                      whiteSpace: 'nowrap', 
                      maxWidth: '140px' 
                    }}>
                      {item.title}
                    </span>
                  </Space>
                  
                  {/* 删除按钮 */}
                  <Popconfirm
                    title="确定删除该对话？"
                    onConfirm={(e) => {
                      e?.stopPropagation(); // 阻止触发选中
                      deleteSession(item.id);
                    }}
                    onCancel={(e) => e?.stopPropagation()}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button 
                      type="text" 
                      size="small" 
                      icon={<DeleteOutlined />} 
                      danger 
                      onClick={(e) => e.stopPropagation()} 
                    />
                  </Popconfirm>
                </div>
              </List.Item>
            )}
          />
        </div>
      </Sider>

      {/* 右侧聊天区 */}
      <Content style={{ display: 'flex', flexDirection: 'column' }}>
        {currentSession ? (
          <>
            {/* 消息列表 */}
            <div 
              ref={chatBoxRef}
              style={{ flex: 1, padding: '24px', overflowY: 'auto', background: '#fafafa' }}
            >
              {currentSession.messages.map((msg) => (
                <div 
                  key={msg.id} 
                  style={{ marginBottom: '16px', textAlign: msg.role === 'user' ? 'right' : 'left' }}
                >
                  <Card 
                    size="small" 
                    style={{ 
                      display: 'inline-block', 
                      maxWidth: '70%',
                      background: msg.role === 'user' ? '#1890ff' : '#fff',
                      color: msg.role === 'user' ? '#fff' : '#333',
                      borderRadius: '12px',
                      textAlign: 'left'
                    }}
                  >
                    {msg.role === 'assistant' && loading && !msg.content ? (
                      <Spin size="small" />
                    ) : (
                      <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                        {msg.content}
                      </pre>
                    )}
                  </Card>
                </div>
              ))}
            </div>

            {/* 输入区 */}
            <div style={{ padding: '16px', borderTop: '1px solid #f0f0f0', background: '#fff' }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <TextArea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="请输入..."
                  autoSize={{ minRows: 2, maxRows: 4 }}
                  onPressEnter={(e) => {
                    if (!e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />
                <Button type="primary" icon={<SendOutlined />} onClick={handleSend} loading={loading} style={{ height: 'auto' }}>
                  发送
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Empty description="请选择或创建一个对话" />
          </div>
        )}
      </Content>
    </Layout>
  );
};

export default AIChat;
