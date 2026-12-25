import { Link } from "@tanstack/react-router";
import {
  Briefcase,
  Car,
  type LucideIcon,
  Map as MapIcon,
  MessageCircleQuestion,
  ShoppingBag,
  Tent,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";
import { type FeatureId, isFeatureEnabled } from "@/settings/features";

export const AREAS_ID = "areas";

type Area = {
  key: string;
  to: string;
  icon: LucideIcon;
  /** Shown only while this part of the site is switched on. */
  feature?: FeatureId;
};

const AREAS: Area[] = [
  { key: "work", to: "/marketplace/jobs", icon: Briefcase },
  { key: "market", to: "/marketplace/listings", icon: ShoppingBag },
  {
    key: "rentals",
    to: "/marketplace/rentals",
    icon: Tent,
    feature: "rentals",
  },
  { key: "rides", to: "/rides", icon: Car, feature: "rides" },
  { key: "trips", to: "/travel", icon: MapIcon },
  {
    key: "community",
    to: "/questions",
    icon: MessageCircleQuestion,
    feature: "questions",
  },
];

/** The parts of the portal, each a link to a page that works today. */
export function HomeAreas() {
  const { t } = useTranslation();
  const areas = AREAS.filter(
    ({ feature }) => !feature || isFeatureEnabled(feature)
  );

  return (
    <section
      aria-labelledby="home-areas"
      className="mx-auto max-w-5xl scroll-mt-20 px-4 py-8 sm:px-6"
      id={AREAS_ID}
    >
      <SectionHeading
        accent={t("homepage.areas.titleAccent")}
        id="home-areas"
        title={t("homepage.areas.title")}
      />
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3 min-[480px]:grid-cols-2">
        {areas.map(({ key, to, icon: Icon }) => (
          <li key={key}>
            <Link
              className="flex h-full gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              to={to}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-foreground">
                  {t(`homepage.areas.${key}.title`)}
                </span>
                <span className="mt-1 block text-muted-foreground text-sm">
                  {t(`homepage.areas.${key}.text`)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
