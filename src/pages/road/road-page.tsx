import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { enabledFeatures } from "@/settings/features";

/** Everything that helps before and during a trip, in one place. */
const RoadPage: React.FC = () => {
  const { t } = useTranslation("road");
  return (
    <PageLayout description={t("subtitle")} title={t("title")}>
      <SEOHead description={t("subtitle")} title={t("title")} />
      <ul className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {enabledFeatures().map(({ id, path, icon: Icon }) => (
          <li key={id}>
            <Link
              className="flex h-full gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
              // The registry lists only pages that exist.
              to={path as "/"}
            >
              <Icon
                aria-hidden
                className="mt-1 size-6 shrink-0 text-primary-700"
              />
              <span className="min-w-0">
                <span className="block font-semibold text-lg text-slate-900">
                  {t(`${id}.title`)}
                </span>
                <span className="mt-1 block text-slate-600 text-sm">
                  {t(`${id}.text`)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PageLayout>
  );
};

export default RoadPage;
