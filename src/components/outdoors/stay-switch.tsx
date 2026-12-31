import { Link, useLocation } from "@tanstack/react-router";
import { Bed, Tent } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";

// The map first: the menus open it.
const LISTS = [
  { to: "/stays/outdoors", icon: Tent, label: "switchOut" },
  { to: "/stays", icon: Bed, label: "switchBeds" },
] as const;

/** Between places offered by people and those under the sky. */
export function StaySwitch() {
  const { t } = useTranslation("outdoors");
  const { pathname } = useLocation();
  return (
    <Segmented asChild className="mb-4 flex w-full sm:w-fit">
      <nav aria-label={t("translation:areaLinks.stays")}>
        {LISTS.map(({ to, icon: Icon, label }) => (
          <SegmentedItem asChild className="flex-1" key={to}>
            <Link
              activeOptions={{ exact: true }}
              aria-current={pathname === to ? "page" : undefined}
              to={to}
            >
              <Icon aria-hidden="true" className="size-4" />
              {t(label)}
            </Link>
          </SegmentedItem>
        ))}
      </nav>
    </Segmented>
  );
}
