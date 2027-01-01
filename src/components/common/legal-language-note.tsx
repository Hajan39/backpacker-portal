import { useTranslation } from "react-i18next";
import { Notice } from "@/components/common/notice";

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
      <Notice
        className="mx-auto mb-8 max-w-4xl"
        lang={i18n.language}
        tone="warning"
      >
        {t("footer.legal.inEnglish", "This document is shown in English.")}
      </Notice>
    ),
  };
}
