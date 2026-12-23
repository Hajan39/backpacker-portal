import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { NotificationsList } from "@/components/common/notifications-list";
import { PageLayout } from "@/components/common/page-layout";
import { PushToggle } from "@/components/common/push-toggle";
import { SEOHead } from "@/components/seo/seo-head";
import { useNotifications } from "@/hooks/use-notifications";

const NotificationsPage: React.FC = () => {
  const { t } = useTranslation();
  const { items, isLoading, isError, open } = useNotifications();

  return (
    <PageLayout title={t("common.notifications.title", "Notifications")}>
      <SEOHead
        description="Your notifications."
        noIndex={true}
        title="Notifications"
      />
      <div className="space-y-4">
        <PushToggle className="rounded-lg bg-white p-4 shadow" />
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
          </div>
        )}
        {isError && (
          <div
            className="rounded-md border border-error-200 bg-error-50 p-3 text-error-800"
            role="alert"
          >
            {t(
              "common.notifications.loadError",
              "Failed to load notifications."
            )}
          </div>
        )}
        {!(isLoading || isError) && (
          <div className="overflow-hidden rounded-lg bg-white shadow">
            <NotificationsList items={items} onOpen={open} />
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default NotificationsPage;
