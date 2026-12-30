import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  CardArrow,
  cardLinkClass,
  clickableCardClass,
} from "@/components/common/clickable-card";
import { LoadFailed } from "@/components/common/load-failed";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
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
    <li>
      <Card
        className={cn("h-full gap-1 p-4", clickableCardClass)}
        data-testid="rental-card"
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="wrap-anywhere font-semibold text-foreground text-lg">
            <Link
              className={cardLinkClass}
              params={{ rentalId: rental.id }}
              to="/me/rentals/$rentalId"
            >
              {rental.title}
            </Link>
          </h3>
          <CardArrow />
        </div>
        <p className="text-foreground">{texts.days(rental)}</p>
        <p className="text-foreground">
          {t(lending ? "detail.borrower" : "detail.owner")}:{" "}
          {otherId === null
            ? t("detail.gone")
            : other?.display_name || other?.name || "…"}
        </p>
        <p>
          <StatusText rental={rental} />
        </p>
      </Card>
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
      <LoadFailed onRetry={() => void query.refetch()} text={t("loadError")} />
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
        <p className="text-foreground">{t("lists.empty")}</p>
      )}
      {sections.map(
        ([name, rentals]) =>
          rentals.length > 0 && (
            <section data-testid={`rentals-${name}`} key={name}>
              <h2 className="mb-3 font-semibold text-foreground text-xl">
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
        className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
        to="/marketplace/rentals"
      >
        {t("lists.browse")}
      </Link>
    </div>
  );
}
