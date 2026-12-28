import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { TravelLogForm } from "@/components/forms/travel-logs/travel-log-form";
import { SEOHead } from "@/components/seo/seo-head";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth/auth-context";

const CreateTravelLogPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <PageLayout
      description={t("travelLogs.invite.text")}
      maxWidth="lg"
      title={t("travelLogs.write")}
    >
      <SEOHead
        description={t("travelLogs.invite.text")}
        noIndex={true}
        title={t("travelLogs.write")}
      />
      {currentUser && (
        <Card className="gap-0 p-4 sm:p-6">
          <TravelLogForm
            onCancel={() => navigate({ to: "/travel-logs" })}
            onSuccess={() => navigate({ to: "/user/travel-logs" })}
            userId={currentUser.id}
          />
        </Card>
      )}
    </PageLayout>
  );
};

export default CreateTravelLogPage;
