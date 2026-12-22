import { BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  countryFlag,
  countryName,
  GUIDE_SLUGS,
  guideHref,
} from "@/utils/job-format";

const COUNTRIES = ["NZ", "CA", "AU", "GB"];

/** Links to the server-rendered guides, outside the app router. */
export function GuidesTeaser() {
  const { t, i18n } = useTranslation();

  return (
    <section
      aria-labelledby="home-guides"
      className="mx-auto max-w-5xl px-4 py-4 sm:px-6"
    >
      <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
        <h2
          className="flex items-center gap-2 font-bold text-slate-900 text-xl"
          id="home-guides"
        >
          <BookOpen aria-hidden="true" className="size-5 text-primary-800" />
          {t("homepage.guides.title", "Working holiday guides")}
        </h2>
        <p className="mt-1 text-slate-600 text-sm">
          {t(
            "homepage.guides.text",
            "Read about visas and seasonal work before you go."
          )}
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {COUNTRIES.map((code) => (
            <li key={code}>
              <a
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-300 px-4 font-medium text-slate-800 text-sm hover:border-primary-400"
                href={guideHref(GUIDE_SLUGS[code])}
              >
                <span aria-hidden="true">{countryFlag(code)}</span>
                {countryName(code, i18n.language)}
              </a>
            </li>
          ))}
          <li>
            <a
              className="inline-flex min-h-11 items-center px-2 font-semibold text-primary-800 text-sm underline underline-offset-2"
              href="/guides"
            >
              {t("homepage.guides.all", "All guides")}
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
