import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { CreateTravelLogForm } from "@/components/forms/travel-logs/create-travel-log-form";
import { SEOHead } from "@/components/seo/seo-head";
import { Card } from "@/components/ui/card";

const CreateTravelLogPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <PageLayout
      description={t(
        "travelLogs.shareDescription",
        "Tell the world about your adventures and experiences"
      )}
      maxWidth="lg"
      title={t("travelLogs.shareYourStory", "Share Your Travel Story")}
    >
      <SEOHead
        description="Write a new travel story."
        noIndex={true}
        title={t("travelLogs.shareYourStory", "Share Your Travel Story")}
      />
      <Card className="gap-0 p-4 sm:p-6">
        <CreateTravelLogForm
          onCancel={() => navigate({ to: "/travel-logs" })}
          onSuccess={() => navigate({ to: "/user/travel-logs" })}
        />
      </Card>
    </PageLayout>
  );
};

export default CreateTravelLogPage;
