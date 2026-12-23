import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { useNotifications } from "@/hooks/use-notifications";
import { saveContactLanguage } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";

// What another member's action can change on the page that is open now.
const AFFECTED = [
  ["notifications"],
  ["listing"],
  ["offers"],
  ["my-offer"],
  ["myOffers"],
  ["transfer"],
];

/** Live notifications for the signed-in member. Renders nothing. */
export function NotificationsSync() {
  const { currentUser, isSessionReady } = useAuth();
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { unread, markRead } = useNotifications();
  const userId = isSessionReady ? currentUser?.id : undefined;
  const language = i18n.resolvedLanguage;

  useEffect(() => {
    if (!userId) {
      return;
    }
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "member_notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          for (const queryKey of AFFECTED) {
            void queryClient.invalidateQueries({ queryKey });
          }
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  useEffect(() => {
    if (userId && language) {
      void saveContactLanguage(userId, language);
    }
  }, [userId, language]);

  // Whoever is looking at the thing itself has seen the news about it.
  const here = useRouterState({ select: (state) => state.location.href });
  const seen = unread
    .filter((item) => item.link === here)
    .map((item) => item.id)
    .join();
  useEffect(() => {
    if (!seen) {
      return;
    }
    const mark = () => {
      if (document.visibilityState === "visible") {
        void markRead(seen.split(",")).catch(console.warn);
      }
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [seen, markRead]);

  return null;
}
