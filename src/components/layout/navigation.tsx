import { useAuth } from "@contexts/auth/auth-context";
import { Link, useLocation } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { isFeatureEnabled, startOf } from "@/settings/features";
import { canAccessCommunity } from "@/utils/auth-utils";
import { useMainAreas } from "./main-areas";

// The registry lists only pages that exist.
const STAYS = startOf("stays") as "/stays";
const LINK_CLASS =
  "whitespace-nowrap rounded-lg px-2 py-2 text-sm transition-colors xl:px-3";
const ACTIVE_CLASS = "bg-muted font-medium text-foreground";
const INACTIVE_CLASS =
  "font-medium text-muted-foreground hover:bg-muted hover:text-foreground";

type NavigationProps = {
  className?: string;
};

const Navigation: React.FC<NavigationProps> = ({ className = "" }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const main = useMainAreas();
  const more = [
    ...(isFeatureEnabled("stays")
      ? [{ to: STAYS, label: t("areaLinks.stays") }]
      : []),
    // Members have the same jobs under Favorites in their own menu.
    ...(currentUser
      ? []
      : [{ to: "/saved", label: t("navigation.saved", "Saved") }]),
    ...(canAccessCommunity(currentUser)
      ? [{ to: "/community", label: t("navigation.community", "Community") }]
      : []),
    { to: "/faq", label: t("faq.heading") },
    { to: "/info/about", label: t("footer.about.aboutUs", "About Us") },
  ] as const;
  // Places to stay belong to the trips, which are marked already.
  const moreActive =
    !main.some(({ active }) => active) &&
    more.some(({ to }) => pathname.startsWith(to));

  return (
    <nav
      aria-label={t("ui.navigation.main", "Main")}
      className={`flex items-center ${className}`}
    >
      {main.map(({ to, label, active }) => (
        <Link
          aria-current={active ? "page" : undefined}
          className={`${LINK_CLASS} ${active ? ACTIVE_CLASS : INACTIVE_CLASS}`}
          key={to}
          to={to}
        >
          {label}
        </Link>
      ))}

      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger
          className={`${LINK_CLASS} inline-flex items-center gap-1 ${moreActive ? ACTIVE_CLASS : INACTIVE_CLASS}`}
        >
          {t("navigation.more", "More")}
          <ChevronDown aria-hidden="true" className="size-4" />
        </PopoverTrigger>
        <PopoverContent align="start" className="z-[60] w-52 bg-card p-1">
          <ul>
            {more.map(({ to, label }) => (
              <li key={to}>
                <Link
                  className="flex min-h-11 items-center rounded-md px-3 font-medium text-foreground text-sm hover:bg-muted"
                  onClick={() => setOpen(false)}
                  to={to}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </nav>
  );
};

export default Navigation;
