import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import { useCallback } from "react";
import { useAuth } from "@/contexts/auth/auth-context";
import {
  listNotifications,
  type MemberNotification,
  markNotificationsRead,
} from "@/services/notifications/notifications-service";
import { formatPrice } from "@/utils/currency";

const REFRESH_MS = 60_000;
const EMPTY: MemberNotification[] = [];

/** "Your offer for Van was accepted", in the member's language. */
export function notificationText(
  t: TFunction,
  { kind, params }: MemberNotification,
  locale?: string
): string {
  const { title, price, currency, total, reason, days } = (params ?? {}) as {
    title?: string;
    price?: number;
    currency?: string;
    total?: number;
    reason?: string;
    days?: number;
  };
  return t(`activity.${kind}` as "activity.offer_new", {
    title: title ?? "",
    total: total ?? "",
    reason: reason ?? "",
    days: days ?? "",
    price: price === undefined ? "" : formatPrice(price, currency, locale),
    interpolation: { escapeValue: false },
  });
}

export function useNotifications() {
  const { currentUser, isSessionReady } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userId = currentUser?.id;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: () => listNotifications(userId as string),
    enabled: isSessionReady && Boolean(userId),
    refetchInterval: REFRESH_MS,
  });
  const items = data ?? EMPTY;

  const markRead = useCallback(
    async (ids?: string[]) => {
      if (!userId) {
        return;
      }
      await markNotificationsRead(userId, ids);
      await queryClient.invalidateQueries({
        queryKey: ["notifications", userId],
      });
    },
    [userId, queryClient]
  );

  const open = (item: MemberNotification) => {
    if (!item.read_at) {
      // Stays unread when it fails; nothing else depends on it.
      void markRead([item.id]).catch(console.warn);
    }
    void navigate({ href: item.link });
  };

  return {
    items,
    unread: items.filter((item) => !item.read_at),
    isLoading,
    isError,
    markRead,
    open,
  };
}
