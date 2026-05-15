/**
 * 前端性能监控工具
 *
 * 采集 Web Vitals 指标 + 接口耗时
 * 面试亮点：可观测性、性能优化量化
 */

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
}

interface ApiMetric {
  url: string;
  method: string;
  duration: number;
  status: number;
  timestamp: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private apiMetrics: ApiMetric[] = [];
  private observers: ((metric: PerformanceMetric) => void)[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.observeWebVitals();
    }
  }

  /** 订阅性能指标变化 */
  subscribe(callback: (metric: PerformanceMetric) => void): () => void {
    this.observers.push(callback);
    return () => {
      this.observers = this.observers.filter(cb => cb !== callback);
    };
  }

  /** 记录 API 请求耗时 */
  recordApiCall(metric: ApiMetric): void {
    this.apiMetrics.push(metric);
    // 保留最近 100 条
    if (this.apiMetrics.length > 100) {
      this.apiMetrics = this.apiMetrics.slice(-100);
    }
  }

  /** 获取 API 性能统计 */
  getApiStats(): { avg: number; p95: number; count: number; slowest: ApiMetric[] } {
    if (this.apiMetrics.length === 0) {
      return { avg: 0, p95: 0, count: 0, slowest: [] };
    }

    const durations = this.apiMetrics.map(m => m.duration).sort((a, b) => a - b);
    const avg = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    const p95Index = Math.floor(durations.length * 0.95);
    const p95 = durations[p95Index] || 0;

    const slowest = [...this.apiMetrics]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 5);

    return { avg: Math.round(avg), p95: Math.round(p95), count: this.apiMetrics.length, slowest };
  }

  /** 获取所有 Web Vitals 指标 */
  getWebVitals(): PerformanceMetric[] {
    return [...this.metrics];
  }

  private observeWebVitals(): void {
    // First Contentful Paint
    this.observePaint('first-contentful-paint', 'FCP');

    // Largest Contentful Paint
    this.observeLCP();

    // First Input Delay (via PerformanceObserver)
    this.observeFID();
  }

  private observePaint(entryName: string, metricName: string): void {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === entryName) {
          const metric: PerformanceMetric = {
            name: metricName,
            value: Math.round(entry.startTime),
            rating: this.rateFCP(entry.startTime),
            timestamp: Date.now(),
          };
          this.addMetric(metric);
        }
      }
    });

    try {
      observer.observe({ type: 'paint', buffered: true });
    } catch {
      // PerformanceObserver not supported
    }
  }

  private observeLCP(): void {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      if (lastEntry) {
        const metric: PerformanceMetric = {
          name: 'LCP',
          value: Math.round(lastEntry.startTime),
          rating: this.rateLCP(lastEntry.startTime),
          timestamp: Date.now(),
        };
        this.addMetric(metric);
      }
    });

    try {
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      // not supported
    }
  }

  private observeFID(): void {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const fidEntry = entry as PerformanceEventTiming;
        const metric: PerformanceMetric = {
          name: 'FID',
          value: Math.round(fidEntry.processingStart - fidEntry.startTime),
          rating: this.rateFID(fidEntry.processingStart - fidEntry.startTime),
          timestamp: Date.now(),
        };
        this.addMetric(metric);
      }
    });

    try {
      observer.observe({ type: 'first-input', buffered: true });
    } catch {
      // not supported
    }
  }

  private addMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);
    this.observers.forEach(cb => cb(metric));

    if (import.meta.env.DEV) {
      console.log(`[Perf] ${metric.name}: ${metric.value}ms (${metric.rating})`);
    }
  }

  private rateFCP(value: number): PerformanceMetric['rating'] {
    if (value <= 1800) return 'good';
    if (value <= 3000) return 'needs-improvement';
    return 'poor';
  }

  private rateLCP(value: number): PerformanceMetric['rating'] {
    if (value <= 2500) return 'good';
    if (value <= 4000) return 'needs-improvement';
    return 'poor';
  }

  private rateFID(value: number): PerformanceMetric['rating'] {
    if (value <= 100) return 'good';
    if (value <= 300) return 'needs-improvement';
    return 'poor';
  }
}

// 全局单例
export const performanceMonitor = new PerformanceMonitor();
