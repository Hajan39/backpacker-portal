import { Link, useLocation } from "@tanstack/react-router";
import {
  BookOpen,
  Briefcase,
  Ellipsis,
  Map as MapIcon,
  ShoppingBag,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { OPEN_MOBILE_MENU_EVENT } from "./menu-events";

const ITEM_CLASS =
  "relative flex min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-1 px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2";

function ItemBody({
  Icon,
  label,
  active = false,
}: {
  Icon: typeof Briefcase;
  label: string;
  active?: boolean;
}) {
  return (
    <>
      {active && (
        <span
          aria-hidden="true"
          className="absolute top-0 h-0.5 w-8 rounded-full bg-primary"
        />
      )}
      <Icon
        aria-hidden="true"
        className={`h-5 w-5 ${active ? "stroke-[2.25px]" : "stroke-[1.75px]"}`}
      />
      <span
        className={`max-w-full truncate text-xs leading-none ${active ? "font-semibold" : "font-medium"}`}
      >
        {label}
      </span>
    </>
  );
}

const MARKET = /^\/marketplace\/(listings|rentals)/;
const TRIPS = /^\/travel(\/|$)/;

const itemClass = (active: boolean) =>
  `${ITEM_CLASS} ${active ? "text-primary" : "text-muted-foreground hover:text-primary"}`;

export const MobileBottomNav: React.FC = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  // The three things people come for. What they saved is under More.
  const tabs = [
    {
      to: "/marketplace/jobs",
      Icon: Briefcase,
      label: t("nav.mobile.jobs", "Jobs"),
      active: pathname.startsWith("/marketplace/jobs"),
    },
    {
      to: "/marketplace/listings",
      Icon: ShoppingBag,
      label: t("nav.mobile.market", "Market"),
      active: MARKET.test(pathname),
    },
    {
      to: "/travel",
      Icon: MapIcon,
      label: t("nav.mobile.trips", "Trips"),
      active: TRIPS.test(pathname),
    },
  ] as const;

  return (
    <nav
      aria-label={t("ui.navigation.mobile", "Mobile")}
      className="fixed inset-x-0 bottom-0 z-50 border-border border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
    >
      <div className="mx-auto flex h-(--bottom-nav-height) max-w-xl items-stretch">
        {tabs.map(({ to, Icon, label, active }) => (
          <Link
            aria-current={active ? "page" : undefined}
            className={itemClass(active)}
            key={to}
            to={to}
          >
            <ItemBody active={active} Icon={Icon} label={label} />
          </Link>
        ))}
        <a className={itemClass(false)} href="/guides">
          <ItemBody Icon={BookOpen} label={t("nav.mobile.guides", "Guides")} />
        </a>
        <button
          aria-haspopup="dialog"
          className={itemClass(false)}
          onClick={() =>
            window.dispatchEvent(new Event(OPEN_MOBILE_MENU_EVENT))
          }
          type="button"
        >
          <ItemBody Icon={Ellipsis} label={t("nav.mobile.more", "More")} />
        </button>
      </div>
    </nav>
  );
};
