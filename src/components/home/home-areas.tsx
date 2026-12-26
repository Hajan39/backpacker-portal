import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";
import { useMainAreas } from "@/components/layout/main-areas";
import { enabledFeatures } from "@/settings/features";

/** The four parts of the portal and what is inside each of them. */
export function HomeAreas() {
  const { t } = useTranslation();
  const features = enabledFeatures();

  return (
    <section
      aria-labelledby="home-areas"
      className="mx-auto max-w-7xl scroll-mt-20 px-4 py-6 sm:px-6 sm:py-10 lg:px-8"
      id="areas"
    >
      <SectionHeading
        accent={t("homepage.areas.titleAccent")}
        id="home-areas"
        title={t("homepage.areas.title")}
      />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {useMainAreas().map(({ id, to, Icon, label }) => (
          <li
            className="rounded-2xl border border-border bg-card p-4 pb-2 shadow-xs sm:p-5 sm:pb-3"
            key={id}
          >
            <Link className="group flex gap-3" data-testid="area" to={to}>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-base text-foreground group-hover:text-primary group-hover:underline">
                  {label}
                </span>
                <span className="block text-muted-foreground text-sm">
                  {t(`homepage.areas.${id}`)}
                </span>
              </span>
            </Link>
            <ul className="mt-1 flex flex-wrap gap-x-4 pl-14">
              {features
                .filter(({ area }) => area === id)
                .map((feature) => (
                  <li key={feature.id}>
                    <Link
                      className="inline-flex min-h-11 items-center font-medium text-primary text-sm hover:underline"
                      // The registry lists only pages that exist.
                      to={feature.path as "/"}
                    >
                      {t(`areaLinks.${feature.id}`)}
                    </Link>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
