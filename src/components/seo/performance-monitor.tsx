import type React from 'react';
import { useEffect, useState } from 'react';

// Constants for magic numbers
const CLS_DECIMAL_PLACES = 3;

export type PerformanceMetrics = {
  fcp: number | null;
  lcp: number | null;
  cls: number | null;
  fid: number | null;
  ttfb: number | null;
};

export type PerformanceMonitorProps = {
  showDetails?: boolean;
  className?: string;
};

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  showDetails = false,
  className = '',
}) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fcp: null,
    lcp: null,
    cls: null,
    fid: null,
    ttfb: null,
  });

  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      setIsMonitoring(true);

      // First Contentful Paint (FCP)
      const fcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcpEntry = entries.find(
          (entry) => entry.name === 'first-contentful-paint'
        );
        if (fcpEntry) {
          setMetrics((prev) => ({ ...prev, fcp: fcpEntry.startTime }));
        }
      });
      fcpObserver.observe({ entryTypes: ['paint'] });

      // Largest Contentful Paint (LCP)
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries.at(-1);
        if (lastEntry) {
          setMetrics((prev) => ({ ...prev, lcp: lastEntry.startTime }));
        }
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // Cumulative Layout Shift (CLS)
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const layoutShiftEntry = entry as PerformanceEntry & {
            hadRecentInput?: boolean;
            value: number;
          };
          if (!layoutShiftEntry.hadRecentInput) {
            clsValue += layoutShiftEntry.value;
          }
        }
        setMetrics((prev) => ({ ...prev, cls: clsValue }));
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

      // First Input Delay (FID)
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fidEntry = entries[0] as PerformanceEntry & {
          processingStart: number;
          startTime: number;
        };
        if (fidEntry) {
          setMetrics((prev) => ({
            ...prev,
            fid: fidEntry.processingStart - fidEntry.startTime,
          }));
        }
      });
      fidObserver.observe({ entryTypes: ['first-input'] });

      // Time to First Byte (TTFB)
      const navigationEntry = performance.getEntriesByType(
        'navigation'
      )[0] as PerformanceNavigationTiming;
      if (navigationEntry) {
        setMetrics((prev) => ({
          ...prev,
          ttfb: navigationEntry.responseStart - navigationEntry.requestStart,
        }));
      }

      return () => {
        fcpObserver.disconnect();
        lcpObserver.disconnect();
        clsObserver.disconnect();
        fidObserver.disconnect();
      };
    }
  }, []);

  const getScoreColor = (
    metric: keyof PerformanceMetrics,
    value: number | null
  ): string => {
    if (value === null) {
      return 'text-gray-400';
    }

    const thresholds: Record<
      string,
      { good: number; needsImprovement: number }
    > = {
      fcp: { good: 1800, needsImprovement: 3000 },
      lcp: { good: 2500, needsImprovement: 4000 },
      cls: { good: 0.1, needsImprovement: 0.25 },
      fid: { good: 100, needsImprovement: 300 },
      ttfb: { good: 800, needsImprovement: 1800 },
    };

    const threshold = thresholds[metric];
    if (!threshold) {
      return 'text-gray-400';
    }

    if (value <= threshold.good) {
      return 'text-green-600';
    }
    if (value <= threshold.needsImprovement) {
      return 'text-yellow-600';
    }
    return 'text-red-600';
  };

  const getScoreLabel = (
    metric: keyof PerformanceMetrics,
    value: number | null
  ): string => {
    if (value === null) {
      return 'N/A';
    }

    const thresholds: Record<
      string,
      { good: number; needsImprovement: number }
    > = {
      fcp: { good: 1800, needsImprovement: 3000 },
      lcp: { good: 2500, needsImprovement: 4000 },
      cls: { good: 0.1, needsImprovement: 0.25 },
      fid: { good: 100, needsImprovement: 300 },
      ttfb: { good: 800, needsImprovement: 1800 },
    };

    const threshold = thresholds[metric];
    if (!threshold) {
      return 'N/A';
    }

    if (value <= threshold.good) {
      return 'Good';
    }
    if (value <= threshold.needsImprovement) {
      return 'Needs Improvement';
    }
    return 'Poor';
  };

  const formatMetric = (
    metric: keyof PerformanceMetrics,
    value: number | null
  ): string => {
    if (value === null) {
      return 'N/A';
    }

    if (metric === 'cls') {
      return value.toFixed(CLS_DECIMAL_PLACES);
    }
    if (
      metric === 'fid' ||
      metric === 'fcp' ||
      metric === 'lcp' ||
      metric === 'ttfb'
    ) {
      return `${Math.round(value)}ms`;
    }

    return value.toString();
  };

  if (!isMonitoring) {
    return (
      <div
        className={`rounded-lg border border-yellow-200 bg-yellow-50 p-4 ${className}`}
      >
        <p className="text-sm text-yellow-800">
          Performance monitoring not available in this browser
        </p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-gray-200 bg-white p-4 shadow-sm ${className}`}
    >
      <h3 className="mb-3 font-semibold text-gray-800">Performance Monitor</h3>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <div className="text-center">
          <div
            className={`font-bold text-lg ${getScoreColor('fcp', metrics.fcp)}`}
          >
            {formatMetric('fcp', metrics.fcp)}
          </div>
          <div className="text-gray-600 text-xs">FCP</div>
          <div className={`text-xs ${getScoreColor('fcp', metrics.fcp)}`}>
            {getScoreLabel('fcp', metrics.fcp)}
          </div>
        </div>

        <div className="text-center">
          <div
            className={`font-bold text-lg ${getScoreColor('lcp', metrics.lcp)}`}
          >
            {formatMetric('lcp', metrics.lcp)}
          </div>
          <div className="text-gray-600 text-xs">LCP</div>
          <div className={`text-xs ${getScoreColor('lcp', metrics.lcp)}`}>
            {getScoreLabel('lcp', metrics.lcp)}
          </div>
        </div>

        <div className="text-center">
          <div
            className={`font-bold text-lg ${getScoreColor('cls', metrics.cls)}`}
          >
            {formatMetric('cls', metrics.cls)}
          </div>
          <div className="text-gray-600 text-xs">CLS</div>
          <div className={`text-xs ${getScoreColor('cls', metrics.cls)}`}>
            {getScoreLabel('cls', metrics.cls)}
          </div>
        </div>

        <div className="text-center">
          <div
            className={`font-bold text-lg ${getScoreColor('fid', metrics.fid)}`}
          >
            {formatMetric('fid', metrics.fid)}
          </div>
          <div className="text-gray-600 text-xs">FID</div>
          <div className={`text-xs ${getScoreColor('fid', metrics.fid)}`}>
            {getScoreLabel('fid', metrics.fid)}
          </div>
        </div>

        <div className="text-center">
          <div
            className={`font-bold text-lg ${getScoreColor('ttfb', metrics.ttfb)}`}
          >
            {formatMetric('ttfb', metrics.ttfb)}
          </div>
          <div className="text-gray-600 text-xs">TTFB</div>
          <div className={`text-xs ${getScoreColor('ttfb', metrics.ttfb)}`}>
            {getScoreLabel('ttfb', metrics.ttfb)}
          </div>
        </div>
      </div>

      {showDetails && (
        <div className="mt-4 border-gray-200 border-t pt-3">
          <h4 className="mb-2 font-medium text-gray-700">Core Web Vitals</h4>
          <div className="grid grid-cols-1 gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">
                FCP (First Contentful Paint):
              </span>
              <span className="font-medium">
                ≤ 1.8s (Good), ≤ 3.0s (Needs Improvement)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">
                LCP (Largest Contentful Paint):
              </span>
              <span className="font-medium">
                ≤ 2.5s (Good), ≤ 4.0s (Needs Improvement)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">
                CLS (Cumulative Layout Shift):
              </span>
              <span className="font-medium">
                ≤ 0.1 (Good), ≤ 0.25 (Needs Improvement)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
