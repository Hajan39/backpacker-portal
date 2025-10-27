import { useEffect } from 'react';
import { onCLS, onFCP, onLCP, onTTFB } from 'web-vitals';

// Type declarations for window extensions
declare global {
    interface Window {
        gtag?: (...args: any[]) => void;
        Sentry?: {
            captureMessage: (message: string, options?: any) => void;
        };
    }
}

export const usePerformanceMonitoring = () => {
    useEffect(() => {
        // Report Core Web Vitals
        const reportWebVitals = (metric: any) => {
            // Send to analytics service (Google Analytics, Sentry, etc.)
            console.log('[Performance]', metric.name, metric.value);

            // Example: Send to Google Analytics
            if (typeof window !== 'undefined' && window.gtag) {
                window.gtag('event', metric.name, {
                    event_category: 'Web Vitals',
                    event_label: metric.id,
                    value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
                    custom_map: { metric_value: metric.value },
                    non_interaction: true,
                });
            }

            // Example: Send to Sentry
            if (typeof window !== 'undefined' && window.Sentry) {
                window.Sentry.captureMessage(`Web Vital: ${metric.name}`, {
                    level: 'info',
                    tags: {
                        metric: metric.name,
                        value: metric.value,
                    },
                    extra: {
                        metric,
                    },
                });
            }
        };

        // Monitor Core Web Vitals
        onCLS(reportWebVitals);
        onFCP(reportWebVitals);
        onLCP(reportWebVitals);
        onTTFB(reportWebVitals);

        // Monitor navigation timing
        const reportNavigationTiming = () => {
            if (typeof window !== 'undefined' && window.performance) {
                const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
                if (navigation) {
                    console.log('[Navigation Timing]', {
                        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
                        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
                        totalTime: navigation.loadEventEnd - navigation.fetchStart,
                    });
                }
            }
        };

        // Report navigation timing when page loads
        if (document.readyState === 'complete') {
            reportNavigationTiming();
        } else {
            window.addEventListener('load', reportNavigationTiming);
        }

        // Monitor resource loading times
        const reportResourceTiming = () => {
            if (typeof window !== 'undefined' && window.performance) {
                const resources = window.performance.getEntriesByType('resource');
                const slowResources = resources.filter((resource: any) => {
                    return resource.duration > 1000; // Resources taking more than 1 second
                });

                if (slowResources.length > 0) {
                    console.log('[Slow Resources]', slowResources.map((resource: any) => ({
                        name: resource.name,
                        duration: resource.duration,
                        size: resource.transferSize,
                    })));
                }
            }
        };

        // Report resource timing after a delay to capture all resources
        setTimeout(reportResourceTiming, 3000);

    }, []);
};

// Utility function to measure component render time
export const measureRenderTime = (componentName: string) => {
    const startTime = performance.now();

    return () => {
        const endTime = performance.now();
        const renderTime = endTime - startTime;

        console.log(`[Render Time] ${componentName}: ${renderTime.toFixed(2)}ms`);

        // Report slow renders (>16ms for 60fps)
        if (renderTime > 16) {
            console.warn(`[Slow Render] ${componentName} took ${renderTime.toFixed(2)}ms`);
        }
    };
};

// Hook for measuring component mount time
export const useComponentMountTime = (componentName: string) => {
    useEffect(() => {
        const startTime = performance.now();

        return () => {
            const mountTime = performance.now() - startTime;
            console.log(`[Mount Time] ${componentName}: ${mountTime.toFixed(2)}ms`);
        };
    }, [componentName]);
};
