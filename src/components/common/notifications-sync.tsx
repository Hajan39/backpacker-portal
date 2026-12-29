import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { useUser } from "@/contexts/user/user-context";
import { useNotifications } from "@/hooks/use-notifications";
import { authService } from "@/services/auth/auth-service";
import { saveContactLanguage } from "@/services/notifications/notifications-service";
import { renewPush } from "@/services/notifications/push-service";
import { supabase } from "@/settings/supabase";

// What another member's action can change on the page that is open now.
const AFFECTED = [
  ["notifications"],
  ["listing"],
  ["offers"],
  ["my-offer"],
  ["myOffers"],
  ["transfer"],
  ["deals-to-rate"],
  ["rides"],
  ["rentals"],
  ["employer-moderation"],
];

/** Live notifications for the signed-in member. Renders nothing. */
export function NotificationsSync() {
  const { currentUser, isSessionReady } = useAuth();
  const { i18n } = useTranslation();
  const { profile } = useUser();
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
    if (userId) {
      renewPush().catch(console.warn);
    }
  }, [userId]);

  // On the first sign-in the profile row appears a moment later.
  const memberId = profile?.id === userId ? userId : undefined;
  useEffect(() => {
    if (memberId && language) {
      void saveContactLanguage(memberId, language);
    }
  }, [memberId, language]);

  // Once for each member and language: the answer brings a new `currentUser`,
  // and a refusal must not be repeated in a circle.
  const savedFor = useRef("");
  useEffect(() => {
    const key = `${memberId} ${language}`;
    if (memberId && language && currentUser && savedFor.current !== key) {
      savedFor.current = key;
      void authService.saveMailLanguage(currentUser, language);
    }
  }, [memberId, language, currentUser]);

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
