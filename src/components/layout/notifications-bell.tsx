import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NotificationsList } from "@/components/common/notifications-list";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/contexts/auth/auth-context";
import { useNotifications } from "@/hooks/use-notifications";
import { showError } from "@/utils/toast";
import { CountBadge } from "./count-badge";

const SHOWN = 8;

export function NotificationsBell() {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { items, unread, markRead, open: openItem } = useNotifications();
  const [open, setOpen] = useState(false);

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
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          className="relative rounded-full text-muted-foreground"
          size="icon"
          variant="ghost"
        >
          <Bell aria-hidden="true" className="size-5" />
          <span className="sr-only">
            {t("ui.notifications.ariaLabel", "Notifications")}{" "}
          </span>
          <CountBadge count={unread.length} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={t("ui.notifications.list", "Notifications list")}
        className="w-96 max-w-[calc(100vw-1rem)] p-0 py-2"
        collisionPadding={8}
      >
        <div className="flex items-center justify-between px-4 pb-1">
          <Link
            className="font-medium text-foreground text-sm hover:underline"
            onClick={() => setOpen(false)}
            to="/me/notifications"
          >
            {t("common.notifications.title", "Notifications")}
          </Link>
          <Button
            className="text-muted-foreground"
            disabled={unread.length === 0}
            onClick={markAllAsRead}
            size="sm"
            variant="ghost"
          >
            {t("ui.notifications.markAllAsRead", "Mark all as read")}
          </Button>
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
      </PopoverContent>
    </Popover>
  );
}

export default NotificationsBell;
