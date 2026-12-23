import { useTranslation } from "react-i18next";
import type { Region } from "./regions";

const SIDES = [
  { side: "seller", questions: ["report", "certificate", "papers"] },
  { side: "buyer", questions: ["register", "check", "drive"] },
] as const;

const LINK = "break-words text-primary-700 underline";

/** Checked facts where we have them, otherwise what to ask the authority. */
export const RegionSteps: React.FC<{ region: Region }> = ({ region }) => {
  const { t, i18n } = useTranslation("carsale");
  const date = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(i18n.resolvedLanguage);

  return (
    <div className="space-y-4">
      {region.facts.length === 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900 text-sm">
          {t("steps.unchecked")}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {SIDES.map(({ side, questions }) => {
          const facts = region.facts.filter((fact) => fact.side === side);
          return (
            <section key={side}>
              <h3 className="font-semibold text-lg text-slate-900">
                {t(`steps.${side}Title`)}
              </h3>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-slate-700 text-sm">
                {facts.length > 0
                  ? facts.map((fact) => (
                      <li key={fact.key}>
                        {t(`fact.${fact.key}`, { ...fact.params })}
                        <span className="block text-slate-600 text-xs">
                          <a
                            className={LINK}
                            href={fact.source}
                            rel="noopener noreferrer"
                            target="_blank"
                          >
                            {fact.source}
                          </a>{" "}
                          · {t("steps.checked", { date: date(fact.checked) })}
                        </span>
                      </li>
                    ))
                  : questions.map((question) => (
                      <li key={question}>{t(`steps.${side}.${question}`)}</li>
                    ))}
              </ul>
            </section>
          );
        })}
      </div>
      <ul>
        {region.authorities.map(({ name, url }) => (
          <li key={url}>
            <a
              className={`${LINK} inline-flex min-h-11 items-center`}
              href={url}
              rel="noopener noreferrer"
              target="_blank"
            >
              {t("steps.authority", { name })}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};
