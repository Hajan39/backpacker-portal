import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Button } from "@/components/ui/button";
import { localToday } from "@/services/rentals/rental-days";
import {
  getMyRentals,
  isOpen,
  needsMe,
  type Rental,
} from "@/services/rentals/rentals-service";
import { StatusText, usePerson, useRentalTexts } from "./rental-ui";

function RentalCard({ rental, userId }: { rental: Rental; userId: string }) {
  const { t } = useTranslation("rentals");
  const texts = useRentalTexts();
  const lending = rental.owner_id === userId;
  const otherId = lending ? rental.borrower_id : rental.owner_id;
  const other = usePerson(otherId);
  return (
    <li
      className="space-y-1 rounded-2xl border border-slate-200 bg-white p-4"
      data-testid="rental-card"
    >
      <Link
        className="inline-flex min-h-11 items-center break-words font-semibold text-lg text-primary-800 underline underline-offset-2"
        params={{ rentalId: rental.id }}
        to="/me/rentals/$rentalId"
      >
        {rental.title}
      </Link>
      <p className="text-slate-700">{texts.days(rental)}</p>
      <p className="text-slate-700">
        {t(lending ? "detail.borrower" : "detail.owner")}:{" "}
        {otherId === null
          ? t("detail.gone")
          : other?.display_name || other?.name || "…"}
      </p>
      <p>
        <StatusText rental={rental} />
      </p>
    </li>
  );
}

/** Everything I lend or borrow; what waits for me comes first. */
export function MyRentals({ userId }: { userId: string }) {
  const { t } = useTranslation("rentals");
  const query = useQuery({
    queryKey: ["rentals", "mine", userId],
    queryFn: () => getMyRentals(userId),
  });

  if (query.isPending) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  if (query.data === undefined) {
    return (
      <div className="text-center">
        <p className="mb-3 text-red-700" role="alert">
          {t("loadError")}
        </p>
        <Button onClick={() => void query.refetch()} variant="outline">
          {t("translation:common.retry")}
        </Button>
      </div>
    );
  }

  const today = localToday();
  const todo = query.data.filter((r) => needsMe(r, userId, today));
  const rest = query.data.filter((r) => !todo.includes(r));
  const sections = [
    ["todo", todo],
    ["lending", rest.filter((r) => isOpen(r) && r.owner_id === userId)],
    ["borrowing", rest.filter((r) => isOpen(r) && r.owner_id !== userId)],
    ["history", rest.filter((r) => !isOpen(r))],
  ] as const;

  return (
    <div className="space-y-8">
      {query.data.length === 0 && (
        <p className="text-slate-700">{t("lists.empty")}</p>
      )}
      {sections.map(
        ([name, rentals]) =>
          rentals.length > 0 && (
            <section data-testid={`rentals-${name}`} key={name}>
              <h2 className="mb-3 font-semibold text-slate-900 text-xl">
                {t(`lists.${name}`)}
              </h2>
              <ul className="grid gap-4 md:grid-cols-2">
                {rentals.map((rental) => (
                  <RentalCard key={rental.id} rental={rental} userId={userId} />
                ))}
              </ul>
            </section>
          )
      )}
      <Link
        className="inline-flex min-h-11 items-center font-medium text-primary-800 underline underline-offset-2"
        to="/marketplace/rentals"
      >
        {t("lists.browse")}
      </Link>
    </div>
  );
}
