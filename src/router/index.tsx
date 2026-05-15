import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy } from 'react';
import MainLayout from '../components/MainLayout';
import AuthRoute from '../components/AuthRoute';
import LazyLoad from '../components/LazyLoad';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';

const Users = lazy(() => import('../pages/Users'));
const AIChat = lazy(() => import('../pages/AIChat'));
const DataAnalysis = lazy(() => import('../pages/DataAnalysis'));
const OperationsReport = lazy(() => import('../pages/OperationsReport'));
const Settings = lazy(() => import('../pages/Settings'));

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      <AuthRoute>
        <MainLayout />
      </AuthRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <Dashboard />,
      },
      {
        path: 'users',
        element: <LazyLoad><Users /></LazyLoad>,
      },
      {
        path: 'ai-chat',
        element: <LazyLoad><AIChat /></LazyLoad>,
      },
      {
        path: 'data-analysis',
        element: <LazyLoad><DataAnalysis /></LazyLoad>,
      },
      {
        path: 'operations-report',
        element: <LazyLoad><OperationsReport /></LazyLoad>,
      },
      {
        path: 'settings',
        element: <LazyLoad><Settings /></LazyLoad>,
      },
    ],
  },
]);

export default router;
