import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  FileText,
  Gift,
  Heart,
  Map as MapIcon,
  PenLine,
  Settings,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { amIAdmin } from "@/services/admin/setup-service";
import { hasAdministration } from "@/settings/platform";

/** The member's own pages, the same in the menu of a phone and a computer. */
export function useMemberLinks() {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  // Only decides about the link. The pages themselves check again.
  const { data: admin } = useQuery({
    queryKey: ["am-i-admin", currentUser?.id],
    queryFn: () => amIAdmin(currentUser?.id ?? ""),
    enabled: Boolean(currentUser),
    staleTime: Number.POSITIVE_INFINITY,
  });
  // Without an account there is nothing of one's own to lead to.
  if (!currentUser) {
    return [];
  }
  return [
    ...(admin && hasAdministration
      ? [
          {
            to: "/admin",
            Icon: ShieldCheck,
            label: t("user.administration", "Administration"),
          } as const,
        ]
      : []),
    {
      to: "/me/listings",
      Icon: ShoppingBag,
      label: t("navigation.myListings", "My Listings"),
    },
    {
      to: "/me/jobs",
      Icon: Briefcase,
      label: t("jobs.my.menu", "My job offers"),
    },
    {
      to: "/me/applications",
      Icon: FileText,
      label: t("applications.myApplications.title", "My Applications"),
    },
    {
      to: "/me/travel",
      Icon: MapIcon,
      label: t("navigation.myTravelPlans", "My Travel Plans"),
    },
    {
      to: "/user/travel-logs",
      Icon: PenLine,
      label: t("travelLogs.myStories"),
    },
    {
      to: "/me/favorites",
      Icon: Heart,
      label: t("navigation.favorites", "Favorites"),
    },
    {
      to: "/me/invite",
      Icon: Gift,
      label: t("invite.menu", "Invite friends"),
    },
    {
      to: "/me/settings",
      Icon: Settings,
      label: t("user.settings", "Settings"),
    },
  ] as const;
}
