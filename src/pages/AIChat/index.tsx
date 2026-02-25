// src/pages/AIChat/index.tsx
import React, { useState, useRef, useEffect } from 'react';
import { Layout, Input, Button, List, Card, Space, Spin, message, FloatButton, Tooltip, Popconfirm, Empty} from 'antd';
import { SendOutlined, FileTextOutlined, MailOutlined, BulbOutlined, DeleteOutlined, CloseOutlined, PlusOutlined, MessageOutlined } from '@ant-design/icons';
import { streamChat } from '../../services/aiService';
import { theme } from 'antd'; // 引入 theme
import { useChatStore } from '../../stores/chatStore'; // 引入新的 Store
import type { Message } from '../../stores/chatStore';

const { Sider, Content } = Layout;
const { TextArea } = Input;

const AIChat: React.FC = () => {
  // 当前输入内容
  const [inputValue, setInputValue] = useState('');
  // 是否正在加载
  const [loading, setLoading] = useState(false);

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

  // 获取当前激活的会话对象
  const currentSession = getCurrentSession();

  // 用于自动滚动到底部的 ref
  const chatBoxRef = useRef<HTMLDivElement>(null);
  const { token } = theme.useToken(); // 获取当前主题 token

  // 监听消息变化，自动滚动到底部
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

  // 发送消息
  const handleSend = async () => {
    if (!inputValue.trim() || loading) return;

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

  // 快捷提示词模板
  const handleTemplate = (type: string) => {
    const templates: Record<string, string> = {
      report: '请帮我写一份本周的工作周报，包含项目进度、遇到的问题和下周计划。',
      email: '请帮我回复一封礼貌的商务邮件，告知对方我们已经收到了货物，预计下周付款。',
      idea: '我需要一个关于"宠物社交APP"的推广文案，请给出3个有创意的Slogan。',
    };
    setInputValue(templates[type] || '');
  };

  return (
    <Layout style={{ height: 'calc(100vh - 112px)', background: token.colorBgContainer }}>
      {/* 左侧会话列表 */}
      <Sider width={260} theme="light" style={{ borderRight: `1px solid ${token.colorBorder}`, display: 'flex', flexDirection: 'column' }}>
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
                  background: item.id === currentSessionId ? token.colorPrimaryBgHover : 'transparent',
                  borderBottom: `1px solid ${token.colorBorder}`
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
              style={{ flex: 1, padding: '24px', overflowY: 'auto', background: token.colorBgContainer }}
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
                      background: msg.role === 'user' ? token.colorPrimary : token.colorBgContainer,
                      color: msg.role === 'user' ? '#fff' : token.colorText,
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
            <div style={{ padding: '16px', borderTop: `1px solid ${token.colorBorder}`, background: token.colorBgContainer }}>
              {/* 快捷模板按钮 */}
              <Space style={{ marginBottom: '12px' }}>
                <Button icon={<FileTextOutlined />} onClick={() => handleTemplate('report')}>生成周报</Button>
                <Button icon={<MailOutlined />} onClick={() => handleTemplate('email')}>邮件回复</Button>
                <Button icon={<BulbOutlined />} onClick={() => handleTemplate('idea')}>文案创意</Button>
              </Space>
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
