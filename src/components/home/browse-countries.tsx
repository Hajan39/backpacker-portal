import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";

const COUNTRIES = [
  { slug: "australia", key: "australia", label: "Australia", flag: "🇦🇺" },
  { slug: "new-zealand", key: "newZealand", label: "New Zealand", flag: "🇳🇿" },
  { slug: "canada", key: "canada", label: "Canada", flag: "🇨🇦" },
  {
    slug: "united-kingdom",
    key: "unitedKingdom",
    label: "United Kingdom",
    flag: "🇬🇧",
  },
  { slug: "thailand", key: "thailand", label: "Thailand", flag: "🇹🇭" },
  { slug: "spain", key: "spain", label: "Spain", flag: "🇪🇸" },
  { slug: "portugal", key: "portugal", label: "Portugal", flag: "🇵🇹" },
  { slug: "japan", key: "japan", label: "Japan", flag: "🇯🇵" },
  { slug: "germany", key: "germany", label: "Germany", flag: "🇩🇪" },
  { slug: "france", key: "france", label: "France", flag: "🇫🇷" },
  { slug: "ireland", key: "ireland", label: "Ireland", flag: "🇮🇪" },
  { slug: "netherlands", key: "netherlands", label: "Netherlands", flag: "🇳🇱" },
];

export function BrowseCountries() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="home-countries"
      className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12"
    >
      <SectionHeading
        accent={t("homepage.countries.titleAccent", "country")}
        id="home-countries"
        title={t("homepage.countries.title", "Browse by")}
      />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {COUNTRIES.map(({ slug, key, label, flag }) => (
          <li key={slug}>
            <a
              className="hover:-translate-y-0.5 flex h-full min-h-14 items-center gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-sm transition duration-200 hover:border-primary-200 hover:shadow-lg"
              href={`/jobs/in/${slug}`}
            >
              <span aria-hidden="true" className="text-2xl">
                {flag}
              </span>
              <span className="min-w-0 font-semibold text-slate-900 text-sm">
                {t(`homepage.countries.${key}`, label)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
