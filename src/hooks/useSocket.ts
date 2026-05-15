import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useUserStore } from '../stores/userStore';

interface UseSocketOptions {
  autoConnect?: boolean;
}

let globalSocket: Socket | null = null;

/**
 * Socket.IO hook — 全局单例连接
 * 支持自动重连、认证、房间
 */
export const useSocket = (options: UseSocketOptions = {}) => {
  const { autoConnect = true } = options;
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const token = useUserStore((state) => state.token);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!autoConnect || !token) return;

    // 复用全局连接
    if (globalSocket?.connected) {
      socketRef.current = globalSocket;
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => setConnected(true), 0);
      return;
    }

    const socket = io(`http://${window.location.hostname}:3001`, {
      path: '/socket.io',
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 3000,
      reconnectionDelayMax: 10000,
    });

    globalSocket = socket;
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('online:count', (data: { count: number }) => {
      setOnlineCount(data.count);
    });

    socket.on('connected', (data: { onlineCount: number }) => {
      setOnlineCount(data.onlineCount);
    });

    return () => {
      // 不断开全局连接，只在组件卸载时清理监听
    };
  }, [token, autoConnect]);

  // token 变化时断开旧连接
  useEffect(() => {
    return () => {
      if (globalSocket) {
        globalSocket.disconnect();
        globalSocket = null;
      }
    };
  }, []);

  const on = useCallback((event: string, handler: (...args: unknown[]) => void) => {
    globalSocket?.on(event, handler);
    return () => {
      globalSocket?.off(event, handler);
    };
  }, []);

  const emit = useCallback((event: string, data?: unknown) => {
    globalSocket?.emit(event, data);
  }, []);

  return { connected, onlineCount, on, emit };
};
