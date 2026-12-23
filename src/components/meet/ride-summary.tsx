import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Ride } from "@/services/rides/rides-service";
import { countryName } from "@/utils/country-names";
import { formatPrice } from "@/utils/currency";
import { formatDay } from "@/utils/local-date";

/** When, how many seats and what it costs. */
export function RideFacts({ ride }: { ride: Ride }) {
  const { t, i18n } = useTranslation("rides");
  const free = ride.seats - ride.seats_taken;
  let seats = free > 0 ? t("seatsFree", { count: free }) : t("full");
  if (ride.cancelled_at) {
    seats = t("cancelled");
  }
  return (
    <>
      <p className="text-slate-700">
        {formatDay(ride.departure_date, i18n.resolvedLanguage)},{" "}
        {ride.departure_time.slice(0, 5)} ·{" "}
        {countryName(ride.country_code, i18n.resolvedLanguage)}
      </p>
      <p className="text-slate-700">
        <span className={ride.cancelled_at ? "font-semibold text-red-700" : ""}>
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
      <Link
        className="block rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md"
        params={{ rideId: ride.id }}
        to="/rides/$rideId"
      >
        <span className="block break-words font-semibold text-lg text-slate-900">
          {ride.from_town} → {ride.to_town}
        </span>
        <RideFacts ride={ride} />
        {extra && (
          <span className="mt-1 block font-medium text-primary-800">
            {extra}
          </span>
        )}
      </Link>
    </li>
  );
}
