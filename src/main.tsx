// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css' // 引入全局样式
import './i18n'; // 仅需引入即可

// 引入 Ant Design 的中文语言包
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);