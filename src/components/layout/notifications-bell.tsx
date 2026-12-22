import { Link, useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { useOfferNotifications } from "@/hooks/use-offer-notifications";
import {
  getMyListingTransferNotifications,
  markTransferNotificationAsRead,
} from "@/services/listings/listings-service";
import { supabase } from "@/settings/supabase";
import type { ListingTransferNotification } from "@/types/listings";
import { showError } from "@/utils/toast";

type NotificationsBellProps = {
  className?: string;
};

export function NotificationsBell({ className = "" }: NotificationsBellProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<ListingTransferNotification[]>([]);
  const bellRef = useRef<HTMLDivElement>(null);
  const { totalUnread: offerUnreadCount } = useOfferNotifications();

  const transferUnreadCount = items.filter((n) => !n.read).length;
  const unreadCount = transferUnreadCount + offerUnreadCount;

  const load = useCallback(async () => {
    if (!currentUser) {
      return;
    }
    try {
      setLoading(true);
      const list = await getMyListingTransferNotifications(currentUser.id);
      // Keep most recent first
      setItems(list);
    } catch {
      showError(
        t("common.error", "Error"),
        t("common.notifications.loadError", "Failed to load notifications.")
      );
    } finally {
      setLoading(false);
    }
  }, [currentUser, t]);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    load();

    // Realtime: refresh when a transfer notification is inserted/updated
    const channel = supabase
      .channel(`transfer_notifications:${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "listing_transfer_notifications",
          filter: `user_id=eq.${currentUser.id}`,
        },
        () => {
          void load();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentUser, load]);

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

  // A notification only carries the transfer, so look up its listing
  const openNotification = async (n: ListingTransferNotification) => {
    setOpen(false);
    const { data } = await supabase
      .from("listing_transfers")
      .select("listing_id")
      .eq("id", n.transfer_id)
      .maybeSingle();

    if (data?.listing_id) {
      navigate({
        to: "/marketplace/listings/$listingId",
        params: { listingId: data.listing_id },
      });
    } else {
      navigate({ to: "/me/listings" });
    }

    if (!n.read) {
      try {
        await markTransferNotificationAsRead(n.id);
        await load();
      } catch {
        // Stays unread; "Mark all as read" reports failures
      }
    }
  };

  const markAllAsRead = async () => {
    if (!currentUser) {
      return;
    }
    try {
      setLoading(true);
      const unread = items.filter((n) => !n.read);
      await Promise.all(
        unread.map((n) => markTransferNotificationAsRead(n.id))
      );
      await load();
    } catch {
      showError(
        t("common.error", "Error"),
        t(
          "common.notifications.markAsReadError",
          "Failed to mark notifications as read."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <div className={`relative ${className}`} ref={bellRef}>
      <button
        aria-expanded={open}
        aria-label={t("ui.notifications.ariaLabel", "Notifications")}
        className="relative inline-flex items-center rounded p-1.5 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        <svg
          className="h-6 w-6 text-gray-600 hover:text-gray-800"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <title>{t("ui.notifications.title", "Notifications")}</title>
          <path
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V4a2 2 0 10-4 0v1.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          />
        </svg>
        {unreadCount > 0 && (
          <span className="-right-1 -top-1 absolute inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 font-bold text-white text-xs">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          aria-label={t("ui.notifications.list", "Notifications list")}
          className="fixed inset-x-2 top-16 z-50 rounded-md bg-white py-2 shadow-lg ring-1 ring-black ring-opacity-5 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80"
        >
          <div className="px-4 pt-1 pb-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-gray-900 text-sm">
                {t("common.notifications.title", "Notifications")}
              </span>
              <button
                className="rounded px-3 py-2 text-gray-600 text-xs hover:bg-gray-100"
                disabled={loading || unreadCount === 0}
                onClick={markAllAsRead}
                type="button"
              >
                {t("ui.notifications.markAllAsRead", "Mark all as read")}
              </button>
            </div>
          </div>
          <div className="max-h-96 overflow-auto">
            {/* Offer Notifications Section */}
            {offerUnreadCount > 0 && (
              <div className="border-gray-200 border-b px-4 py-3">
                <Link
                  className="group flex w-full items-center justify-between text-left transition-colors hover:bg-gray-50"
                  onClick={() => setOpen(false)}
                  search={{ tab: "offers" } as never}
                  to="/me/listings"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-block h-2 w-2 rounded-full bg-orange-500" />
                    <div>
                      <span className="font-medium text-gray-900 text-sm">
                        {t("notifications.offers.title", "New offer activity")}
                      </span>
                      <p className="text-gray-600 text-xs">
                        {t(
                          "notifications.offers.message",
                          "You have {{count}} unread offer(s)",
                          { count: offerUnreadCount }
                        )}
                      </p>
                    </div>
                  </div>
                  <svg
                    className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <title>Arrow</title>
                    <path
                      d="M9 5l7 7-7 7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                    />
                  </svg>
                </Link>
              </div>
            )}

            {/* Transfer Notifications */}
            {items.length === 0 && offerUnreadCount === 0 && (
              <div className="px-4 py-6 text-center text-gray-500 text-sm">
                {t("common.notifications.noNotifications", "No notifications")}
              </div>
            )}
            {items.map((n) => (
              <button
                className="flex w-full items-start gap-3 px-4 py-2 text-left hover:bg-gray-50"
                key={n.id}
                onClick={() => openNotification(n)}
                type="button"
              >
                <span
                  aria-hidden
                  className={`mt-1 inline-block h-2 w-2 rounded-full ${n.read ? "bg-gray-300" : "bg-blue-600"}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900 text-sm">
                      {n.title}
                    </span>
                    <span className="text-gray-500 text-xs">
                      {/* Firestore Timestamp compatible */}
                      {n.created_at
                        ? dayjs(n.created_at).format("DD.MM.YYYY HH:mm")
                        : ""}
                    </span>
                  </div>
                  <p className="truncate text-gray-600 text-sm">{n.message}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default NotificationsBell;
