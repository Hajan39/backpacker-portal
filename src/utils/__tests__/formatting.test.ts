import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { formatDate, formatRelativeTime, truncateText } from "../formatting";

describe("Formatting Utils", () => {
  describe("formatDate", () => {
    it("formats date correctly", () => {
      const date = new Date("2024-03-15");
      const formatted = formatDate(date);
      expect(formatted).toContain("Mar");
      expect(formatted).toContain("15");
      expect(formatted).toContain("2024");
    });

    it("handles different months", () => {
      const january = new Date("2024-01-01");
      const december = new Date("2024-12-25");

      expect(formatDate(january)).toContain("Jan");
      expect(formatDate(december)).toContain("Dec");
    });
  });

  describe("formatRelativeTime", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2024-03-15T12:00:00Z"));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('returns "just now" for very recent times', () => {
      const now = new Date();
      const tenSecondsAgo = new Date(now.getTime() - 10 * 1000);
      expect(formatRelativeTime(tenSecondsAgo)).toBe("just now");
    });

    it("returns minutes ago for times within an hour", () => {
      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
      expect(formatRelativeTime(fiveMinutesAgo)).toBe("5 minutes ago");
    });

    it("returns hours ago for times within a day", () => {
      const now = new Date();
      const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);
      expect(formatRelativeTime(threeHoursAgo)).toBe("3 hours ago");
    });

    it("returns days ago for times within a week", () => {
      const now = new Date();
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
      expect(formatRelativeTime(twoDaysAgo)).toBe("2 days ago");
    });

    it("returns formatted date for times older than a week", () => {
      const now = new Date();
      const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      const result = formatRelativeTime(twoWeeksAgo);
      // Should be a formatted date, not relative time
      expect(result).not.toContain("ago");
      expect(result).toContain("Mar");
    });
  });

  describe("truncateText", () => {
    it("returns original text if shorter than maxLength", () => {
      const text = "Hello";
      expect(truncateText(text, 10)).toBe("Hello");
    });

    it("returns original text if equal to maxLength", () => {
      const text = "Hello";
      expect(truncateText(text, 5)).toBe("Hello");
    });

    it("truncates text and adds ellipsis if longer than maxLength", () => {
      const text = "Hello, World!";
      expect(truncateText(text, 5)).toBe("Hello...");
    });

    it("handles empty string", () => {
      expect(truncateText("", 10)).toBe("");
    });

    it("handles maxLength of 0", () => {
      expect(truncateText("Hello", 0)).toBe("...");
    });

    it("truncates long text correctly", () => {
      const longText =
        "This is a very long text that should be truncated at some point";
      const result = truncateText(longText, 20);
      expect(result).toBe("This is a very long ...");
      expect(result.length).toBe(23); // 20 chars + "..."
    });
  });
});
