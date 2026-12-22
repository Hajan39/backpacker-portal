import type React from "react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

// Maps i18n language codes to Open Graph locale identifiers.
const OG_LOCALE_MAP: Record<string, string> = {
  cs: "cs_CZ",
  de: "de_DE",
  en: "en_US",
  es: "es_ES",
  fr: "fr_FR",
  it: "it_IT",
  ja: "ja_JP",
  ko: "ko_KR",
  nl: "nl_NL",
  pl: "pl_PL",
  pt: "pt_PT",
  ru: "ru_RU",
  th: "th_TH",
  tr: "tr_TR",
  vi: "vi_VN",
  zh: "zh_CN",
};

// All languages served by this site
const SUPPORTED_LANGUAGES = [
  "cs",
  "de",
  "en",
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
] as const;

const SITE_ORIGIN = "https://www.backpackerportal.com";
const PRIVATE_PATH_REGEX = /^\/(?:me|admin|auth)(?:\/|$)/;
const TRAILING_SLASHES_REGEX = /\/+$/;

// Canonical used when a page does not pass one: production host + path, without
// query string or hash, and without a trailing slash (except for the root).
export function defaultCanonicalUrl(pathname: string): string {
  return `${SITE_ORIGIN}${pathname.replace(TRAILING_SLASHES_REGEX, "") || "/"}`;
}

function setCanonical(href: string): void {
  let canonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", href);
}

export type SEOHeadProps = {
  title: string;
  description: string;
  keywords?: string[];
  ogImage?: string;
  canonicalUrl?: string;
  structuredData?: object;
  ogType?: "website" | "article" | "job_posting" | "vehicle";
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  noIndex?: boolean;
  noFollow?: boolean;
};

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  keywords = [],
  ogImage = "/images/backpacker.webp",
  canonicalUrl,
  structuredData,
  ogType = "website",
  author,
  publishedTime,
  modifiedTime,
  section,
  tags = [],
  noIndex = false,
  noFollow = false,
}) => {
  const { i18n } = useTranslation();
  const currentLang = (i18n.language || "en").split("-")[0];

  const MAX_DESCRIPTION_LENGTH = 160;
  const DESCRIPTION_TRUNCATE_LENGTH = 157;

  const fullTitle = `${title} | Backpacker Portal`;
  const fullDescription =
    description.length > MAX_DESCRIPTION_LENGTH
      ? `${description.substring(0, DESCRIPTION_TRUNCATE_LENGTH)}...`
      : description;
  const fullKeywords = [
    "backpacker",
    "travel",
    "jobs",
    "vehicles",
    "community",
    ...keywords,
  ].join(",");

  const ogImageUrl = ogImage.startsWith("http")
    ? ogImage
    : `${SITE_ORIGIN}${ogImage}`;

  const { pathname } = window.location;
  const pageUrl = canonicalUrl || defaultCanonicalUrl(pathname);
  // Private areas are never indexable, whatever the page passes in.
  const blockIndexing = noIndex || PRIVATE_PATH_REGEX.test(pathname);

  useEffect(() => {
    // Update document title
    document.title = fullTitle;

    // Reflect the active language on <html lang> for accessibility + crawlers.
    document.documentElement.lang = currentLang;

    // Update or create meta tags
    const updateMetaTag = (
      name: string,
      content: string,
      property?: string
    ) => {
      const selector = property
        ? `meta[property="${property}"]`
        : `meta[name="${name}"]`;
      let meta = document.querySelector(selector) as HTMLMetaElement;

      if (!meta) {
        meta = document.createElement("meta");
        if (property) {
          meta.setAttribute("property", property);
        } else {
          meta.setAttribute("name", name);
        }
        document.head.appendChild(meta);
      }

      meta.setAttribute("content", content);
    };

    // Basic Meta Tags
    updateMetaTag("description", fullDescription);
    updateMetaTag("keywords", fullKeywords);
    updateMetaTag("author", author || "Backpacker Portal");
    updateMetaTag(
      "robots",
      `${blockIndexing ? "noindex" : "index"}, ${noFollow ? "nofollow" : "follow"}`
    );

    // Open Graph Meta Tags
    updateMetaTag("og:title", fullTitle, "og:title");
    updateMetaTag("og:description", fullDescription, "og:description");
    updateMetaTag("og:type", ogType, "og:type");
    updateMetaTag("og:image", ogImageUrl, "og:image");
    updateMetaTag("og:image:width", "1200", "og:image:width");
    updateMetaTag("og:image:height", "630", "og:image:height");
    updateMetaTag("og:image:alt", title, "og:image:alt");
    updateMetaTag("og:url", pageUrl, "og:url");
    updateMetaTag("og:site_name", "Backpacker Portal", "og:site_name");
    updateMetaTag(
      "og:locale",
      OG_LOCALE_MAP[currentLang] ?? "en_US",
      "og:locale"
    );

    // Twitter Card Meta Tags
    updateMetaTag("twitter:card", "summary_large_image", "twitter:card");
    updateMetaTag("twitter:title", fullTitle, "twitter:title");
    updateMetaTag(
      "twitter:description",
      fullDescription,
      "twitter:description"
    );
    updateMetaTag("twitter:image", ogImageUrl, "twitter:image");
    updateMetaTag("twitter:image:alt", title, "twitter:image:alt");
    updateMetaTag("twitter:site", "@backpackerportal", "twitter:site");

    // Article specific meta tags
    if (ogType === "article") {
      if (author) {
        updateMetaTag("article:author", author, "article:author");
      }
      if (publishedTime) {
        updateMetaTag(
          "article:published_time",
          publishedTime,
          "article:published_time"
        );
      }
      if (modifiedTime) {
        updateMetaTag(
          "article:modified_time",
          modifiedTime,
          "article:modified_time"
        );
      }
      if (section) {
        updateMetaTag("article:section", section, "article:section");
      }
      tags.forEach((tag) => {
        updateMetaTag("article:tag", tag, "article:tag");
      });
    }

    setCanonical(pageUrl);

    // Structured Data
    if (structuredData) {
      let script = document.querySelector(
        'script[type="application/ld+json"]'
      ) as HTMLScriptElement;
      if (!script) {
        script = document.createElement("script");
        script.setAttribute("type", "application/ld+json");
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(structuredData);
    }

    // Hreflang — tell crawlers this page is available in all supported languages.
    // Since i18n is client-side (no URL prefixes), all variants point to the same URL.
    const existingHreflangs = document.querySelectorAll(
      'link[rel="alternate"][hreflang]'
    );
    for (const el of existingHreflangs) {
      el.remove();
    }
    for (const lang of SUPPORTED_LANGUAGES) {
      const link = document.createElement("link");
      link.setAttribute("rel", "alternate");
      link.setAttribute("hreflang", lang);
      link.setAttribute("href", pageUrl);
      document.head.appendChild(link);
    }
    const xDefault = document.createElement("link");
    xDefault.setAttribute("rel", "alternate");
    xDefault.setAttribute("hreflang", "x-default");
    xDefault.setAttribute("href", pageUrl);
    document.head.appendChild(xDefault);

    // Cleanup function
    return () => {
      document.title = "Backpacker Portal";
      const hreflangLinks = document.querySelectorAll(
        'link[rel="alternate"][hreflang]'
      );
      for (const el of hreflangLinks) {
        el.remove();
      }
      // By now the URL is the next route's, which may not render a SEOHead.
      setCanonical(defaultCanonicalUrl(window.location.pathname));
    };
  }, [
    fullTitle,
    fullDescription,
    fullKeywords,
    ogImageUrl,
    pageUrl,
    structuredData,
    ogType,
    author,
    publishedTime,
    modifiedTime,
    section,
    tags,
    blockIndexing,
    noFollow,
    title,
    currentLang,
  ]);

  // This component doesn't render anything visible
  return null;
};
