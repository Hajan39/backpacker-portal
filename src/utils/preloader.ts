/**
 * Preloader for critical components and resources
 */

// Preload critical components
const preloadComponents = {
  fileUpload: () => import('../components/common/file-upload'),
  feedbackList: () => import('../components/feedback/feedback-list'),
  feedbackDetailModal: () =>
    import('../components/feedback/feedback-detail-modal'),
  privacySettings: () => import('../components/banners/privacy-settings'),
  virtualList: () => import('../components/layout/virtual-list'),
  virtualGrid: () => import('../components/layout/virtual-grid'),
};

// Preload critical services
const preloadServices = {
  vehiclesService: () => import('../services/vehicles/vehicles-service'),
  jobsService: () => import('../services/jobs/jobs-service'),
  feedbackService: () => import('../services/feedback/feedback-service'),
  fileUploadService: () =>
    import('../services/file-upload/file-upload-service'),
};

// Preload critical routes
const preloadRoutes = {
  jobs: () => import('../components/pages/jobs-page'),
  vehicles: () => import('../components/pages/vehicles-market-page'),
  feedback: () => import('../components/pages/feedback-page'),
  community: () => import('../routes/community.lazy'),
};

type PreloaderOptions = {
  delay?: number;
  onIdle?: boolean;
};

class ComponentPreloader {
  private readonly preloaded = new Set<string>();
  private readonly preloading = new Set<string>();

  /**
   * Preload a specific component
   */
  async preload(key: string, loader: () => Promise<any>): Promise<void> {
    if (this.preloaded.has(key) || this.preloading.has(key)) {
      return;
    }

    this.preloading.add(key);

    try {
      await loader();
      this.preloaded.add(key);
      console.log(`✅ Preloaded: ${key}`);
    } catch (error) {
      console.warn(`❌ Failed to preload ${key}:`, error);
    } finally {
      this.preloading.delete(key);
    }
  }

  /**
   * Preload multiple items
   */
  async preloadBatch(
    items: Record<string, () => Promise<any>>,
    options: PreloaderOptions = {}
  ): Promise<void> {
    const { delay = 100, onIdle = true } = options;

    const preloadItem = async (key: string, loader: () => Promise<any>) => {
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      await this.preload(key, loader);
    };

    if (onIdle && 'requestIdleCallback' in window) {
      // Use requestIdleCallback if available
      for (const [key, loader] of Object.entries(items)) {
        requestIdleCallback(() => preloadItem(key, loader));
      }
    } else {
      // Fallback to setTimeout
      for (const [key, loader] of Object.entries(items)) {
        setTimeout(() => preloadItem(key, loader), delay);
      }
    }
  }

  /**
   * Preload components likely to be used soon
   */
  preloadCritical(): void {
    this.preloadBatch(preloadComponents, { delay: 50 });
  }

  /**
   * Preload services for faster API calls
   */
  preloadServices(): void {
    this.preloadBatch(preloadServices, { delay: 200 });
  }

  /**
   * Preload routes user might navigate to
   */
  preloadRoutes(): void {
    this.preloadBatch(preloadRoutes, { delay: 500 });
  }

  /**
   * Preload everything in stages
   */
  preloadAll(): void {
    // Stage 1: Critical components (immediate)
    setTimeout(() => this.preloadCritical(), 100);

    // Stage 2: Services (after 1 second)
    setTimeout(() => this.preloadServices(), 1000);

    // Stage 3: Routes (after 2 seconds)
    setTimeout(() => this.preloadRoutes(), 2000);
  }

  /**
   * Get preloader statistics
   */
  getStats() {
    return {
      preloaded: this.preloaded.size,
      preloading: this.preloading.size,
      items: Array.from(this.preloaded),
    };
  }
}

// Global preloader instance
export const preloader = new ComponentPreloader();

// Auto-start preloading on app load
if (typeof window !== 'undefined') {
  // Wait for initial render to complete
  setTimeout(() => {
    preloader.preloadAll();
  }, 1000);
}
