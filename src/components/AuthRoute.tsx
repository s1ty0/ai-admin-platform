// src/components/AuthRoute.tsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useUserStore } from '../stores/userStore';

interface Props {
  children: React.ReactNode;
}

const AuthRoute: React.FC<Props> = ({ children }) => {
  const token = useUserStore((state) => state.token);

  // 如果 token 不存在，重定向到登录页
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // 如果 token 存在，渲染子组件（即后台页面）
  return <>{children}</>;
};

export default AuthRoute;