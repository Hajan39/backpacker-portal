// i18n/i18n.ts
import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import Backend from "i18next-http-backend";
import { initReactI18next } from "react-i18next";
import type { Translations } from "@/types/i18n";

// Extend react-i18next types
declare module "react-i18next" {
  type CustomTypeOptions = {
    defaultNS: "translation";
    resources: {
      translation: Translations;
    };
  };
}

// Languages we ship translations for (public/locales/*). Guards the detector
// so an unsupported browser locale (e.g. "hu") falls back to English instead
// of 404-ing on a missing translation file.
const SUPPORTED_LANGUAGES = [
  "en",
  "cs",
  "de",
  "es",
  "fr",
  "it",
  "ja",
  "ko",
  "nl",
  "pl",
  "pt",
  "ru",
  "th",
  "tr",
  "vi",
  "zh",
];

// /cs/guides is in Czech whatever the browser prefers.
const GUIDE_LANGUAGE = /^\/([a-z]{2})\/guides(?:\/|$)/;
const detector = new LanguageDetector();
detector.addDetector({
  name: "guideAddress",
  lookup: () => window.location.pathname.match(GUIDE_LANGUAGE)?.[1],
});

i18n
  .use(Backend) // load translations using http (default public/assets/locals/en/translations)
  .use(detector) // detect user language
  .use(initReactI18next) // pass the i18n instance to react-i18next.
  .init({
    // No hard-coded `lng`: let the detector pick the visitor's language.
    // Real users see their own language automatically; crawlers (no
    // localStorage, no matching Accept-Language) fall back to English, so the
    // indexed content stays in one language. Only the guides have an address
    // for each language.
    fallbackLng: "en",
    supportedLngs: SUPPORTED_LANGUAGES,
    load: "languageOnly", // map "cs-CZ" -> "cs"
    detection: {
      // Remember an explicit switch first; otherwise use the browser language.
      order: ["guideAddress", "localStorage", "navigator"],
      caches: ["localStorage"],
      // Store "cs", not "cs-CZ": the rest of the app keys flags, labels and
      // date locales by the bare language code.
      convertDetectedLanguage: (lng: string) => lng.split("-")[0],
    },
    debug: import.meta.env.DEV,
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    ns: ["translation"],
    defaultNS: "translation",
  });
