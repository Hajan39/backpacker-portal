import { describe, expect, it } from "vitest";
import {
  calculateOptimalDimensions,
  generateImageSizes,
  generateOptimizedImageUrl,
  generatePlaceholderUrl,
  generateResponsiveImageUrls,
  generateSrcSet,
  generateWebpUrl,
  isWebPSupported,
} from "../image-utils";

describe("generateOptimizedImageUrl", () => {
  const baseUrl = "https://example.com/image.jpg";

  it("returns original URL with no options", () => {
    const result = generateOptimizedImageUrl(baseUrl);
    expect(result).toBe(baseUrl);
  });

  it("adds width parameter", () => {
    const result = generateOptimizedImageUrl(baseUrl, { width: 800 });
    expect(result).toContain("w=800");
  });

  it("adds height parameter", () => {
    const result = generateOptimizedImageUrl(baseUrl, { height: 600 });
    expect(result).toContain("h=600");
  });

  it("adds quality parameter", () => {
    const result = generateOptimizedImageUrl(baseUrl, { quality: 80 });
    expect(result).toContain("q=80");
  });

  it("adds format parameter", () => {
    const result = generateOptimizedImageUrl(baseUrl, { format: "webp" });
    expect(result).toContain("f=webp");
  });

  it("adds fit parameter", () => {
    const result = generateOptimizedImageUrl(baseUrl, { fit: "cover" });
    expect(result).toContain("fit=cover");
  });

  it("combines multiple parameters", () => {
    const result = generateOptimizedImageUrl(baseUrl, {
      width: 800,
      height: 600,
      quality: 80,
      format: "webp",
      fit: "contain",
    });
    expect(result).toContain("w=800");
    expect(result).toContain("h=600");
    expect(result).toContain("q=80");
    expect(result).toContain("f=webp");
    expect(result).toContain("fit=contain");
  });
});

describe("generateWebpUrl", () => {
  it("adds webp format to URL", () => {
    const result = generateWebpUrl("https://example.com/image.jpg");
    expect(result).toContain("f=webp");
  });
});

describe("generateResponsiveImageUrls", () => {
  it("generates URLs for each size", () => {
    const urls = generateResponsiveImageUrls(
      "https://example.com/image.jpg",
      [320, 640, 1024]
    );
    expect(urls).toHaveLength(3);
    expect(urls[0]).toContain("w=320");
    expect(urls[1]).toContain("w=640");
    expect(urls[2]).toContain("w=1024");
  });

  it("returns empty array for empty sizes", () => {
    const urls = generateResponsiveImageUrls(
      "https://example.com/image.jpg",
      []
    );
    expect(urls).toHaveLength(0);
  });
});

describe("generateSrcSet", () => {
  it("generates valid srcset string", () => {
    const srcSet = generateSrcSet("https://example.com/image.jpg", [
      320, 640,
    ]);
    expect(srcSet).toContain("320w");
    expect(srcSet).toContain("640w");
    expect(srcSet).toContain(", ");
  });
});

describe("isWebPSupported", () => {
  it("returns false in jsdom (no real canvas support)", () => {
    // jsdom doesn't support canvas.toDataURL fully, so this verifies
    // the function handles the environment gracefully
    expect(isWebPSupported()).toBe(false);
  });
});

describe("generatePlaceholderUrl", () => {
  it("generates URL with dimensions", () => {
    const result = generatePlaceholderUrl(200, 100);
    expect(result).toContain("200x100");
    expect(result).toContain("w=200");
    expect(result).toContain("h=100");
  });

  it("includes custom text", () => {
    const result = generatePlaceholderUrl(200, 100, "No Image");
    expect(result).toContain("No+Image");
  });

  it("uses default text when none provided", () => {
    const result = generatePlaceholderUrl(200, 100);
    expect(result).toContain("Image");
  });
});

describe("calculateOptimalDimensions", () => {
  it("fits width-constrained images", () => {
    const result = calculateOptimalDimensions(800, 600);
    expect(result.width).toBeLessThanOrEqual(800);
    expect(result.height).toBeLessThanOrEqual(600);
  });

  it("fits height-constrained images", () => {
    const result = calculateOptimalDimensions(1000, 200, 16 / 9);
    expect(result.height).toBeLessThanOrEqual(200);
    expect(result.width).toBeLessThanOrEqual(1000);
  });

  it("returns rounded values", () => {
    const result = calculateOptimalDimensions(333, 999);
    expect(Number.isInteger(result.width)).toBe(true);
    expect(Number.isInteger(result.height)).toBe(true);
  });

  it("uses custom aspect ratio", () => {
    const result = calculateOptimalDimensions(400, 400, 1);
    expect(result.width).toBe(400);
    expect(result.height).toBe(400);
  });
});

describe("generateImageSizes", () => {
  it("generates media query string", () => {
    const sizes = generateImageSizes({
      "(max-width: 768px)": 640,
      "(max-width: 1024px)": 960,
    });
    expect(sizes).toContain("(max-width: 768px) 640px");
    expect(sizes).toContain("(max-width: 1024px) 960px");
  });

  it("separates entries with comma", () => {
    const sizes = generateImageSizes({
      "(max-width: 768px)": 640,
      "(max-width: 1024px)": 960,
    });
    expect(sizes).toContain(", ");
  });
});
