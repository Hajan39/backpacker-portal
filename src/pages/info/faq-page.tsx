import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/common/page-header";
import { FAQPageSEO } from "@/components/seo/seo-wrapper";
import { Card } from "@/components/ui/card";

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
      <div>
        <PageHeader
          description={t("faq.page.subtitle")}
          title={t("faq.page.heading")}
        />
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid gap-3 sm:gap-6 md:grid-cols-2">
            {items.map(([question, answer]) => (
              <Card className="gap-2 px-4 sm:px-6" key={question}>
                <h2 className="font-semibold text-foreground text-lg">
                  {question}
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  {answer}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </FAQPageSEO>
  );
};

export default FAQPage;
