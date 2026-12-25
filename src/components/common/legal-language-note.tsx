import { useTranslation } from "react-i18next";

/** The legal texts exist in these languages; elsewhere people get English. */
const LANGUAGES = {
  privacy: ["en", "cs", "es"],
  terms: ["en", "cs"],
};

export function useLegalLanguage(document: keyof typeof LANGUAGES) {
  const { t, i18n } = useTranslation();
  const own = LANGUAGES[document].includes(i18n.language);
  return {
    /** For the `lang` attribute, so that screen readers read it properly. */
    lang: own ? undefined : "en",
    note: own ? null : (
      <p
        className="mx-auto mb-8 max-w-4xl rounded-lg border border-warning-line bg-warning-soft p-4 text-warning"
        lang={i18n.language}
      >
        {t("footer.legal.inEnglish", "This document is shown in English.")}
      </p>
    ),
  };
}
