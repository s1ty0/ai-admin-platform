import { describe, it, expect } from 'vitest';
import { performanceMonitor } from './performance';

describe('PerformanceMonitor', () => {
  it('should record API calls and compute stats', () => {
    // 记录几个 API 调用
    performanceMonitor.recordApiCall({
      url: '/api/users',
      method: 'GET',
      duration: 100,
      status: 200,
      timestamp: Date.now(),
    });

    performanceMonitor.recordApiCall({
      url: '/api/dashboard/statistics',
      method: 'GET',
      duration: 250,
      status: 200,
      timestamp: Date.now(),
    });

    performanceMonitor.recordApiCall({
      url: '/api/ai/chat',
      method: 'POST',
      duration: 1500,
      status: 200,
      timestamp: Date.now(),
    });

    const stats = performanceMonitor.getApiStats();

    expect(stats.count).toBeGreaterThanOrEqual(3);
    expect(stats.avg).toBeGreaterThan(0);
    expect(stats.p95).toBeGreaterThanOrEqual(stats.avg);
    expect(stats.slowest.length).toBeGreaterThan(0);
    expect(stats.slowest[0].url).toBe('/api/ai/chat');
  });
});
