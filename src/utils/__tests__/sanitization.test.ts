import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  sanitizeText,
  sanitizeEmail,
  sanitizeTags,
  sanitizeUrl,
  sanitizeFileName,
  containsDangerousContent,
} from "../sanitization";

describe("Sanitization Utils", () => {
  describe("non-ASCII text", () => {
    it("keeps accented letters, other scripts, currency signs and emoji", () => {
      expect(sanitizeText("Jiří Šťastný")).toBe("Jiří Šťastný");
      expect(sanitizeText("Привет 你好 €25 🏕️")).toBe("Привет 你好 €25 🏕️");
    });

    it("still removes control characters", () => {
      expect(sanitizeText("a\u0000b\u0007c\u0085d")).toBe("abcd");
      expect(sanitizeText("line1\nline2\tend")).toBe("line1\nline2\tend");
    });
  });

  describe("escapeHtml", () => {
    it("escapes HTML entities", () => {
      expect(escapeHtml("<script>alert('xss')</script>")).toBe(
        "&lt;script&gt;alert(&#x27;xss&#x27;)&lt;&#x2F;script&gt;"
      );
    });

    it("escapes ampersand", () => {
      expect(escapeHtml("Tom & Jerry")).toBe("Tom &amp; Jerry");
    });

    it("escapes quotes", () => {
      expect(escapeHtml('"Hello"')).toBe("&quot;Hello&quot;");
    });

    it("handles empty string", () => {
      expect(escapeHtml("")).toBe("");
    });

    it("handles non-string input", () => {
      expect(escapeHtml(123 as any)).toBe("123");
      expect(escapeHtml(null as any)).toBe("null");
    });

    it("preserves safe text", () => {
      expect(escapeHtml("Hello World")).toBe("Hello World");
    });
  });

  describe("sanitizeText", () => {
    it("trims whitespace", () => {
      expect(sanitizeText("  hello  ")).toBe("hello");
    });

    it("removes script tags", () => {
      const malicious = 'Hello<script>alert("xss")</script>World';
      const result = sanitizeText(malicious);
      expect(result).not.toContain("<script>");
      expect(result).not.toContain("</script>");
    });

    it("removes javascript: protocol", () => {
      const result = sanitizeText("javascript:alert(1)");
      expect(result).not.toContain("javascript:");
    });

    it("removes event handlers", () => {
      const result = sanitizeText('<img onerror="alert(1)">');
      expect(result).not.toContain("onerror=");
    });

    it("respects maxLength option", () => {
      const longText = "a".repeat(2000);
      const result = sanitizeText(longText, { maxLength: 100 });
      expect(result.length).toBeLessThanOrEqual(100);
    });

    it("returns empty string for non-string input", () => {
      expect(sanitizeText(null as any)).toBe("");
      expect(sanitizeText(undefined as any)).toBe("");
    });

    it("handles allowUrls option", () => {
      const textWithUrl = "Check https://example.com for more";
      const withUrls = sanitizeText(textWithUrl, { allowUrls: true });
      const withoutUrls = sanitizeText(textWithUrl, { allowUrls: false });

      expect(withUrls).toContain("https://example.com");
      expect(withoutUrls).not.toContain("https://example.com");
    });
  });

  describe("sanitizeEmail", () => {
    it("returns valid email unchanged", () => {
      expect(sanitizeEmail("test@example.com")).toBe("test@example.com");
    });

    it("converts to lowercase", () => {
      expect(sanitizeEmail("Test@EXAMPLE.COM")).toBe("test@example.com");
    });

    it("trims whitespace", () => {
      expect(sanitizeEmail("  test@example.com  ")).toBe("test@example.com");
    });

    it("removes invalid characters", () => {
      expect(sanitizeEmail("test<script>@example.com")).not.toContain(
        "<script>"
      );
    });
  });

  describe("sanitizeTags", () => {
    it("returns array of sanitized tags", () => {
      const tags = ["Hello", "World", "Test"];
      const result = sanitizeTags(tags);
      // Note: sanitizeTags doesn't lowercase, it preserves case
      expect(result).toEqual(["Hello", "World", "Test"]);
    });

    it("removes empty tags", () => {
      const tags = ["Hello", "", "World", "  "];
      const result = sanitizeTags(tags);
      expect(result).toEqual(["Hello", "World"]);
    });

    it("preserves different case variations as separate tags", () => {
      const tags = ["hello", "Hello", "HELLO"];
      const result = sanitizeTags(tags);
      // Case is preserved, so all 3 are kept
      expect(result).toEqual(["hello", "Hello", "HELLO"]);
    });

    it("sanitizes but preserves all valid tags", () => {
      const tags = ["tag1", "tag2", "Tag1", "TAG2", "tag3"];
      const result = sanitizeTags(tags);
      expect(result).toHaveLength(5);
    });

    it("handles empty array", () => {
      expect(sanitizeTags([])).toEqual([]);
    });
  });

  describe("sanitizeUrl", () => {
    it("normalizes valid HTTP and HTTPS URLs", () => {
      expect(sanitizeUrl("https://example.com")).toBe("https://example.com/");
      expect(sanitizeUrl("http://example.com/path")).toBe("http://example.com/path");
    });

    it("adds HTTPS to a valid URL without a scheme", () => {
      expect(sanitizeUrl("example.com")).toBe("https://example.com/");
      expect(sanitizeUrl("example.com/path?q=1")).toBe("https://example.com/path?q=1");
    });

    it("rejects empty and whitespace-only input", () => {
      expect(sanitizeUrl("")).toBe("");
      expect(sanitizeUrl("   ")).toBe("");
    });

    it("rejects dangerous and unsupported schemes", () => {
      expect(sanitizeUrl("javascript:alert(1)")).toBe("");
      expect(sanitizeUrl("data:text/html,<script>alert(1)</script>")).toBe("");
      expect(sanitizeUrl("vbscript:msgbox(1)")).toBe("");
      expect(sanitizeUrl("file:///etc/passwd")).toBe("");
    });

    it("rejects protocol-relative URLs, credentials and malformed URLs", () => {
      expect(sanitizeUrl("//example.com/path")).toBe("");
      expect(sanitizeUrl("https://user:pass@example.com")).toBe("");
      expect(sanitizeUrl("https://")).toBe("");
      expect(sanitizeUrl("https://example.com:invalid")).toBe("");
    });

    it("trims surrounding whitespace", () => {
      expect(sanitizeUrl("  https://example.com  ")).toBe("https://example.com/");
    });
  });

  describe("sanitizeFileName", () => {
    it("returns safe filename unchanged", () => {
      expect(sanitizeFileName("document.pdf")).toBe("document.pdf");
    });

    it("removes path traversal characters", () => {
      const result = sanitizeFileName("../etc/passwd");
      expect(result).not.toContain("..");
      expect(result).not.toContain("/");
    });

    it("removes dangerous characters", () => {
      const result = sanitizeFileName("file<script>.txt");
      expect(result).not.toContain("<");
      expect(result).not.toContain(">");
    });

    it("handles empty filename", () => {
      expect(sanitizeFileName("")).toBe("");
    });
  });

  describe("containsDangerousContent", () => {
    it("returns true for script tags", () => {
      expect(containsDangerousContent("<script>alert(1)</script>")).toBe(true);
    });

    it("returns true for javascript: protocol", () => {
      expect(containsDangerousContent("javascript:alert(1)")).toBe(true);
    });

    it("returns true for event handlers", () => {
      expect(containsDangerousContent('<img onerror="alert(1)">')).toBe(true);
    });

    it("returns false for safe content", () => {
      expect(containsDangerousContent("Hello World")).toBe(false);
    });
  });
});
