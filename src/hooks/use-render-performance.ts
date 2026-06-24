/** Use this hook to track real-time render metrics (DOM nodes, FPS, memory) in a component during development. */
import { useCallback, useEffect, useRef, useState } from "react";

type PerformanceMetrics = {
  domNodes: number;
  memoryUsage: number;
  renderTime: number;
  fps: number;
  timestamp: number;
};

type UsePerformanceMonitorOptions = {
  enabled?: boolean;
  interval?: number;
  onMetricsUpdate?: (metrics: PerformanceMetrics) => void;
};

export function useRenderPerformance(
  options: UsePerformanceMonitorOptions = {}
) {
  const { enabled = true, interval = 1000, onMetricsUpdate } = options;
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    domNodes: 0,
    memoryUsage: 0,
    renderTime: 0,
    fps: 0,
    timestamp: Date.now(),
  });

  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());
  const intervalRef = useRef<NodeJS.Timeout>(null);

  // Count DOM nodes
  const countDOMNodes = useCallback(() => {
    if (typeof document !== "undefined") {
      return document.querySelectorAll("*").length;
    }
    return 0;
  }, []);

  // Get memory usage (if available)
  const getMemoryUsage = useCallback(() => {
    if ("memory" in performance) {
      const memory = (
        performance as unknown as { memory: { usedJSHeapSize: number } }
      ).memory;
      return Math.round(memory.usedJSHeapSize / 1024 / 1024); // MB
    }
    return 0;
  }, []);

  // Measure render time
  const measureRenderTime = useCallback(() => {
    const start = performance.now();
    return new Promise<number>((resolve) => {
      requestAnimationFrame(() => {
        const end = performance.now();
        resolve(end - start);
      });
    });
  }, []);

  // FPS counter
  const updateFPS = useCallback(() => {
    frameCountRef.current++;
    const currentTime = performance.now();

    if (currentTime - lastTimeRef.current >= 1000) {
      const fps = Math.round(
        (frameCountRef.current * 1000) / (currentTime - lastTimeRef.current)
      );
      frameCountRef.current = 0;
      lastTimeRef.current = currentTime;

      return fps;
    }
    return metrics.fps;
  }, [metrics.fps]);

  // Update metrics
  const updateMetrics = useCallback(async () => {
    const newMetrics: PerformanceMetrics = {
      domNodes: countDOMNodes(),
      memoryUsage: getMemoryUsage(),
      renderTime: await measureRenderTime(),
      fps: updateFPS(),
      timestamp: Date.now(),
    };

    setMetrics(newMetrics);
    onMetricsUpdate?.(newMetrics);
  }, [
    countDOMNodes,
    getMemoryUsage,
    measureRenderTime,
    onMetricsUpdate,
    updateFPS,
  ]);

  // Start monitoring
  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Initial update
    updateMetrics();

    // Set up interval
    intervalRef.current = setInterval(updateMetrics, interval);

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, interval, updateMetrics]);

  // Performance warning thresholds
  const warnings = {
    domNodes: {
      low: 1000,
      medium: 5000,
      high: 10_000,
    },
    memoryUsage: {
      low: 50, // MB
      medium: 100, // MB
      high: 200, // MB
    },
    fps: {
      low: 30,
      medium: 45,
      high: 60,
    },
  };

  const getPerformanceStatus = useCallback(() => {
    const status = {
      domNodes: "good" as "good" | "warning" | "critical",
      memoryUsage: "good" as "good" | "warning" | "critical",
      fps: "good" as "good" | "warning" | "critical",
    };

    // DOM nodes status
    if (metrics.domNodes > warnings.domNodes.high) {
      status.domNodes = "critical";
    } else if (metrics.domNodes > warnings.domNodes.medium) {
      status.domNodes = "warning";
    }

    // Memory usage status
    if (metrics.memoryUsage > warnings.memoryUsage.high) {
      status.memoryUsage = "critical";
    } else if (metrics.memoryUsage > warnings.memoryUsage.medium) {
      status.memoryUsage = "warning";
    }

    // FPS status
    if (metrics.fps < warnings.fps.low) {
      status.fps = "critical";
    } else if (metrics.fps < warnings.fps.medium) {
      status.fps = "warning";
    }

    return status;
  }, [metrics.domNodes, metrics.fps, metrics.memoryUsage]);

  const getOptimizationSuggestions = useCallback(() => {
    const suggestions: string[] = [];
    const status = getPerformanceStatus();

    if (status.domNodes === "critical") {
      suggestions.push(
        "Consider implementing virtual scrolling for large lists"
      );
      suggestions.push("Reduce unnecessary DOM elements");
      suggestions.push("Use React.memo for expensive components");
    }

    if (status.memoryUsage === "critical") {
      suggestions.push("Check for memory leaks in useEffect cleanup");
      suggestions.push("Implement proper cleanup for event listeners");
      suggestions.push("Consider lazy loading for heavy components");
    }

    if (status.fps === "critical") {
      suggestions.push(
        "Optimize expensive calculations with useMemo/useCallback"
      );
      suggestions.push("Reduce re-renders with React.memo");
      suggestions.push("Consider using Web Workers for heavy computations");
    }

    return suggestions;
  }, [getPerformanceStatus]);

  return {
    metrics,
    status: getPerformanceStatus(),
    suggestions: getOptimizationSuggestions(),
    updateMetrics,
    resetMetrics: () => {
      frameCountRef.current = 0;
      lastTimeRef.current = performance.now();
    },
  };
}
