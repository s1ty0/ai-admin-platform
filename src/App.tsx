// src/App.tsx
import React from 'react';
import { ConfigProvider, theme } from 'antd';
import { useGlobalStore } from './stores/globalStore';
import { RouterProvider } from 'react-router-dom'
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import router from './router'


const App: React.FC = () => {
  const { themeMode, language } = useGlobalStore();

  return (
    <ConfigProvider 
      locale={language === 'zh' ? zhCN : enUS}
      theme={{
        algorithm: themeMode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          // 可以在这里调整一些全局 token，比如主色调
          colorPrimary: '#1890ff', 
        },
      }}
    >
      <RouterProvider  router={router} />
    </ConfigProvider>
  );
};

export default App;
