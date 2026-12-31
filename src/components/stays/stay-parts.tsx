import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  CardArrow,
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { StayPerk, StayPlace } from "@/services/stays/stay-form";
import type { Stay } from "@/services/stays/stays-service";
import { countryName } from "@/utils/country-names";
import { formatPrice } from "@/utils/currency";
import { earliestToday, formatDay } from "@/utils/local-date";

/** Where the authorities say what counts as work. */
const RULES: Record<string, string> = {
  AU: "https://www.fairwork.gov.au/tools-and-resources/fact-sheets/unpaid-work/unpaid-work-unpaid-work",
  NZ: "https://www.employment.govt.nz/assets/uploads/documents/resolving-problems/faqs-working-for-accommodation.pdf",
};

/** Help for a bed is work in the eyes of many countries. */
export function WorkNote({ country }: { country?: string }) {
  const { t, i18n } = useTranslation("stays");
  const rules = country ? RULES[country] : undefined;
  return (
    <div
      className="space-y-2 rounded-xl border border-warning-line bg-warning-soft p-4 text-sm text-warning"
      data-testid="work-note"
    >
      <p>{t("workAdvice")}</p>
      <p>
        {t("workNote")}
        {country && rules && (
          <>
            {" "}
            <a
              className="font-medium underline underline-offset-2"
              href={rules}
              rel="noopener"
              target="_blank"
            >
              {t("workRules", {
                country: countryName(country, i18n.resolvedLanguage),
              })}
            </a>
          </>
        )}
      </p>
    </div>
  );
}

export function StayFacts({ stay }: { stay: Stay }) {
  const { t, i18n } = useTranslation("stays");
  const day = (value: string | null) =>
    value && formatDay(value, i18n.resolvedLanguage);
  const facts: [string, string | number | null][] = [
    [t("form.place"), t(`places.${stay.place as StayPlace}`)],
    [t("form.guests"), stay.guests],
    [t("form.hours"), stay.hours_per_week],
    [t("form.days"), stay.days_per_week],
    [
      t("form.pay"),
      stay.pay_per_week && stay.currency
        ? formatPrice(
            Number(stay.pay_per_week),
            stay.currency,
            i18n.resolvedLanguage
          )
        : null,
    ],
    [t("form.from"), day(stay.available_from)],
    [t("form.to"), day(stay.available_to)],
    [t("form.minNights"), stay.min_nights],
    [t("form.maxNights"), stay.max_nights],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
      {facts.map(
        ([label, value]) =>
          value && (
            <div key={label}>
              <dt className="text-muted-foreground text-sm">{label}</dt>
              <dd className="font-medium text-foreground">{value}</dd>
            </div>
          )
      )}
    </dl>
  );
}

export function StayPerks({ perks }: { perks: string[] }) {
  const { t } = useTranslation("stays");
  return (
    <ul className="flex flex-wrap gap-2">
      {perks.map((perk) => (
        <li key={perk}>
          <Badge variant="secondary">{t(`perks.${perk as StayPerk}`)}</Badge>
        </li>
      ))}
    </ul>
  );
}

export function StayCard({ stay, mine }: { stay: Stay; mine?: boolean }) {
  const { t, i18n } = useTranslation("stays");
  const photo = stay.photos[0];
  return (
    <li>
      <Card
        className={cn(
          "h-full gap-0 overflow-hidden py-0",
          clickableCardClass,
          photo &&
            "grid grid-cols-[7.5rem_minmax(0,1fr)] sm:grid-cols-[11rem_minmax(0,1fr)]"
        )}
        data-testid="stay"
      >
        {photo && (
          <div className="relative min-h-36 bg-muted-strong">
            <img
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              height={300}
              loading="lazy"
              src={photo}
              width={400}
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-primary text-sm">
              {t(stay.kind === "work" ? "kinds.work" : "kinds.free")}
              {mine && !isOnSite(stay) && ` · ${t("ended")}`}
            </p>
            <CardArrow />
          </div>
          <h3 className="wrap-anywhere font-semibold text-lg">
            <Link
              className={cn("text-foreground", cardLinkClass)}
              params={{ stayId: stay.id }}
              to="/stays/$stayId"
            >
              {stay.title}
            </Link>
          </h3>
          <p className="wrap-anywhere text-muted-foreground text-sm">
            {stay.town}, {countryName(stay.country_code, i18n.resolvedLanguage)}{" "}
            · {t(`places.${stay.place as StayPlace}`)}
          </p>
          {stay.hours_per_week && (
            <p className="text-foreground text-sm">
              {t("form.hours")}: {stay.hours_per_week}
            </p>
          )}
          <StayPerks perks={stay.perks} />
          {mine && (
            <Button asChild className="relative z-10 mt-auto" variant="outline">
              <Link params={{ stayId: stay.id }} to="/stays/$stayId/edit">
                <Pencil aria-hidden="true" className="mr-2 size-4" />
                {t("edit")}
              </Link>
            </Button>
          )}
        </div>
      </Card>
    </li>
  );
}

export const isOnSite = (stay: Pick<Stay, "ended_at" | "listed_until">) =>
  !stay.ended_at && stay.listed_until >= earliestToday();
