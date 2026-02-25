// src/router/index.tsx
import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import AuthRoute from '../components/AuthRoute'; // 引入守卫组件
import Dashboard from '../pages/Dashboard';
import Users from '../pages/Users';
import AIChat from '../pages/AIChat';
import Login from '../pages/Login';

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      // 这里使用 AuthRoute 包裹 MainLayout
      <AuthRoute>
        <MainLayout />
      </AuthRoute>
    ),
    children: [
      {
        // 默认路由重定向
        index: true,
        element: <Navigate to="/login" replace />,
      },
      {
        path: 'dashboard',
        element: <Dashboard />,
      },
      {
        path: 'users',
        element: <Users />,
      },
      {
        path: 'ai-chat',
        element: <AIChat />,
      },

    ],
  },
]);

export default router;
