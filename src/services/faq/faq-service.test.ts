import { expect, it, vi } from "vitest";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { canPublish, faqIn, filledTexts } from "./faq-service";

const text = (question: string) => ({ question, answer: "Yes." });

it("answers in the language of the reader", () => {
  const texts = { cs: text("Ano?"), en: text("Yes?"), de: text("Ja?") };
  expect(faqIn(texts, "de")).toEqual({ ...text("Ja?"), language: "de" });
});

it("falls back to English, then to whatever there is", () => {
  expect(faqIn({ cs: text("Ano?"), en: text("Yes?") }, "fr")?.language).toBe(
    "en"
  );
  expect(faqIn({ cs: text("Ano?") }, "fr")?.language).toBe("cs");
  expect(faqIn({ pl: text("Tak?") }, "fr")?.language).toBe("pl");
  expect(faqIn({}, "fr")).toBeUndefined();
});

it("needs Czech or English to publish", () => {
  expect(canPublish({ cs: text("Ano?") })).toBe(true);
  expect(canPublish({ en: text("Yes?") })).toBe(true);
  expect(canPublish({ de: text("Ja?") })).toBe(false);
});

it("leaves out empty languages and refuses half of one", () => {
  const empty = { question: " ", answer: "" };
  expect(
    filledTexts({ cs: { question: " Ano? ", answer: "Yes.\n" }, en: empty })
  ).toEqual({ cs: text("Ano?") });
  expect(
    filledTexts({ cs: text("Ano?"), en: { question: "Yes?", answer: " " } })
  ).toBeNull();
  expect(filledTexts({ cs: empty })).toBeNull();
});
