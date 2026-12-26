import { useTranslation } from "react-i18next";
import { FAQPageSEO } from "../../components/seo/seo-wrapper";

const FAQPage: React.FC = () => {
  const { t } = useTranslation();

  const items = [
    [t("faq.general.whatIs"), t("faq.general.whatIsAnswer")],
    [t("faq.general.howToUse"), t("faq.general.howToUseAnswer")],
    [t("faq.general.safety"), t("faq.general.securityAnswer")],
    [t("faq.future.languages"), t("faq.future.languagesAnswer")],
    [t("faq.future.mobileApp"), t("faq.future.mobileAppAnswer")],
  ];

  return (
    <FAQPageSEO>
      <div className="bg-muted py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h1 className="mb-4 font-semibold text-4xl text-foreground md:text-5xl">
              {t("faq.page.heading", "FAQ")}
            </h1>
            <p className="mx-auto max-w-3xl text-muted-foreground text-xl">
              {t("faq.page.subtitle")}
            </p>
          </div>

          <div className="mb-8 grid gap-6 md:grid-cols-2">
            {items.map(([question, answer]) => (
              <div
                className="rounded-lg border border-border bg-card p-6 shadow-sm"
                key={question}
              >
                <h2 className="mb-3 font-semibold text-foreground text-lg">
                  {question}
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  {answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </FAQPageSEO>
  );
};

export default FAQPage;
