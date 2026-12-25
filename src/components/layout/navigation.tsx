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
import { enabledFeatures } from "@/settings/features";
import { canAccessCommunity } from "@/utils/auth-utils";

const LINK_CLASS = "rounded-full px-3 py-2 text-sm transition-colors lg:px-4";
const ACTIVE_CLASS = "bg-muted font-semibold text-primary";
const INACTIVE_CLASS =
  "font-medium text-muted-foreground hover:bg-muted hover:text-primary";
const ACTIVE_PROPS = { className: ACTIVE_CLASS };
const INACTIVE_PROPS = { className: INACTIVE_CLASS };

type NavigationProps = {
  className?: string;
};

const Navigation: React.FC<NavigationProps> = ({ className = "" }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const more = [
    {
      to: "/marketplace/listings",
      label: t("navigation.listings", "Marketplace"),
    },
    { to: "/travel", label: t("navigation.travelPlans", "Travel plans") },
    ...(enabledFeatures().length > 0
      ? [{ to: "/road", label: t("navigation.road", "On the road") }]
      : []),
    ...(canAccessCommunity(currentUser)
      ? [{ to: "/community", label: t("navigation.community", "Community") }]
      : []),
  ] as const;
  const moreActive = more.some(({ to }) => pathname.startsWith(to));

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
        {t("navigation.jobsShort", "Jobs")}
      </Link>
      <Link
        activeProps={ACTIVE_PROPS}
        className={LINK_CLASS}
        inactiveProps={INACTIVE_PROPS}
        to="/guides"
      >
        {t("navigation.guides", "Guides")}
      </Link>
      <Link
        activeProps={ACTIVE_PROPS}
        className={LINK_CLASS}
        inactiveProps={INACTIVE_PROPS}
        to="/saved"
      >
        {t("navigation.saved", "Saved")}
      </Link>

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
