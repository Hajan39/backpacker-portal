import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { NotificationsList } from "@/components/common/notifications-list";
import { useAuth } from "@/contexts/auth/auth-context";
import { useNotifications } from "@/hooks/use-notifications";
import { showError } from "@/utils/toast";

type NotificationsBellProps = {
  className?: string;
};

const SHOWN = 8;
const MAX_COUNT = 99;

export function NotificationsBell({ className = "" }: NotificationsBellProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { items, unread, markRead, open: openItem } = useNotifications();
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const markAllAsRead = async () => {
    try {
      await markRead();
    } catch {
      showError(
        t("common.error", "Error"),
        t(
          "common.notifications.markAsReadError",
          "Failed to mark notifications as read."
        )
      );
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <div className={`relative ${className}`} ref={bellRef}>
      <button
        aria-expanded={open}
        aria-label={
          unread.length > 0
            ? `${t("ui.notifications.ariaLabel", "Notifications")} (${unread.length})`
            : t("ui.notifications.ariaLabel", "Notifications")
        }
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <Bell aria-hidden className="h-6 w-6" />
        {unread.length > 0 && (
          <span className="absolute top-0.5 right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 font-bold text-white text-xs">
            {unread.length > MAX_COUNT ? `${MAX_COUNT}+` : unread.length}
          </span>
        )}
      </button>

      {open && (
        <section
          aria-label={t("ui.notifications.list", "Notifications list")}
          className="fixed inset-x-2 top-16 z-50 rounded-md bg-card py-2 shadow-lg ring-1 ring-black/5 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between px-4 pb-1">
            <Link
              className="font-medium text-foreground text-sm hover:underline"
              onClick={() => setOpen(false)}
              to="/me/notifications"
            >
              {t("common.notifications.title", "Notifications")}
            </Link>
            <button
              className="rounded px-3 py-2 text-muted-foreground text-xs hover:bg-muted disabled:opacity-50"
              disabled={unread.length === 0}
              onClick={markAllAsRead}
              type="button"
            >
              {t("ui.notifications.markAllAsRead", "Mark all as read")}
            </button>
          </div>
          <div className="max-h-96 overflow-auto">
            <NotificationsList
              items={items.slice(0, SHOWN)}
              onOpen={(item) => {
                setOpen(false);
                openItem(item);
              }}
            />
          </div>
        </section>
      )}
    </div>
  );
}

export default NotificationsBell;
