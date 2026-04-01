/**
 * Image optimization utilities
 */

export type ImageOptimizationOptions = {
  width?: number;
  height?: number;
  quality?: number;
  format?: "webp" | "jpeg" | "png";
  fit?: "cover" | "contain" | "fill" | "inside" | "outside";
};

/**
 * Generate optimized image URL with parameters
 */
export const generateOptimizedImageUrl = (
  originalUrl: string,
  options: ImageOptimizationOptions = {}
): string => {
  const url = new URL(originalUrl);

  // Add optimization parameters
  if (options.width) {
    url.searchParams.set("w", options.width.toString());
  }
  if (options.height) {
    url.searchParams.set("h", options.height.toString());
  }
  if (options.quality) {
    url.searchParams.set("q", options.quality.toString());
  }
  if (options.format) {
    url.searchParams.set("f", options.format);
  }
  if (options.fit) {
    url.searchParams.set("fit", options.fit);
  }

  return url.toString();
};

/**
 * Generate WebP version of image URL
 */
export const generateWebpUrl = (originalUrl: string): string =>
  generateOptimizedImageUrl(originalUrl, { format: "webp" });

/**
 * Generate responsive image URLs for different screen sizes
 */
export const generateResponsiveImageUrls = (
  originalUrl: string,
  sizes: number[]
): string[] =>
  sizes.map((size) => generateOptimizedImageUrl(originalUrl, { width: size }));

/**
 * Generate srcset string for responsive images
 */
export const generateSrcSet = (
  originalUrl: string,
  sizes: number[]
): string => {
  const urls = generateResponsiveImageUrls(originalUrl, sizes);
  return urls.map((url, index) => `${url} ${sizes[index]}w`).join(", ");
};

/**
 * Check if WebP is supported by the browser
 */
export const isWebPSupported = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const dataUrl = canvas.toDataURL("image/webp");
    return dataUrl ? dataUrl.indexOf("data:image/webp") === 0 : false;
  } catch {
    return false;
  }
};

/**
 * Preload image for better performance
 */
export const preloadImage = (src: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });

/**
 * Generate placeholder image URL
 */
export const generatePlaceholderUrl = (
  width: number,
  height: number,
  text?: string
): string => {
  const params = new URLSearchParams({
    w: width.toString(),
    h: height.toString(),
    bg: "f3f4f6",
    text: text || "Image",
    color: "9ca9c1",
  });

  return `https://via.placeholder.com/${width}x${height}?${params.toString()}`;
};

// Constants for image calculations
const DEFAULT_ASPECT_RATIO = 16 / 9;

/**
 * Calculate optimal image dimensions based on container
 */
export const calculateOptimalDimensions = (
  containerWidth: number,
  containerHeight: number,
  aspectRatio: number = DEFAULT_ASPECT_RATIO
): { width: number; height: number } => {
  let width = containerWidth;
  let height = containerWidth / aspectRatio;

  if (height > containerHeight) {
    height = containerHeight;
    width = containerHeight * aspectRatio;
  }

  return { width: Math.round(width), height: Math.round(height) };
};

/**
 * Generate image sizes attribute for responsive images
 */
export const generateImageSizes = (breakpoints: {
  [key: string]: number;
}): string =>
  Object.entries(breakpoints)
    .map(([media, width]) => `${media} ${width}px`)
    .join(", ");
