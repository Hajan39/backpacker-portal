import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { AreaLinks } from "@/components/layout/area-links";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import {
  GUIDES,
  guideAlternates,
  guidePath,
  LABELS,
} from "../../../api/_guides";
import { OwnBook } from "./own-book";
import { useGuideText } from "./use-guide-text";

const ALTERNATES = guideAlternates();

const GuidesPage: React.FC = () => {
  const { lang } = useParams({ strict: false });
  const { text, language, loading } = useGuideText(lang);
  const { t } = useTranslation("questions");
  if (loading) {
    return (
      <PageLayout maxWidth="lg">
        <LoadingSpinner />
      </PageLayout>
    );
  }
  return (
    <PageLayout maxWidth="lg" title={text(LABELS.index)}>
      <SEOHead
        alternates={ALTERNATES}
        description={text(LABELS.intro)}
        title={text(LABELS.index)}
      />
      <AreaLinks area="guides" />
      <ul className="grid gap-2 sm:grid-cols-2 sm:gap-4">
        {GUIDES.map(({ slug, title, description }) => (
          <li key={slug}>
            <Link
              className="block h-full rounded-xl border border-border bg-card p-4 hover:border-primary sm:p-5"
              to={guidePath(language, slug)}
            >
              <h2 className="mb-1 text-balance font-semibold text-base text-primary leading-snug sm:text-lg">
                {text(title)}
              </h2>
              <p className="text-muted-foreground text-sm max-sm:line-clamp-2">
                {text(description)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/travel-logs/create">{t("share.story")}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/questions/ask">{t("ask")}</Link>
        </Button>
      </div>
      <OwnBook language={language} />
      <p className="mt-8 text-muted-foreground text-sm">
        {text(LABELS.disclaimer)}
      </p>
    </PageLayout>
  );
};

export default GuidesPage;
