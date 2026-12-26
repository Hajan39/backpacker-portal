import { Link } from "@tanstack/react-router";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePhoneTabs } from "./main-areas";
import { OPEN_MOBILE_MENU_EVENT } from "./menu-events";

const ITEM_CLASS =
  "relative flex min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-0.5 px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2";

function ItemBody({
  Icon,
  label,
  active = false,
}: {
  Icon: LucideIcon;
  label: string;
  active?: boolean;
}) {
  return (
    <>
      <span
        className={`flex h-7 w-13 items-center justify-center rounded-full transition-colors ${active ? "bg-primary-soft" : ""}`}
      >
        <Icon
          aria-hidden="true"
          className={`size-5 ${active ? "stroke-[2.25px]" : "stroke-[1.75px]"}`}
        />
      </span>
      <span
        className={`max-w-full truncate text-xs leading-normal ${active ? "font-semibold" : "font-medium"}`}
      >
        {label}
      </span>
    </>
  );
}

const itemClass = (active: boolean) =>
  `${ITEM_CLASS} ${active ? "text-primary" : "text-muted-foreground hover:text-foreground"}`;

export const MobileBottomNav: React.FC = () => {
  const { t } = useTranslation();
  const tabs = usePhoneTabs();

  return (
    <nav
      aria-label={t("ui.navigation.mobile", "Mobile")}
      className="fixed inset-x-0 bottom-0 z-50 border-border border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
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
