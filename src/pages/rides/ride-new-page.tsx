import { useAuth } from "@contexts/auth/auth-context";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingSpinner } from "@/components/common/loading-spinner";
import { PageLayout } from "@/components/common/page-layout";
import {
  Field,
  fieldClass,
  SafetyNote,
  SignInNotice,
} from "@/components/meet/meet-ui";
import { SEOHead } from "@/components/seo/seo-head";
import { trackStep } from "@/services/analytics/steps";
import { contributionCap } from "@/services/rides/contribution";
import { createRide } from "@/services/rides/rides-service";
import { countryOptions } from "@/utils/country-names";
import { getAllCurrencies } from "@/utils/currency";
import { dbErrorKey } from "@/utils/db-error";
import { addMonths, earliestToday } from "@/utils/local-date";

const ERRORS = ["ride_date", "ride_limit", "ride_rate"] as const;

function RideForm({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation("rides");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currency, setCurrency] = useState("NZD");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const currencyNames = new Intl.DisplayNames([i18n.resolvedLanguage ?? "en"], {
    type: "currency",
  });
  const today = earliestToday();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const contribution = Number(text("contribution")) || 0;
    setSaving(true);
    setError(undefined);
    try {
      const id = await createRide({
        driver_id: userId,
        from_town: text("from"),
        to_town: text("to"),
        country_code: text("country"),
        departure_date: text("date"),
        departure_time: text("time"),
        seats: Number(text("seats")),
        contribution,
        currency: contribution > 0 ? currency : null,
        note: text("note") || null,
      });
      trackStep("ride_offered");
      await queryClient.invalidateQueries({ queryKey: ["rides"] });
      await navigate({ to: "/rides/$rideId", params: { rideId: id } });
    } catch (e) {
      setError(t(`errors.${dbErrorKey(e, ERRORS)}`));
      setSaving(false);
    }
  };

  return (
    <form
      className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-6"
      onSubmit={(event) => void submit(event)}
    >
      <Field label={t("fromTown")}>
        <input
          className={fieldClass}
          maxLength={80}
          minLength={2}
          name="from"
          required
        />
      </Field>
      <Field label={t("toTown")}>
        <input
          className={fieldClass}
          maxLength={80}
          minLength={2}
          name="to"
          required
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label={t("country")}>
          <select
            className={fieldClass}
            defaultValue=""
            name="country"
            required
          >
            <option disabled value="">
              {t("chooseCountry")}
            </option>
            {countryOptions(i18n.resolvedLanguage).map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t("date")}>
        <input
          className={fieldClass}
          max={addMonths(today, 12)}
          min={today}
          name="date"
          required
          type="date"
        />
      </Field>
      <Field hint={t("timeHint")} label={t("time")}>
        <input className={fieldClass} name="time" required type="time" />
      </Field>
      <div className="sm:col-span-2">
        <Field label={t("seats")}>
          <input
            className={fieldClass}
            defaultValue={1}
            max={8}
            min={1}
            name="seats"
            required
            type="number"
          />
        </Field>
      </div>
      <Field label={t("contribution")}>
        <input
          className={fieldClass}
          max={contributionCap(currency)}
          min={0}
          name="contribution"
          step="0.01"
          type="number"
        />
      </Field>
      <Field label={t("currency")}>
        <select
          className={fieldClass}
          onChange={(event) => setCurrency(event.target.value)}
          value={currency}
        >
          {getAllCurrencies().map(({ code }) => (
            <option key={code} value={code}>
              {code} – {currencyNames.of(code)}
            </option>
          ))}
        </select>
      </Field>
      <p className="text-muted-foreground text-sm sm:col-span-2">
        {t("contributionHint")}
      </p>
      <div className="sm:col-span-2">
        <Field hint={t("noteHint")} label={t("note")}>
          <textarea
            className={fieldClass}
            maxLength={500}
            name="note"
            rows={3}
          />
        </Field>
      </div>
      {error && (
        <p className="text-danger text-sm sm:col-span-2" role="alert">
          {error}
        </p>
      )}
      <div className="sm:col-span-2">
        <Button loading={saving} type="submit">
          {t("publish")}
        </Button>
      </div>
    </form>
  );
}

const RideNewPage: React.FC = () => {
  const { t } = useTranslation("rides");
  const { currentUser, isSessionReady } = useAuth();

  let content = (
    <div className="flex justify-center py-12">
      <LoadingSpinner size="lg" />
    </div>
  );
  if (isSessionReady) {
    content = currentUser ? (
      <RideForm userId={currentUser.id} />
    ) : (
      <SignInNotice
        button={t("signIn")}
        next="/rides/new"
        text={t("signedOut")}
      />
    );
  }

  return (
    <PageLayout title={t("offer")}>
      <SEOHead description={t("subtitle")} noIndex title={t("offer")} />
      <div className="mx-auto max-w-2xl space-y-6">
        <SafetyNote>{t("safety")}</SafetyNote>
        {content}
      </div>
    </PageLayout>
  );
};

export default RideNewPage;
