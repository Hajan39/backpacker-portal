import { useTranslation } from "react-i18next";
import { notificationText } from "@/hooks/use-notifications";
import type { MemberNotification } from "@/services/notifications/notifications-service";

type NotificationsListProps = {
  items: MemberNotification[];
  onOpen: (item: MemberNotification) => void;
};

export function NotificationsList({ items, onOpen }: NotificationsListProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;

  if (items.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-muted-foreground text-sm">
        {t("common.notifications.noNotifications", "No notifications")}
      </p>
    );
  }

  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <button
            className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted"
            onClick={() => onOpen(item)}
            type="button"
          >
            <span
              aria-hidden
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read_at ? "bg-muted-strong" : "bg-primary"}`}
            />
            <span className="min-w-0 flex-1">
              <span
                className={`wrap-anywhere block text-foreground text-sm ${item.read_at ? "" : "font-semibold"}`}
              >
                {notificationText(t, item, locale)}
              </span>
              <time
                className="text-muted-foreground text-xs"
                dateTime={item.created_at}
              >
                {new Date(item.created_at).toLocaleString(locale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </time>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
