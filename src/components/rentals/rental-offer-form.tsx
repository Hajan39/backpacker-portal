import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Field, fieldClass } from "@/components/meet/meet-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { localToday } from "@/services/rentals/rental-days";
import {
  blockDays,
  getOwnPeriods,
  getRentalOffer,
  getRentalsOf,
  type RentalOffer,
  saveRentalOffer,
  unblockDays,
} from "@/services/rentals/rentals-service";
import type { ListingWithDetails } from "@/types/listings";
import { getAllCurrencies } from "@/utils/currency";
import type { MarkedPeriod } from "./availability-calendar";
import {
  DaysPicker,
  ErrorText,
  useRentalChange,
  useRentalTexts,
} from "./rental-ui";

function OfferForm({
  listing,
  offer,
}: {
  listing: ListingWithDetails;
  offer: RentalOffer | null;
}) {
  const { t, i18n } = useTranslation("rentals");
  const { busy, error, run } = useRentalChange();
  const [active, setActive] = useState(offer?.active ?? false);
  const names = new Intl.DisplayNames([i18n.resolvedLanguage ?? "en"], {
    type: "currency",
  });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // Fields that are not shown keep what was saved before.
    const text = (name: string, saved: unknown) =>
      String(form.get(name) ?? saved ?? "").trim();
    const saved = await run(() =>
      saveRentalOffer({
        p_listing: listing.id,
        p_active: active,
        p_price_per_day: Number(text("price", offer?.price_per_day)),
        p_deposit: Number(text("deposit", offer?.deposit)),
        p_currency: text("currency", offer?.currency ?? "EUR"),
        p_min_days: Number(text("min", offer?.min_days ?? 1)),
        p_max_days: Number(text("max", offer?.max_days ?? 30)),
        p_available_from: text("from", offer?.available_from) || undefined,
        p_available_to: text("until", offer?.available_to) || undefined,
        p_conditions: text("conditions", offer?.conditions),
      })
    );
    if (saved) {
      toast.success(t("offer.saved"));
    }
  };

  const number = (
    name: string,
    label: string,
    value: number,
    limits: { min: number; max: number; step?: string },
    hint?: string
  ) => (
    <Field hint={hint} label={label}>
      <input
        className={fieldClass}
        defaultValue={value}
        name={name}
        required
        type="number"
        {...limits}
      />
    </Field>
  );

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <label className="flex min-h-11 items-center gap-3 font-medium text-foreground">
        <input
          checked={active}
          className="size-5"
          onChange={(event) => setActive(event.target.checked)}
          type="checkbox"
        />
        {t("offer.on")}
      </label>
      {active && (
        <div className="grid gap-4 sm:grid-cols-2">
          {number(
            "price",
            t("offer.price"),
            offer?.price_per_day ?? 0,
            { min: 0, max: 100_000, step: "0.01" },
            t("offer.priceHint")
          )}
          <Field label={t("offer.currency")}>
            <select
              className={fieldClass}
              defaultValue={offer?.currency ?? listing.sale?.currency ?? "EUR"}
              name="currency"
            >
              {getAllCurrencies().map(({ code }) => (
                <option key={code} value={code}>
                  {code} – {names.of(code)}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            {number(
              "deposit",
              t("deposit"),
              offer?.deposit ?? 0,
              { min: 0, max: 1_000_000, step: "0.01" },
              t("depositHint")
            )}
          </div>
          {number("min", t("offer.min"), offer?.min_days ?? 1, {
            min: 1,
            max: 90,
          })}
          {number("max", t("offer.max"), offer?.max_days ?? 30, {
            min: 1,
            max: 90,
          })}
          <Field label={t("offer.from")}>
            <input
              className={fieldClass}
              defaultValue={offer?.available_from ?? ""}
              name="from"
              type="date"
            />
          </Field>
          <Field label={t("offer.to")}>
            <input
              className={fieldClass}
              defaultValue={offer?.available_to ?? ""}
              name="until"
              type="date"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field hint={t("offer.conditionsHint")} label={t("conditions")}>
              <textarea
                className={fieldClass}
                defaultValue={offer?.conditions ?? ""}
                maxLength={500}
                name="conditions"
                rows={3}
              />
            </Field>
          </div>
        </div>
      )}
      {active && <p className="text-foreground text-sm">{t("offer.public")}</p>}
      {!active && offer?.active && (
        <p className="text-foreground text-sm">{t("offer.off")}</p>
      )}
      <ErrorText>{error}</ErrorText>
      <Button loading={busy} type="submit">
        {t("offer.save")}
      </Button>
    </form>
  );
}

function OwnCalendar({ listingId }: { listingId: string }) {
  const { t } = useTranslation("rentals");
  const texts = useRentalTexts();
  const { busy, error, run } = useRentalChange();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const { data } = useQuery({
    queryKey: ["rentals", "periods", listingId],
    queryFn: async () => {
      const [periods, rentals] = await Promise.all([
        getOwnPeriods(listingId),
        getRentalsOf(listingId, ["pending", "approved", "active"]),
      ]);
      return { periods, rentals };
    },
  });
  const today = localToday();
  const own = (data?.periods ?? []).filter(
    (period) => period.rental_id === null && period.last_day >= today
  );
  const marked: MarkedPeriod[] = [
    ...own.map((period) => ({ ...period, state: "own" as const })),
    ...(data?.rentals ?? []).map((rental) => ({
      first_day: rental.first_day,
      last_day: rental.last_day,
      state: rental.status as "pending" | "approved" | "active",
    })),
  ];

  return (
    <form
      className="space-y-4 border-border border-t pt-6"
      onSubmit={(event) => {
        event.preventDefault();
        void run(() => blockDays(listingId, first, last)).then((done) => {
          if (done) {
            setFirst("");
            setLast("");
          }
        });
      }}
    >
      <div>
        <h3 className="font-semibold text-foreground text-lg">
          {t("blocks.title")}
        </h3>
        <p className="text-foreground text-sm">{t("blocks.text")}</p>
      </div>
      <DaysPicker
        first={first}
        last={last}
        marked={marked}
        onChange={(from, to) => {
          setFirst(from);
          setLast(to);
        }}
      />
      <ErrorText>{error}</ErrorText>
      <Button loading={busy} type="submit" variant="outline">
        {t("blocks.add")}
      </Button>
      {own.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("blocks.none")}</p>
      ) : (
        <ul className="space-y-2">
          {own.map((period) => (
            <li key={period.id}>
              <Button
                className="h-auto min-h-11 whitespace-normal text-left"
                disabled={busy}
                onClick={() => void run(() => unblockDays(period.id))}
                type="button"
                variant="outline"
              >
                {t("blocks.remove", { days: texts.days(period) })}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

/** Lending of one of my things: the terms and the days that are taken. */
export function RentalSettings({ listing }: { listing: ListingWithDetails }) {
  const { t } = useTranslation("rentals");
  const offer = useQuery({
    queryKey: ["rentals", "offer", listing.id],
    queryFn: () => getRentalOffer(listing.id),
  });

  let content = (
    <p className="text-foreground">{t("translation:common.loading")}</p>
  );
  if (listing.category === "vehicle") {
    content = <p className="text-foreground">{t("offer.vehicle")}</p>;
  } else if (offer.isError) {
    content = <ErrorText>{t("loadError")}</ErrorText>;
  } else if (offer.data !== undefined) {
    content = (
      <>
        <p className="text-foreground">{t("offer.text")}</p>
        <OfferForm
          key={offer.data?.updated_at}
          listing={listing}
          offer={offer.data}
        />
        {offer.data && <OwnCalendar listingId={listing.id} />}
      </>
    );
  }
  return (
    <Card data-testid="rental-settings">
      <CardHeader>
        <CardTitle>{t("offer.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">{content}</CardContent>
    </Card>
  );
}
