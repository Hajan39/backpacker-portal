import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, Briefcase, Ellipsis, Heart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OPEN_MOBILE_MENU_EVENT } from "./menu-events";

const ITEM_CLASS =
  "relative flex min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-1 px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-primary-600 focus-visible:-outline-offset-2";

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
          className="absolute top-0 h-0.5 w-8 rounded-full bg-primary-900"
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

const itemClass = (active: boolean) =>
  `${ITEM_CLASS} ${active ? "text-primary-900" : "text-slate-600 hover:text-primary-900"}`;

export const MobileBottomNav: React.FC = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const onJobs = pathname.startsWith("/marketplace/jobs");
  const onSaved = pathname.startsWith("/saved");

  return (
    <nav
      aria-label={t("ui.navigation.mobile", "Mobile")}
      className="fixed inset-x-0 bottom-0 z-50 border-slate-200/70 border-t bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
    >
      <div className="mx-auto flex h-(--bottom-nav-height) max-w-xl items-stretch">
        <Link className={itemClass(onJobs)} to="/marketplace/jobs">
          <ItemBody
            active={onJobs}
            Icon={Briefcase}
            label={t("nav.mobile.jobs", "Jobs")}
          />
        </Link>
        <Link className={itemClass(onSaved)} to="/saved">
          <ItemBody
            active={onSaved}
            Icon={Heart}
            label={t("nav.mobile.saved", "Saved")}
          />
        </Link>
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
