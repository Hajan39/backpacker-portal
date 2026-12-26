import { Link } from "@tanstack/react-router";
import { Bot } from "lucide-react";
import { useTranslation } from "react-i18next";

/** One line for people who already use an assistant; the rest is on /ai. */
export function AssistantTeaser() {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="home-ai"
      className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
        <h2 className="font-semibold text-lg" id="home-ai">
          <Link
            className="inline-flex min-h-11 items-center gap-2 text-foreground hover:text-primary hover:underline"
            to="/ai"
          >
            <Bot aria-hidden="true" className="size-5 shrink-0 text-primary" />
            {t("homepage.ai.title")}
          </Link>
        </h2>
        <p className="text-muted-foreground text-sm">{t("homepage.ai.text")}</p>
      </div>
    </section>
  );
}
