import { Link } from "@tanstack/react-router";
import { Bot } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Bring your own assistant: what it is good for; the details are on /ai. */
export function HomeAssistant() {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="home-assistant"
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6"
    >
      <div className="rounded-2xl border border-primary-line bg-primary-soft p-5 sm:p-8">
        <h2
          className="flex items-center gap-3 font-bold text-2xl text-foreground"
          id="home-assistant"
        >
          <Bot aria-hidden="true" className="size-7 shrink-0 text-primary" />
          {t("homepage.ai.title")}
        </h2>
        <p className="mt-3 max-w-3xl text-foreground">
          {t("homepage.ai.text")}
        </p>
        <p className="mt-4 max-w-3xl rounded-xl bg-card p-4 text-foreground">
          {t("homepage.ai.example")}
        </p>
        <p className="mt-4 max-w-3xl text-foreground text-sm">
          {t("homepage.ai.note")}
        </p>
        <Link
          className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-2"
          to="/ai"
        >
          {t("homepage.ai.link")}
        </Link>
      </div>
    </section>
  );
}
