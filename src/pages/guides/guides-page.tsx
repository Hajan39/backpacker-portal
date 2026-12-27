import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { AreaLinks } from "@/components/layout/area-links";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
    <PageLayout
      description={text(LABELS.intro)}
      maxWidth="lg"
      title={text(LABELS.index)}
    >
      <SEOHead
        alternates={ALTERNATES}
        description={text(LABELS.intro)}
        title={text(LABELS.index)}
      />
      <AreaLinks area="guides" />
      <ul className="grid gap-4 sm:grid-cols-2">
        {GUIDES.map(({ slug, title, description }) => (
          <li key={slug}>
            <Link
              className="block h-full rounded-xl border border-border bg-card p-5 hover:border-primary"
              to={guidePath(language, slug)}
            >
              <h2 className="mb-1 font-semibold text-lg text-primary">
                {text(title)}
              </h2>
              <p className="text-muted-foreground text-sm">
                {text(description)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      <Card className="mt-8 gap-3 p-5">
        <h2 className="font-semibold text-foreground text-lg">
          {t("share.title")}
        </h2>
        <p>{t("share.text")}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/travel-logs/create">{t("share.story")}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/questions/ask">{t("ask")}</Link>
          </Button>
        </div>
      </Card>
      <OwnBook language={language} />
      <p className="mt-8 text-muted-foreground text-sm">
        {text(LABELS.disclaimer)}
      </p>
    </PageLayout>
  );
};

export default GuidesPage;
