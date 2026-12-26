import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  FileText,
  Gift,
  Heart,
  Map as MapIcon,
  Settings,
  ShieldCheck,
  ShoppingBag,
  User,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { amIAdmin } from "@/services/admin/setup-service";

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
  return [
    { to: "/me/profile", Icon: User, label: t("user.myProfile", "My Profile") },
    {
      to: "/me/applications",
      Icon: FileText,
      label: t("applications.myApplications.title", "My Applications"),
    },
    {
      to: "/me/invite",
      Icon: Gift,
      label: t("invite.menu", "Invite friends"),
    },
    {
      to: "/me/jobs",
      Icon: Briefcase,
      label: t("jobs.my.menu", "My job offers"),
    },
    {
      to: "/me/listings",
      Icon: ShoppingBag,
      label: t("navigation.myListings", "My Listings"),
    },
    {
      to: "/me/travel",
      Icon: MapIcon,
      label: t("navigation.myTravelPlans", "My Travel Plans"),
    },
    {
      to: "/me/favorites",
      Icon: Heart,
      label: t("navigation.favorites", "Favorites"),
    },
    ...(admin
      ? [
          {
            to: "/admin",
            Icon: ShieldCheck,
            label: t("user.administration", "Administration"),
          } as const,
        ]
      : []),
    {
      to: "/me/settings",
      Icon: Settings,
      label: t("user.settings", "Settings"),
    },
  ] as const;
}
