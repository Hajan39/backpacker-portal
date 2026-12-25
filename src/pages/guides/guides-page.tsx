import { Link } from "@tanstack/react-router";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { GUIDES } from "../../../api/_guides";
import { LABELS } from "./labels";
import { useGuideText } from "./use-guide-text";

const GuidesPage: React.FC = () => {
  const { text, loading } = useGuideText();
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
      <SEOHead description={text(LABELS.intro)} title={text(LABELS.index)} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {GUIDES.map(({ slug, title, description }) => (
          <li key={slug}>
            <Link
              className="block h-full rounded-xl border border-border bg-card p-5 hover:border-primary"
              params={{ slug }}
              to="/guides/$slug"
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
      <p className="mt-8 text-muted-foreground text-sm">
        {text(LABELS.disclaimer)}
      </p>
    </PageLayout>
  );
};

export default GuidesPage;
