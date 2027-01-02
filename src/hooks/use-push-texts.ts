import { useTranslation } from "react-i18next";
import { isApp } from "@/settings/platform";

/** The app is no site in a browser, so it says it in other words. */
export function usePushTexts() {
  const { t } = useTranslation(isApp ? ["translation", "app"] : "translation");
  if (isApp) {
    return {
      description: t("app:push.description"),
      blocked: t("app:push.blocked"),
    };
  }
  return {
    description: t(
      "activity.push.description",
      "Get a notification when someone makes an offer or writes to you, even when the site is closed."
    ),
    blocked: t(
      "activity.push.blocked",
      "Notifications are blocked in your browser settings."
    ),
  };
}
