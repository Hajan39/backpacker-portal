import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { Fold } from "@/components/forms/fold";
import { SEOHead } from "@/components/seo/seo-head";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCopy } from "@/hooks/use-copy";
import { formatDay } from "@/pages/tools/format";
import { COMMAND, OTHERS, SERVER, TESTED_ON } from "./clients";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="gap-3 p-4 sm:p-6">
      <h2 className="font-semibold text-foreground text-xl">{title}</h2>
      {children}
    </Card>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-foreground">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** Something to paste elsewhere. */
function Copyable({ text, label }: { text: string; label: string }) {
  const { t } = useTranslation("ai");
  const { copied, copy } = useCopy();
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted p-3 sm:flex-row sm:items-center">
      <code className="wrap-anywhere min-w-0 flex-1 text-foreground text-sm">
        {text}
      </code>
      <Button
        aria-label={`${t(copied ? "copied" : "copy")}: ${label}`}
        onClick={() => copy(text)}
        variant="outline"
      >
        <span aria-live="polite">{t(copied ? "copied" : "copy")}</span>
      </Button>
    </div>
  );
}

const PROMPTS = ["jobs", "gear", "guide"];
const TEXTS = ["schedule", "data", "limits", "privacy"];

const AiPage: React.FC = () => {
  const { t, i18n } = useTranslation("ai");
  return (
    <PageLayout description={t("intro")} maxWidth="lg" title={t("title")}>
      <SEOHead description={t("intro")} title={t("title")} />
      <div className="space-y-4 sm:space-y-6">
        <p className="text-foreground">{t("free")}</p>

        <div className="grid gap-6 md:grid-cols-2">
          <Section title={t("can.title")}>
            <List
              items={["jobs", "gear", "guides"].map((k) => t(`can.${k}`))}
            />
          </Section>
          <Section title={t("cannot.title")}>
            <List items={["private", "act"].map((k) => t(`cannot.${k}`))} />
          </Section>
        </div>

        <Section title={t("setup.title")}>
          <p className="font-medium text-foreground">{t("address")}</p>
          <Copyable label={t("address")} text={SERVER} />
          <h3 className="mt-3 font-semibold text-foreground text-lg">
            Claude Code
          </h3>
          <p className="text-sm text-success">
            {t("testedOn", {
              date: formatDay(TESTED_ON, i18n.resolvedLanguage),
            })}
          </p>
          <p className="text-foreground">{t("code")}</p>
          <Copyable label="Claude Code" text={COMMAND} />
          <p className="mt-3 text-foreground">{t("others.intro")}</p>
          <Fold open={false} title={t("others.title")}>
            <ul className="space-y-3 text-foreground">
              {OTHERS.map(({ key, help }) => (
                <li key={key}>
                  {t(key)}{" "}
                  <a
                    className="inline-block py-1 font-medium text-primary underline underline-offset-2"
                    href={help}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {t("conditions")}
                    <span className="sr-only">
                      {" "}
                      ({key === "gemini" ? "Gemini" : "Claude"})
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Fold>
        </Section>

        <Section title={t("prompts.title")}>
          {PROMPTS.map((key) => (
            <Copyable
              key={key}
              label={t(`prompts.${key}`)}
              text={t(`prompts.${key}`)}
            />
          ))}
        </Section>

        {TEXTS.map((key) => (
          <Section key={key} title={t(`${key}.title`)}>
            <p className="text-foreground">{t(`${key}.text`)}</p>
          </Section>
        ))}

        <div className="rounded-xl bg-card">
          <Fold open={false} title={t("trouble.title")}>
            <List
              items={["limit", "empty", "missing"].map((k) =>
                t(`trouble.${k}`)
              )}
            />
          </Fold>
        </div>
      </div>
    </PageLayout>
  );
};

export default AiPage;
