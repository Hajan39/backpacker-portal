import { useQuery } from "@tanstack/react-query";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { type GuideTexts, guidePath, guideText } from "../../../api/_guides";

async function load(language: string): Promise<GuideTexts> {
  const res = await fetch(`/guide-texts/${language}.json`);
  if (!res.ok) {
    throw new Error(`guide texts: ${res.status}`);
  }
  return res.json();
}

/**
 * The guides are written in English in api/_guides.ts, where every figure has
 * its source. A text that was changed there and not translated yet is shown in
 * English, never with the old figure.
 */
export function useGuideText(urlLanguage = "en", slug?: string) {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const settled = useRouterState({ select: (s) => s.status === "idle" });
  const chosen = i18n.resolvedLanguage ?? "en";

  // The address decides the language when the page opens (see guide-route.ts).
  // Somebody who picks another one afterwards goes to its address.
  useEffect(() => {
    if (settled && chosen !== urlLanguage) {
      void navigate({ to: guidePath(chosen, slug), replace: true });
    }
  }, [settled, chosen, urlLanguage, slug, navigate]);

  const { data, isLoading } = useQuery({
    queryKey: ["guide-texts", urlLanguage],
    queryFn: () => load(urlLanguage),
    enabled: urlLanguage !== "en",
    staleTime: Number.POSITIVE_INFINITY,
  });
  return {
    language: urlLanguage,
    loading: isLoading,
    text: (english: string, values?: Record<string, string>): string =>
      guideText(data, urlLanguage, english, values),
  };
}
