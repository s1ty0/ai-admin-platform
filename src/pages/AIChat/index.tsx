// src/pages/AIChat/index.tsx
import React, { useState, useRef, useEffect } from 'react';
import { Layout, Input, Button, List, Card, Space, Spin, message, FloatButton } from 'antd';
import { SendOutlined, FileTextOutlined, MailOutlined, BulbOutlined } from '@ant-design/icons';
import { streamChat } from '../../services/aiService';
import type { Message } from '../../services/aiService';
import { theme } from 'antd'; // 引入 theme

const { Sider, Content } = Layout;
const { TextArea } = Input;

const AIChat: React.FC = () => {
  // 消息列表
  const [messages, setMessages] = useState<Message[]>([]);
  // 当前输入内容
  const [inputValue, setInputValue] = useState('');
  // 是否正在加载
  const [loading, setLoading] = useState(false);

  // 用于自动滚动到底部的 ref
  const chatBoxRef = useRef<HTMLDivElement>(null);
  const { token } = theme.useToken(); // 获取当前主题 token


  // 监听消息变化，自动滚动到底部
  useEffect(() => {
    chatBoxRef.current?.scrollTo(0, chatBoxRef.current.scrollHeight);
  }, [messages]);

  // 发送消息
  const handleSend = async () => {
    if (!inputValue.trim() || loading) return;

    const userMessage: Message = { role: 'user', content: inputValue };
    const newMessages = [...messages, userMessage];
    
    // 更新列表：用户消息 + 空的 AI 消息占位
    setMessages([...newMessages, { role: 'assistant', content: '' }]);
    setInputValue('');
    setLoading(true);

    try {
      let aiResponse = '';
      // 调用流式接口
      await streamChat(newMessages, (text) => {
        aiResponse += text;
        // 实时更新最后一条 AI 消息
        setMessages(prev => {
          const updated = [...prev];
          // 找到最后一条 assistant 消息并更新
          const lastMsgIndex = updated.length - 1;
          if (updated[lastMsgIndex].role === 'assistant') {
            updated[lastMsgIndex] = { ...updated[lastMsgIndex], content: aiResponse };
          }
          return updated;
        });
      });
    } catch (error) {
      message.error('AI 响应出错了，请检查 Key 或网络');
      // 移除失败的 AI 占位消息
      setMessages(prev => prev.slice(0, -1));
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
      <Sider width={260} theme="light" style={{ borderRight: `1px solid ${token.colorBorder}` }}>
        <div style={{ padding: '16px' }}>
          <Button type="primary" block>新建对话</Button>
        </div>
        <List
          dataSource={['运营助手对话']}
          renderItem={() => (
            <List.Item style={{ padding: '12px 16px', cursor: 'pointer', background: token.colorBgContainer }}>
              <Space>
                <BulbOutlined />
                <span>运营助手对话</span>
              </Space>
            </List.Item>
          )}
        />
      </Sider>

      {/* 右侧聊天区 */}
      <Content style={{ display: 'flex', flexDirection: 'column' }}>
        {/* 消息显示区域 */}
        <div 
          ref={chatBoxRef}
          style={{ flex: 1, padding: '24px', overflowY: 'auto', background: token.colorBgLayout // 使用 token 的布局背景色 
          }}
        >
          {messages.map((msg, index) => (
            <div 
              key={index} 
              style={{ 
                marginBottom: '16px', 
                textAlign: msg.role === 'user' ? 'right' : 'left' 
              }}
            >
              <Card 
                size="small" 
                style={{ 
                  display: 'inline-block', 
                  maxWidth: '70%',
                  background: msg.role === 'user' ? token.colorPrimary : token.colorBgContainer,
                  color: msg.role === 'user' ? token.colorTextLightSolid : token.colorText,
                  borderRadius: '12px',
                  textAlign: 'left',
                  // 深色模式下可能需要加个边框区分
                  border: msg.role === 'assistant' ? `1px solid ${token.colorBorderSecondary}` : 'none'
                }}
              >
                {/* 如果是 AI 消息且正在加载且内容为空，显示 loading 光标 */}
                {msg.role === 'assistant' && loading && index === messages.length - 1 && !msg.content ? (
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

        {/* 底部输入区域 */}
        <div style={{ padding: '16px', borderTop: '1px solid #f0f0f0', background: token.colorBgContainer }}>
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
              placeholder="请输入你的问题... (Shift+Enter 换行)"
              autoSize={{ minRows: 2, maxRows: 4 }}
              onPressEnter={(e) => {
                // Shift+Enter 不发送
                if (!e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button 
              type="primary" 
              icon={<SendOutlined />} 
              onClick={handleSend} 
              loading={loading}
              style={{ height: 'auto' }}
            >
              发送
            </Button>
          </div>
        </div>
      </Content>
    </Layout>
  );
};

export default AIChat;