import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { requestAuth } from "@/components/layout/auth-events";
import { Field, fieldClass, SafetyNote } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth/auth-context";
import { trackStep } from "@/services/analytics/steps";
import {
  getBusyDays,
  getRentalsOf,
  type RentalOffer,
  requestRental,
} from "@/services/rentals/rentals-service";
import { formatDay } from "@/utils/local-date";
import {
  cardClass,
  ErrorText,
  RentalDays,
  useRentalChange,
  useRentalTexts,
} from "./rental-ui";

function Terms({ offer }: { offer: RentalOffer }) {
  const { t, i18n } = useTranslation("rentals");
  const texts = useRentalTexts();
  const day = (value: string) => formatDay(value, i18n.resolvedLanguage);
  const rows: [string, string][] = [
    [t("deposit"), texts.deposit(offer)],
    [
      t("length"),
      t("lengthValue", { min: offer.min_days, max: offer.max_days }),
    ],
  ];
  if (offer.available_from || offer.available_to) {
    rows.push([
      t("season"),
      `${offer.available_from ? day(offer.available_from) : ""} – ${
        offer.available_to ? day(offer.available_to) : ""
      }`.trim(),
    ]);
  }
  return (
    <>
      <p className="font-bold text-2xl text-primary">{texts.perDay(offer)}</p>
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt className="text-muted-foreground text-sm">{name}</dt>
            <dd className="text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      {offer.conditions && (
        <div>
          <h3 className="font-semibold text-foreground">{t("conditions")}</h3>
          <p className="whitespace-pre-line break-words text-foreground">
            {offer.conditions}
          </p>
        </div>
      )}
    </>
  );
}

/** What it costs, when it is free, and the way to ask for it. */
export function RequestRental({
  offer,
  isOwner,
}: {
  offer: RentalOffer;
  isOwner: boolean;
}) {
  const { t } = useTranslation("rentals");
  const navigate = useNavigate();
  const { currentUser, isSessionReady } = useAuth();
  const { busy, error, run } = useRentalChange();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const listingId = offer.listing_id;
  const { data: taken = [] } = useQuery({
    queryKey: ["rentals", "busy", listingId],
    queryFn: () => getBusyDays(listingId),
  });
  const { data: open } = useQuery({
    queryKey: ["rentals", "asked", listingId, currentUser?.id],
    queryFn: () => getRentalsOf(listingId, ["pending", "approved", "active"]),
    enabled: isSessionReady && Boolean(currentUser) && !isOwner,
  });
  const mine = open?.find((r) => r.borrower_id === currentUser?.id);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = String(
      new FormData(event.currentTarget).get("message") ?? ""
    );
    void run(async () => {
      const id = await requestRental(listingId, first, last, offer, message);
      trackStep("rental_requested");
      await navigate({ to: "/me/rentals/$rentalId", params: { rentalId: id } });
    });
  };
  const days = (
    <RentalDays
      first={first}
      last={last}
      offer={offer}
      onChange={(from, to) => {
        setFirst(from);
        setLast(to);
      }}
      taken={taken}
    />
  );

  let action = (
    <form className="space-y-4" onSubmit={submit}>
      {days}
      <Field hint={t("messageHint")} label={t("message")}>
        <textarea
          className={fieldClass}
          maxLength={500}
          name="message"
          rows={3}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button loading={busy} type="submit">
        {t("ask")}
      </Button>
    </form>
  );
  if (isOwner) {
    action = (
      <Link
        className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
        params={{ id: listingId }}
        to="/me/listings/$id"
      >
        {t("offer.title")}
      </Link>
    );
  } else if (!currentUser) {
    action = (
      <div className="space-y-4">
        {days}
        <p className="text-foreground">{t("signedOut")}</p>
        <Button
          onClick={() =>
            requestAuth({ next: `/marketplace/listings/${listingId}` })
          }
        >
          {t("signIn")}
        </Button>
      </div>
    );
  } else if (mine) {
    action = (
      <p className="text-foreground">
        {t("asked")}{" "}
        <Link
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2"
          params={{ rentalId: mine.id }}
          to="/me/rentals/$rentalId"
        >
          {t("openRental")}
        </Link>
      </p>
    );
  }

  return (
    <section className={`mb-6 ${cardClass}`} data-testid="rental-offer">
      <h2 className="font-semibold text-foreground text-xl">{t("borrow")}</h2>
      <Terms offer={offer} />
      {!isOwner && <SafetyNote>{t("safety")}</SafetyNote>}
      {action}
    </section>
  );
}
