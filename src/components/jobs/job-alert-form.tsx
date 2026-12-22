import { Link } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import { CheckCircle2, Mail } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { FIELD_CLASS } from "@/components/jobs/job-filters";
import { categoryLabel, perkLabel } from "@/components/jobs/labels";
import { analyticsService } from "@/services/analytics/analytics-service";
import {
  type SubscribeResult,
  subscribeToNewsletter,
} from "@/services/newsletter/newsletter-service";
import { countryName } from "@/utils/job-format";
import type { JobSearch } from "@/utils/job-search";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "loading" | "invalid" | SubscribeResult;

/** The filters in words, so people see what they are signing up for. */
function describe(t: TFunction, search: JobSearch, locale: string): string {
  return [
    search.category && categoryLabel(t, search.category),
    search.country && countryName(search.country, locale),
    search.location,
    search.q && `“${search.q}”`,
    ...(search.perks ?? []).map((perk) => perkLabel(t, perk)),
  ]
    .filter(Boolean)
    .join(" · ");
}

function doneMessage(
  t: TFunction,
  status: SubscribeResult,
  filtered: boolean
): string {
  if (status === "already") {
    return filtered
      ? t(
          "jobs.alert.updated",
          "This address already gets the weekly email. To change its filters, unsubscribe using the link in the email and sign up again here."
        )
      : t("jobs.alert.already", "This address is already subscribed.");
  }
  if (status === "subscribed_unfiltered") {
    return t(
      "jobs.alert.successUnfiltered",
      "You're subscribed. Filtering isn't available yet, so the weekly email will include all new jobs."
    );
  }
  return t("jobs.alert.success", "You're subscribed. We email once a week.");
}

export function JobAlertForm({ search }: { search: JobSearch }) {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const id = useId();
  const what = describe(t, search, i18n.language);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setStatus("invalid");
      return;
    }
    setStatus("loading");
    // Contract length is not something the weekly email can filter on.
    const { duration: _duration, ...filters } = search;
    const result = await subscribeToNewsletter(email, "jobs-search", filters);
    if (result === "subscribed" || result === "subscribed_unfiltered") {
      analyticsService.trackEvent("newsletter_signup", {
        source: "jobs-search",
      });
    }
    setStatus(result);
  };

  const done =
    status === "subscribed" ||
    status === "subscribed_unfiltered" ||
    status === "already";

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-2xl border border-primary-200 bg-primary-50 p-4 sm:p-5"
      data-testid="job-alert"
    >
      <h2
        className="flex items-center gap-2 font-semibold text-base text-slate-900"
        id={`${id}-title`}
      >
        <Mail aria-hidden="true" className="size-5 text-primary-800" />
        {t("jobs.alert.title", "Email me jobs like these")}
      </h2>
      <p className="mt-1 break-words text-slate-700 text-sm">
        {what
          ? t("jobs.alert.summary", "Weekly email: new jobs — {{what}}", {
              what,
            })
          : t("jobs.alert.summaryAll", "Weekly email: all new jobs")}
      </p>
      {search.duration && (
        <p className="mt-1 text-slate-600 text-xs">
          {t(
            "jobs.alert.noDuration",
            "The contract length filter does not apply to the email."
          )}
        </p>
      )}

      {done ? (
        <output className="mt-3 flex items-start gap-2 font-medium text-green-800 text-sm">
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
          {doneMessage(t, status, Boolean(what))}
        </output>
      ) : (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          noValidate
          onSubmit={handleSubmit}
        >
          <label className="sr-only" htmlFor={`${id}-email`}>
            {t("jobs.alert.email", "Your email")}
          </label>
          <input
            aria-invalid={status === "invalid"}
            autoComplete="email"
            className={FIELD_CLASS}
            id={`${id}-email`}
            onChange={(event) => {
              setEmail(event.target.value);
              setStatus("idle");
            }}
            placeholder={t("newsletter.placeholder", "you@email.com")}
            type="email"
            value={email}
          />
          <button
            className="min-h-11 shrink-0 rounded-xl bg-primary-900 px-5 font-semibold text-sm text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:opacity-60"
            disabled={status === "loading"}
            type="submit"
          >
            {t("jobs.alert.submit", "Email me")}
          </button>
        </form>
      )}

      {(status === "invalid" || status === "error") && (
        <p className="mt-2 text-red-700 text-sm" role="alert">
          {status === "invalid"
            ? t("jobs.alert.invalid", "Enter a valid email address.")
            : t("jobs.alert.error", "That didn't work. Please try again.")}
        </p>
      )}
      {!done && (
        <p className="mt-2 text-slate-600 text-xs">
          {t(
            "jobs.alert.consent",
            "By signing up you agree to receive this weekly email. You can unsubscribe at any time."
          )}{" "}
          <Link
            className="font-medium text-primary-800 underline underline-offset-2"
            to="/legal/privacy-policy"
          >
            {t("jobs.alert.privacy", "Privacy policy")}
          </Link>
        </p>
      )}
    </section>
  );
}
