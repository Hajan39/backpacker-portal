import { useAuth } from "@contexts/auth/auth-context";
import { Link } from "@tanstack/react-router";
import type React from "react";
import { useTranslation } from "react-i18next";
import { canAccessCommunity } from "@/utils/auth-utils";

const LINK_CLASS = "rounded-full px-3 py-1.5 text-sm transition-colors lg:px-4";
const ACTIVE_PROPS = {
  className: "bg-slate-100 font-semibold text-primary-900",
};
const INACTIVE_PROPS = {
  className:
    "font-medium text-slate-600 hover:bg-slate-50 hover:text-primary-900",
};

type NavigationProps = {
  className?: string;
};

const Navigation: React.FC<NavigationProps> = ({ className = "" }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <nav
      aria-label={t("ui.navigation.main", "Main")}
      className={`flex items-center gap-1 ${className}`}
    >
      <Link
        activeProps={ACTIVE_PROPS}
        className={LINK_CLASS}
        inactiveProps={INACTIVE_PROPS}
        to="/marketplace/jobs"
      >
        {t("navigation.jobs")}
      </Link>

      <Link
        activeOptions={{ exact: true }}
        activeProps={ACTIVE_PROPS}
        className={LINK_CLASS}
        inactiveProps={INACTIVE_PROPS}
        to="/marketplace/listings"
      >
        {t("navigation.listings", "Listings")}
      </Link>

      <Link
        activeProps={ACTIVE_PROPS}
        className={LINK_CLASS}
        inactiveProps={INACTIVE_PROPS}
        to="/travel"
      >
        {t("navigation.travel", "Travel")}
      </Link>

      {canAccessCommunity(currentUser) && (
        <Link
          activeProps={ACTIVE_PROPS}
          className={LINK_CLASS}
          inactiveProps={INACTIVE_PROPS}
          to="/community"
        >
          {t("navigation.community", "Community")}
        </Link>
      )}

      {/* Groups & Stories - připraveno pro budoucí fázi */}
      {/* 
      <Link to="/groups">{t('navigation.groups', 'Groups')}</Link>
      <Link to="/travel-logs">{t('navigation.travel_stories', 'Stories')}</Link>
      */}
    </nav>
  );
};

export default Navigation;
