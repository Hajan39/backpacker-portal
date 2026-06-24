import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { CreateTravelLogForm } from "@/components/forms/travel-logs/create-travel-log-form";
import { SEOHead } from "@/components/seo/seo-head";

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
        title="Create Travel Log"
      />
      <div className="rounded-lg bg-white p-6 shadow">
        <CreateTravelLogForm
          onCancel={() => navigate({ to: "/travel-logs" })}
          onSuccess={() => navigate({ to: "/user/travel-logs" })}
        />
      </div>
    </PageLayout>
  );
};

export default CreateTravelLogPage;
