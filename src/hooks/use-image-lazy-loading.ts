import { useCallback, useEffect, useRef, useState } from 'react';

type UseImageLazyLoadingOptions = {
  threshold?: number;
  rootMargin?: string;
  fallbackSrc?: string;
};

type UseImageLazyLoadingReturn = {
  isInView: boolean;
  isLoaded: boolean;
  hasError: boolean;
  ref: React.RefObject<HTMLElement | null>;
  loadImage: () => void;
};

export const useImageLazyLoading = (
  options: UseImageLazyLoadingOptions = {}
): UseImageLazyLoadingReturn => {
  const { threshold = 0.1, rootMargin = '50px' } = options;

  const [isInView, setIsInView] = useState(false);
  const [isLoaded] = useState(false);
  const [hasError] = useState(false);
  const ref = useRef<HTMLElement>(null);

  const loadImage = useCallback(() => {
    setIsInView(true);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin]);

  return {
    isInView,
    isLoaded,
    hasError,
    ref,
    loadImage,
  };
};

/**
 * Hook for preloading multiple images
 */
export const useImagePreloader = (imageUrls: string[]) => {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const [loadingImages, setLoadingImages] = useState<Set<string>>(new Set());

  const preloadImage = useCallback(
    async (url: string) => {
      if (loadedImages.has(url) || loadingImages.has(url)) {
        return;
      }

      setLoadingImages((prev) => new Set(prev).add(url));

      try {
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = url;
        });

        setLoadedImages((prev) => new Set(prev).add(url));
      } catch (error) {
        console.warn(`Failed to preload image: ${url}`, error);
      } finally {
        setLoadingImages((prev) => {
          const newSet = new Set(prev);
          newSet.delete(url);
          return newSet;
        });
      }
    },
    [loadedImages, loadingImages]
  );

  const preloadAll = useCallback(async () => {
    const promises = imageUrls.map((url) => preloadImage(url));
    await Promise.allSettled(promises);
  }, [imageUrls, preloadImage]);

  useEffect(() => {
    preloadAll();
  }, [preloadAll]);

  return {
    loadedImages,
    loadingImages,
    isAllLoaded: loadedImages.size === imageUrls.length,
    preloadImage,
    preloadAll,
  };
};

/**
 * Hook for responsive image loading
 */
export const useResponsiveImage = (
  imageUrl: string,
  breakpoints: { [key: string]: number }
) => {
  const [currentSrc, setCurrentSrc] = useState(imageUrl);
  const [isLoading, setIsLoading] = useState(false);

  const updateImageForBreakpoint = useCallback(
    (width: number) => {
      const url = new URL(imageUrl);
      url.searchParams.set('w', width.toString());
      setCurrentSrc(url.toString());
    },
    [imageUrl]
  );

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      let selectedBreakpoint = Object.keys(breakpoints)[0];

      for (const [breakpoint, minWidth] of Object.entries(breakpoints)) {
        if (width >= minWidth) {
          selectedBreakpoint = breakpoint;
        }
      }

      updateImageForBreakpoint(breakpoints[selectedBreakpoint]);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [breakpoints, updateImageForBreakpoint]);

  return {
    currentSrc,
    isLoading,
    setIsLoading,
  };
};
