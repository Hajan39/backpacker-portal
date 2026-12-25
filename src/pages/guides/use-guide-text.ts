import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

/** From the English text to the same text in another language. */
type Texts = Record<string, string>;

const files = import.meta.glob<Texts>("./translations/*.json", {
  import: "default",
});

/**
 * The guides are written in English in api/_guides.ts, where every figure has
 * its source. A text that was changed there and not translated yet is shown in
 * English, never with the old figure.
 */
export function useGuideText() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const load = files[`./translations/${language}.json`];
  const { data, isLoading } = useQuery({
    queryKey: ["guide-texts", language],
    queryFn: () => load(),
    enabled: Boolean(load),
    staleTime: Number.POSITIVE_INFINITY,
  });
  return {
    language,
    loading: isLoading,
    text: (english: string, values: Record<string, string> = {}): string =>
      (data?.[english] ?? english).replace(
        /\{\{(\w+)\}\}/g,
        (whole, name: string) => values[name] ?? whole
      ),
  };
}
