import React, { useState, useEffect, useCallback } from 'react';
import { Badge, Button, Popover, List, Tag, Empty, Space } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { useSocket } from '../../hooks/useSocket';

interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  content: string;
  timestamp: number;
  read: boolean;
}

const levelColorMap: Record<string, string> = {
  info: 'blue',
  success: 'green',
  warning: 'orange',
  error: 'red',
};

const NotificationBell: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const { on, connected, onlineCount } = useSocket();

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const cleanup = on('notification', (data: unknown) => {
      const d = data as Record<string, unknown>;
      const notification: Notification = {
        id: Date.now().toString(),
        type: (d.level as Notification['type']) || 'info',
        title: (d.title as string) || '新通知',
        content: (d.content as string) || '',
        timestamp: Date.now(),
        read: false,
      };
      setNotifications(prev => [notification, ...prev].slice(0, 50));
    });
    return cleanup;
  }, [on]);

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const content = (
    <div style={{ width: 320, maxHeight: 400, overflow: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
        <span style={{ fontWeight: 600 }}>通知 ({unreadCount} 未读)</span>
        <Space size="small">
          <Tag color={connected ? 'green' : 'red'}>{connected ? `在线 ${onlineCount}` : '离线'}</Tag>
          {unreadCount > 0 && (
            <Button type="link" size="small" icon={<CheckOutlined />} onClick={markAllRead}>
              全部已读
            </Button>
          )}
        </Space>
      </div>
      {notifications.length === 0 ? (
        <Empty description="暂无通知" style={{ padding: 24 }} />
      ) : (
        <List
          size="small"
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item style={{ opacity: item.read ? 0.6 : 1 }}>
              <List.Item.Meta
                title={
                  <Space>
                    <Tag color={levelColorMap[item.type]} style={{ marginRight: 0 }}>{item.type}</Tag>
                    <span>{item.title}</span>
                  </Space>
                }
                description={
                  <div>
                    <div>{item.content}</div>
                    <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                      {new Date(item.timestamp).toLocaleString()}
                    </div>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}
    </div>
  );

  return (
    <Popover
      content={content}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
    >
      <Badge count={unreadCount} size="small">
        <Button type="text" icon={<BellOutlined />} />
      </Badge>
    </Popover>
  );
};

export default NotificationBell;
