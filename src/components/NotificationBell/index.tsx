import React, { useState, useCallback } from 'react';
import { Badge, Button, message, Tooltip } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useWebSocket } from '../../hooks/useWebSocket';

interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  content: string;
  timestamp: number;
  read: boolean;
}

const NotificationBell: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMessage = useCallback((data: Record<string, unknown>) => {
    if (data.type === 'notification') {
      const notification: Notification = {
        id: Date.now().toString(),
        type: (data.level as Notification['type']) || 'info',
        title: (data.title as string) || '新通知',
        content: (data.message as string) || (data.content as string) || '',
        timestamp: Date.now(),
        read: false,
      };
      setNotifications(prev => [notification, ...prev].slice(0, 50));
      message.info(notification.title);
    }
  }, []);

  useWebSocket({ onMessage: handleMessage });

  return (
    <Tooltip title={`${unreadCount} 条未读通知`}>
      <Badge count={unreadCount} size="small">
        <Button type="text" icon={<BellOutlined />} />
      </Badge>
    </Tooltip>
  );
};

export default NotificationBell;
