import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";

const STAGES = ["before", "on", "back"];

/** What brings a traveller back: before, during and after the stay. */
export function HomeStages() {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="home-stages"
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6"
    >
      <SectionHeading
        accent={t("homepage.value.titleAccent")}
        id="home-stages"
        title={t("homepage.value.title")}
      />
      <dl className="divide-y divide-border rounded-2xl border border-border bg-card px-5 shadow-sm sm:px-6">
        {STAGES.map((stage) => (
          <div className="py-4 sm:flex sm:gap-6" key={stage}>
            <dt className="font-semibold text-foreground sm:w-52 sm:shrink-0">
              {t(`homepage.value.${stage}.title`)}
            </dt>
            <dd className="mt-1 text-muted-foreground sm:mt-0">
              {t(`homepage.value.${stage}.text`)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
