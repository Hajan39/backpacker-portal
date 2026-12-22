import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";

type HomeHeroProps = {
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
};

// Server-rendered landing pages outside the SPA router, hence plain anchors.
const POPULAR_LINKS = [
  {
    href: "/jobs/in/australia",
    key: "homepage.countries.australia",
    label: "Australia",
  },
  {
    href: "/jobs/in/new-zealand",
    key: "homepage.countries.newZealand",
    label: "New Zealand",
  },
  {
    href: "/jobs/in/canada",
    key: "homepage.countries.canada",
    label: "Canada",
  },
  {
    href: "/jobs/in/united-kingdom",
    key: "homepage.countries.unitedKingdom",
    label: "United Kingdom",
  },
  {
    href: "/jobs/category/hospitality",
    key: "homepage.categories.hospitality",
    label: "Hospitality",
  },
  {
    href: "/jobs/category/agriculture",
    key: "homepage.categories.agriculture",
    label: "Farm work",
  },
  {
    href: "/jobs/category/remote",
    key: "homepage.categories.remote",
    label: "Remote",
  },
];

export function HomeHero({ onSearch }: HomeHeroProps) {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-5xl px-4 pt-12 pb-8 text-center sm:px-6 sm:pt-20">
      <h1 className="text-balance font-bold text-4xl text-slate-900 tracking-tight sm:text-5xl lg:text-6xl">
        {t("homepage.hero.headline", "Find work")}{" "}
        <span className="font-accent text-primary-700">
          {t("homepage.hero.headlineAccent", "while you travel")}
        </span>
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-balance text-base text-slate-600 sm:text-lg">
        {t(
          "homepage.hero.tagline",
          "Seasonal, working-holiday and remote jobs from around the world, in one place."
        )}
      </p>

      <form
        className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200/70 bg-white p-2 shadow-lg sm:flex-row sm:items-center"
        onSubmit={onSearch}
      >
        <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 focus-within:ring-2 focus-within:ring-primary-500">
          <Search
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-slate-400"
          />
          <input
            aria-label={t("homepage.hero.searchLabel", "Search jobs")}
            className="h-12 min-w-0 flex-1 bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
            name="q"
            placeholder={t(
              "homepage.hero.searchPlaceholder",
              "Job title, city or country"
            )}
            type="search"
          />
        </label>
        <button
          className="min-h-12 rounded-xl bg-primary-900 px-6 font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
          type="submit"
        >
          {t("homepage.hero.searchButton", "Search jobs")}
        </button>
      </form>

      <nav
        aria-label={t("homepage.hero.popular", "Popular:")}
        className="mt-5 flex flex-wrap items-center justify-center gap-2"
      >
        <span className="font-medium text-slate-500 text-sm">
          {t("homepage.hero.popular", "Popular:")}
        </span>
        {POPULAR_LINKS.map((link) => (
          <a
            className="inline-flex min-h-11 items-center rounded-full border border-slate-200 bg-white/80 px-4 font-medium text-slate-700 text-sm transition-colors hover:border-primary-300 hover:text-primary-800"
            href={link.href}
            key={link.href}
          >
            {t(link.key, link.label)}
          </a>
        ))}
      </nav>
    </section>
  );
}
