import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  CardArrow,
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Ride } from "@/services/rides/rides-service";
import { countryName } from "@/utils/country-names";
import { formatPrice } from "@/utils/currency";
import { formatDay } from "@/utils/local-date";

type Facts = Pick<
  Ride,
  | "departure_date"
  | "departure_time"
  | "country_code"
  | "seats"
  | "seats_taken"
  | "contribution"
  | "currency"
> & { cancelled_at?: string | null };

/** When, how many seats and what it costs. */
export function RideFacts({ ride }: { ride: Facts }) {
  const { t, i18n } = useTranslation("rides");
  const free = ride.seats - ride.seats_taken;
  let seats = free > 0 ? t("seatsFree", { count: free }) : t("full");
  if (ride.cancelled_at) {
    seats = t("cancelled");
  }
  return (
    <>
      <p className="text-foreground">
        {formatDay(ride.departure_date, i18n.resolvedLanguage)},{" "}
        {ride.departure_time.slice(0, 5)} ·{" "}
        {countryName(ride.country_code, i18n.resolvedLanguage)}
      </p>
      <p className="text-foreground">
        <span className={ride.cancelled_at ? "font-semibold text-danger" : ""}>
          {seats}
        </span>{" "}
        ·{" "}
        {ride.contribution && ride.currency
          ? t("perSeat", {
              amount: formatPrice(
                Number(ride.contribution),
                ride.currency,
                i18n.resolvedLanguage
              ),
            })
          : t("noContribution")}
      </p>
    </>
  );
}

export function RideCard({ ride, extra }: { ride: Ride; extra?: string }) {
  return (
    <li>
      <Card className={cn("gap-0 p-4", clickableCardClass)}>
        <div className="flex items-start justify-between gap-2">
          <h3 className="wrap-anywhere font-semibold text-foreground text-lg">
            <Link
              className={cardLinkClass}
              params={{ rideId: ride.id }}
              to="/rides/$rideId"
            >
              {ride.from_town} → {ride.to_town}
            </Link>
          </h3>
          <CardArrow />
        </div>
        <RideFacts ride={ride} />
        {extra && <p className="mt-1 font-medium text-primary">{extra}</p>}
      </Card>
    </li>
  );
}
