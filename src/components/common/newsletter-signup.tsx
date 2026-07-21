import { CheckCircle2, Mail } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { analyticsService } from "@/services/analytics/analytics-service";
import {
  subscribeToNewsletter,
  type SubscribeResult,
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
    if (result === "subscribed") {
      analyticsService.trackEvent("newsletter_signup", { source: "footer" });
    }
    setStatus(result);
  };

  const done = status === "subscribed" || status === "already";

  return (
    <section className="mt-12 border-gray-800 border-t pt-8">
      <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
        <div className="max-w-md">
          <h3 className="flex items-center gap-2 font-semibold text-lg text-white">
            <Mail className="h-5 w-5 text-primary-400" />
            {t("newsletter.title", "Get travel job alerts")}
          </h3>
          <p className="mt-1 text-gray-400 text-sm">
            {t(
              "newsletter.subtitle",
              "New seasonal & remote jobs and travel tips, straight to your inbox. No spam."
            )}
          </p>
        </div>

        {done ? (
          <p className="flex items-center gap-2 font-medium text-primary-300 text-sm">
            <CheckCircle2 className="h-5 w-5" />
            {status === "already"
              ? t("newsletter.already", "You're already subscribed.")
              : t("newsletter.success", "You're in! Check your inbox. 🎉")}
          </p>
        ) : (
          <form
            className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
            onSubmit={handleSubmit}
          >
            <input
              aria-label={t("newsletter.placeholder", "you@email.com")}
              className="min-w-0 flex-1 rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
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
              className="shrink-0"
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
      {status === "error" && (
        <p className="mt-2 text-red-400 text-xs">
          {t(
            "newsletter.error",
            "Please enter a valid email and try again."
          )}
        </p>
      )}
    </section>
  );
}
