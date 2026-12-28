import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/common/page-header";
import { FaqPageSEO } from "@/components/seo/seo-wrapper";
import { Button } from "@/components/ui/button";
import { faqIn, getPublishedFaq } from "@/services/faq/faq-service";

/** What people ask most, in the order they are likely to ask it. */
const QUESTIONS = [
  "account",
  "price",
  "apply",
  "contribute",
  "deal",
  "agent",
  "phone",
  "languages",
  "password",
  "remove",
] as const;

const FaqPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  // The fixed questions stand on their own, so a failure is not shown.
  const { data: added = [] } = useQuery({
    queryKey: ["faq"],
    queryFn: getPublishedFaq,
    retry: false,
  });
  return (
    <FaqPageSEO>
      <PageHeader title={t("faq.heading")} />
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
        <dl className="max-w-3xl divide-y divide-border">
          {QUESTIONS.map((id) => (
            <div className="py-4" key={id}>
              <dt className="font-semibold text-foreground">
                {t(`faq.items.${id}.question`)}
              </dt>
              <dd className="mt-1 text-muted-foreground">
                {t(`faq.items.${id}.answer`)}
                {id === "agent" && (
                  <Link
                    className="ml-1 text-primary underline underline-offset-2"
                    to="/ai"
                  >
                    {t("homepage.ai.title")}
                  </Link>
                )}
              </dd>
            </div>
          ))}
          {added.map(({ id, texts }) => {
            const text = faqIn(texts, i18n.language);
            return (
              text && (
                <div className="py-4" key={id} lang={text.language}>
                  <dt className="wrap-anywhere font-semibold text-foreground">
                    {text.question}
                  </dt>
                  <dd className="wrap-anywhere mt-1 whitespace-pre-line text-muted-foreground">
                    {text.answer}
                  </dd>
                </div>
              )
            );
          })}
        </dl>
        <Button asChild className="mt-4">
          <Link to="/info/contact">{t("footer.about.contact")}</Link>
        </Button>
      </div>
    </FaqPageSEO>
  );
};

export default FaqPage;
