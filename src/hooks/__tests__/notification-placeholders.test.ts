import { createInstance } from "i18next";
import { expect, it } from "vitest";
import type { MemberNotification } from "@/services/notifications/notifications-service";
import texts from "../../../public/locales/en/translation.json";
import { notificationText } from "../use-notifications";

it("fills every placeholder of every notification", async () => {
  const i18n = createInstance();
  await i18n.init({
    lng: "en",
    resources: { en: { translation: texts } },
  });
  const params = {
    title: "Van",
    price: 10,
    currency: "NZD",
    total: 3,
    reason: "spam",
    days: 7,
  };
  const kinds = Object.entries(texts.activity).filter(
    // "email" and "push" hold the words around the texts.
    ([, text]) => typeof text === "string"
  );
  expect(kinds.length).toBeGreaterThan(10);
  for (const [kind] of kinds) {
    const text = notificationText(
      i18n.t,
      { kind, params } as unknown as MemberNotification,
      "en"
    );
    expect(text, kind).not.toMatch(/\{\{|activity\./);
  }
  expect(
    notificationText(i18n.t, {
      kind: "invite_reward",
      params: { days: 7 },
    } as unknown as MemberNotification)
  ).toContain("7 days");
});
