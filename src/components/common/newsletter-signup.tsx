import { CheckCircle2, Mail } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { Button } from "@/components/ui/button";
import { analyticsService } from "@/services/analytics/analytics-service";
import {
  type SubscribeResult,
  subscribeToNewsletter,
} from "@/services/newsletter/newsletter-service";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "loading" | SubscribeResult;

/**
 * Email capture for job alerts / newsletter. Renders in the (dark) footer and
 * works for anonymous visitors — a lead-gen surface for re-engagement.
 */
export function NewsletterSignup() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    const result = await subscribeToNewsletter(email, "footer");
    if (result === "subscribed" || result === "confirm") {
      analyticsService.trackEvent("newsletter_signup", { source: "footer" });
    }
    setStatus(result);
  };

  const done =
    status === "subscribed" || status === "confirm" || status === "already";

  return (
    <section className="md:mt-10 md:border-night-line md:border-t md:pt-8">
      <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <div className="max-w-md">
          <h3 className="flex items-center gap-2 font-semibold text-base text-white">
            <Mail className="h-5 w-5 text-night-primary" />
            {t("newsletter.title", "Get travel job alerts")}
          </h3>
          <p className="mt-1 text-night-muted text-sm">
            {t(
              "newsletter.subtitle",
              "New seasonal & remote jobs and travel tips, straight to your inbox. No spam."
            )}
          </p>
        </div>

        {done ? (
          <p className="flex items-center gap-2 font-medium text-night-primary text-sm">
            <CheckCircle2 className="h-5 w-5" />
            {status === "confirm" && t("newsletter.confirm")}
            {status === "already" &&
              t("newsletter.already", "You're already subscribed.")}
            {status === "subscribed" &&
              t(
                "newsletter.subscribedWeekly",
                "You're subscribed. Job alerts are sent weekly."
              )}
          </p>
        ) : (
          <form className="flex w-full max-w-md gap-2" onSubmit={handleSubmit}>
            <input
              aria-label={t("newsletter.placeholder", "you@email.com")}
              className="h-11 min-w-0 flex-1 rounded-xl border border-night-line bg-night-soft px-3 text-base text-white placeholder:text-night-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring md:text-sm"
              onChange={(e) => {
                setEmail(e.target.value);
                if (status === "error") {
                  setStatus("idle");
                }
              }}
              placeholder={t("newsletter.placeholder", "you@email.com")}
              type="email"
              value={email}
            />
            <Button
              className="h-11 shrink-0 rounded-xl"
              disabled={status === "loading"}
              type="submit"
            >
              {status === "loading"
                ? t("newsletter.loading", "…")
                : t("newsletter.action", "Subscribe")}
            </Button>
          </form>
        )}
      </div>
      {!done && (
        <DataNote className="mt-3 text-night-muted md:text-right">
          {t("jobs.alert.consent")}
        </DataNote>
      )}
      {status === "error" && (
        <p className="mt-2 text-night-accent text-xs">
          {t("newsletter.error", "Please enter a valid email and try again.")}
        </p>
      )}
    </section>
  );
}
