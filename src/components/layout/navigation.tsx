import { useAuth } from "@contexts/auth/auth-context";
import { Link } from "@tanstack/react-router";
import type React from "react";
import { useTranslation } from "react-i18next";
import { canAccessCommunity } from "@/utils/auth-utils";

type NavigationProps = {
  className?: string;
};

const Navigation: React.FC<NavigationProps> = ({ className = "" }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <nav className={`flex items-center gap-2 ${className}`}>
      <Link
        activeProps={{
          className:
            "font-semibold text-primary-800 bg-gradient-to-r from-primary-50 to-primary-100 rounded-lg shadow-md border border-primary-300",
        }}
        className="rounded-lg px-4 py-2 font-medium text-primary-700 transition-all hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100 hover:text-primary-800 hover:shadow-sm"
        to="/marketplace/jobs"
      >
        {t("navigation.jobs")}
      </Link>

      <Link
        activeOptions={{ exact: true }}
        activeProps={{
          className:
            "font-semibold text-primary-800 bg-gradient-to-r from-primary-50 to-primary-100 rounded-lg shadow-md border border-primary-300",
        }}
        className="rounded-lg px-4 py-2 font-medium text-primary-700 transition-all hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100 hover:text-primary-800 hover:shadow-sm"
        to="/marketplace/listings"
      >
        {t("navigation.listings", "Listings")}
      </Link>

      <Link
        activeProps={{
          className:
            "font-semibold text-primary-800 bg-gradient-to-r from-primary-50 to-primary-100 rounded-lg shadow-md border border-primary-300",
        }}
        className="rounded-lg px-4 py-2 font-medium text-primary-700 transition-all hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100 hover:text-primary-800 hover:shadow-sm"
        to="/travel"
      >
        {t("navigation.travel", "Travel")}
      </Link>

      {canAccessCommunity(currentUser) && (
        <Link
          activeProps={{
            className:
              "font-semibold text-primary-800 bg-gradient-to-r from-primary-50 to-primary-100 rounded-lg shadow-md border border-primary-300",
          }}
          className="rounded-lg px-4 py-2 font-medium text-primary-700 transition-all hover:bg-gradient-to-r hover:from-primary-50 hover:to-primary-100 hover:text-primary-800 hover:shadow-sm"
          to="/community"
        >
          {t("navigation.community", "Komunita")}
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
