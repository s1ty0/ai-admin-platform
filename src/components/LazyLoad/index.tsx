import { Suspense } from 'react';

const LazyLoad = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>加载中...</div>}>
    {children}
  </Suspense>
);

export default LazyLoad;
