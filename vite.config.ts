import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { compression } from 'vite-plugin-compression2';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    // Gzip 压缩（生产构建时生成 .gz 文件）
    compression({
      algorithms: ['gzip'],
      threshold: 10240, // 大于 10KB 才压缩
    }),
    // Bundle 分析（构建后生成 stats.html）
    visualizer({
      filename: 'dist/stats.html',
      open: false,
      gzipSize: true,
    }),
  ],
  // 生产环境移除 console.log 和 debugger
  esbuild: {
    drop: ['console', 'debugger'],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // 核心框架（变化极少，长期缓存）
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          // UI 库（较大但稳定）
          'vendor-antd': ['antd', '@ant-design/icons'],
          // 图表（按需加载页面才需要）
          'vendor-echarts': ['echarts', 'echarts-for-react'],
          // 工具库
          'vendor-utils': ['axios', 'zustand', 'i18next', 'react-i18next'],
          // 数据层
          'vendor-query': ['@tanstack/react-query'],
          // 实时通信
          'vendor-socket': ['socket.io-client'],
        },
      },
    },
    // chunk 大小警告阈值
    chunkSizeWarningLimit: 600,
  },
});
