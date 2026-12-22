import {
  Globe,
  GraduationCap,
  HardHat,
  HeartPulse,
  Laptop,
  ShoppingBag,
  Sprout,
  UtensilsCrossed,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";

const CATEGORIES = [
  { slug: "hospitality", label: "Hospitality", Icon: UtensilsCrossed },
  { slug: "agriculture", label: "Farm work", Icon: Sprout },
  { slug: "tourism", label: "Tourism", Icon: Globe },
  { slug: "retail", label: "Retail", Icon: ShoppingBag },
  { slug: "construction", label: "Construction", Icon: HardHat },
  { slug: "healthcare", label: "Healthcare", Icon: HeartPulse },
  { slug: "education", label: "Education", Icon: GraduationCap },
  { slug: "remote", label: "Remote", Icon: Laptop },
];

export function BrowseCategories() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="home-categories"
      className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12"
    >
      <SectionHeading
        accent={t("homepage.categories.titleAccent", "category")}
        id="home-categories"
        title={t("homepage.categories.title", "Browse by")}
      />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {CATEGORIES.map(({ slug, label, Icon }) => (
          <li key={slug}>
            <a
              className="hover:-translate-y-0.5 flex h-full flex-col items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 text-center shadow-sm transition duration-200 hover:border-primary-200 hover:shadow-lg sm:p-5"
              href={`/jobs/category/${slug}`}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-900">
                <Icon aria-hidden="true" className="h-6 w-6" />
              </span>
              <span className="font-semibold text-slate-900 text-sm sm:text-base">
                {t(`homepage.categories.${slug}`, label)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
