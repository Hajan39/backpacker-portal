import { useTranslation } from "react-i18next";

export function SkipLink() {
  const { t } = useTranslation();

  return (
    <a
      className="sr-only rounded-md bg-white px-4 py-3 font-medium text-primary-900 shadow-lg focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-200"
      href="#main-content"
    >
      {t("ui.navigation.skipToContent", "Skip to main content")}
    </a>
  );
}
