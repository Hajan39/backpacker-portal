import { useTranslation } from "react-i18next";
import { QUESTIONS, type Region, type Side } from "./regions";

const LINK = "break-all text-primary-700 underline";
const SIDES: Side[] = ["seller", "buyer"];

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
        {SIDES.map((side) => {
          const facts = region.facts.filter((fact) => fact.side === side);
          const open = QUESTIONS[side].filter(
            (question) => !facts.some((fact) => fact.answers === question)
          );
          return (
            <section className="min-w-0" key={side}>
              <h3 className="font-semibold text-lg text-slate-900">
                {t(`steps.${side}Title`)}
              </h3>
              {facts.length > 0 && (
                <ul className="mt-2 list-disc space-y-2 pl-5 text-slate-700 text-sm">
                  {facts.map((fact) => (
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
                  ))}
                </ul>
              )}
              {facts.length > 0 && open.length > 0 && (
                <p className="mt-3 font-medium text-slate-900 text-sm">
                  {t("steps.open")}
                </p>
              )}
              <ul className="mt-2 list-disc space-y-2 pl-5 text-slate-700 text-sm">
                {open.map((question) => (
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
