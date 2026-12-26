import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { NotificationsList } from "@/components/common/notifications-list";
import { PageLayout } from "@/components/common/page-layout";
import { PhoneAppButton } from "@/components/common/phone-app";
import { PushToggle } from "@/components/common/push-toggle";
import { SEOHead } from "@/components/seo/seo-head";
import { Card } from "@/components/ui/card";
import { useNotifications } from "@/hooks/use-notifications";

const NotificationsPage: React.FC = () => {
  const { t } = useTranslation();
  const { items, isLoading, isError, open } = useNotifications();

  return (
    <PageLayout title={t("common.notifications.title", "Notifications")}>
      <SEOHead
        description="Your notifications."
        noIndex={true}
        title={t("common.notifications.title", "Notifications")}
      />
      <div className="space-y-4">
        <PushToggle className="rounded-lg bg-card p-4 shadow" />
        <PhoneAppButton />
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
          </div>
        )}
        {isError && (
          <div
            className="rounded-md border border-danger-line bg-danger-soft p-3 text-danger"
            role="alert"
          >
            {t(
              "common.notifications.loadError",
              "Failed to load notifications."
            )}
          </div>
        )}
        {!(isLoading || isError) && (
          <Card className="gap-0 overflow-hidden py-0">
            <NotificationsList items={items} onOpen={open} />
          </Card>
        )}
      </div>
    </PageLayout>
  );
};

export default NotificationsPage;
