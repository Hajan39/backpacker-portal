import { Link } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { ArrowLeft, Home } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useMainAreas } from "@/components/layout/main-areas";
import { SEOWrapper } from "@/components/seo/seo-wrapper";

type NotFoundProps = {
  /** What is not there, when it is known. */
  title?: string;
  /** Instead of the ways to the home page and back. */
  actions?: ReactNode;
};

export function NotFound({ title, actions }: NotFoundProps) {
  const { t } = useTranslation();
  const areas = useMainAreas();

  return (
    <SEOWrapper
      description={t("error.404Message")}
      noIndex={true}
      title={title ?? t("error.pageNotFound")}
    >
      <div className="bg-page-wash px-4 py-10 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p
              aria-hidden="true"
              className="font-bold text-7xl text-primary sm:text-8xl"
            >
              404
            </p>
            <h1 className="mt-4 text-balance font-semibold text-2xl text-foreground sm:text-3xl">
              {title ?? t("error.404Title")}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {t("error.404Message")}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              {actions ?? (
                <>
                  <Button asChild size="lg">
                    <Link to="/">
                      <Home aria-hidden="true" className="mr-2 size-4" />
                      {t("error.goHome")}
                    </Link>
                  </Button>
                  <Button
                    onClick={() => window.history.back()}
                    size="lg"
                    variant="outline"
                  >
                    <ArrowLeft aria-hidden="true" className="mr-2 size-4" />
                    {t("error.goBack")}
                  </Button>
                </>
              )}
            </div>
          </div>

          <h2 className="mt-12 mb-4 font-semibold text-foreground text-xl">
            {t("error.popularPages")}
          </h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {areas.map(({ id, to, Icon, label }) => (
              <li key={id}>
                <Link
                  className="group flex h-full gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-primary"
                  to={to}
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-foreground text-lg group-hover:text-primary group-hover:underline">
                      {label}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-center text-muted-foreground text-sm">
            {t("error.needHelp")}{" "}
            <Link
              className="inline-flex min-h-11 items-center px-1 font-medium text-primary underline underline-offset-2"
              to="/info/contact"
            >
              {t("error.contactSupport")}
            </Link>
          </p>
        </div>
      </div>
    </SEOWrapper>
  );
}

const NotFoundPage: React.FC = () => <NotFound />;

export default NotFoundPage;
