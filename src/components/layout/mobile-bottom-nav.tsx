import { Link, useLocation } from "@tanstack/react-router";
import { Briefcase, MapPin, Settings, Store, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { requestAuth } from "./auth-events";

export const MobileBottomNav: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { currentUser, loading } = useAuth();
  const isGuest = !(currentUser || loading);

  const isActive = (path: string) => location.pathname.startsWith(path);

  const navItems = [
    {
      to: "/marketplace/jobs",
      label: t("nav.mobile.jobs", "Jobs"),
      icon: Briefcase,
      exact: false,
      badge: undefined,
    },
    {
      to: "/marketplace/listings",
      label: t("nav.mobile.marketplace", "Marketplace"),
      icon: Store,
      exact: false,
      badge: undefined,
    },
    {
      to: "/travel",
      label: t("nav.mobile.travel", "Travel"),
      icon: MapPin,
      exact: false,
      badge: undefined,
    },
    {
      to: "/community",
      label: t("nav.mobile.community", "Community"),
      icon: Users,
      exact: false,
      badge: undefined,
    },
  ];

  // Groups & Stories - připraveno pro budoucí fázi
  // Když budete chtít aktivovat, odkomentujte zde a přidejte imports:
  // import { UsersRound, BookOpen } from 'lucide-react'
  // A také přidejte do navItems array:
  // {
  //     to: '/groups',
  //     label: t('navigation.groups', 'Groups'),
  //     icon: UsersRound,
  //     exact: false,
  //     badge: undefined,
  // },
  // {
  //     to: '/travel-logs',
  //     label: t('navigation.travel_stories', 'Stories'),
  //     icon: BookOpen,
  //     exact: false,
  //     badge: undefined,
  // },

  const actionItems = [
    {
      to: "/me/settings",
      label: t("nav.mobile.settings", "Settings"),
      icon: Settings,
      exact: false,
      badge: undefined,
    },
  ];

  // Combine all navigation items
  const allNavItems = [...navItems, ...actionItems];

  return (
    <nav
      aria-label={t("ui.navigation.mobile", "Mobile")}
      className="fixed inset-x-0 bottom-0 z-50 border-slate-200/70 border-t bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
    >
      <div className="mx-auto flex h-(--bottom-nav-height) max-w-xl items-stretch">
        {/* All Navigation Items */}
        {allNavItems.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? location.pathname === item.to
            : isActive(item.to);

          const className = `relative flex min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-1 px-0.5 transition-colors ${
            active
              ? "text-primary-900"
              : "text-slate-600 hover:text-primary-900"
          }`;
          const content = (
            <>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-primary-900"
                />
              )}
              <div className="relative">
                <Icon
                  className={`h-5 w-5 ${active ? "stroke-[2.25px]" : "stroke-[1.75px]"}`}
                />
                {item.badge && (
                  <span className="-right-2 -top-1 absolute inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 font-bold text-[10px] text-white">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </div>
              <span
                className={`max-w-full truncate text-[11px] leading-none ${active ? "font-semibold" : "font-medium"}`}
              >
                {item.label}
              </span>
            </>
          );

          // Guests get the sign-in dialog instead of a guard redirect
          if (isGuest && item.to.startsWith("/me/")) {
            return (
              <button
                className={className}
                key={item.to}
                onClick={() => requestAuth({ next: item.to })}
                type="button"
              >
                {content}
              </button>
            );
          }

          return (
            <Link className={className} key={item.to} to={item.to}>
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
