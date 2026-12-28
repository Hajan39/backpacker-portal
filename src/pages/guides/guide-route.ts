import { notFound, redirect } from "@tanstack/react-router";
import i18n from "i18next";

/** Until the language of the visitor is known. */
const ready = () =>
  i18n.isInitialized
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        i18n.on("initialized", () => resolve());
      });

type Match = {
  params: { lang?: string; slug?: string };
  location: { hash: string };
  preload: boolean;
};

/** /guides goes to the language of the visitor, /cs/guides sets it to Czech. */
export async function openGuide({
  params: { lang, slug },
  location: { hash },
  preload,
}: Match) {
  // Loaded here, so that the guides are not part of every page.
  const { findGuide, guidePath, isGuideLanguage } = await import(
    "../../../api/_guides"
  );
  if ((lang && !isGuideLanguage(lang)) || (slug && !findGuide(slug))) {
    throw notFound();
  }
  await ready();
  const chosen = i18n.resolvedLanguage ?? "en";
  if (!lang && isGuideLanguage(chosen)) {
    throw redirect({ to: guidePath(chosen, slug), hash, replace: true });
  }
  if (lang && lang !== chosen && !preload) {
    await i18n.changeLanguage(lang);
  }
}
