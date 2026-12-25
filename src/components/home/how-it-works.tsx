import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";
import { CONTACT_CONFIG } from "@/settings/contact-config";

export function HowItWorks() {
  const { t } = useTranslation();
  const steps = [
    {
      title: t("homepage.how.search.title", "Search"),
      text: t(
        "homepage.how.search.text",
        "Filter by country, category and what the job offers. Free, no account needed."
      ),
    },
    {
      title: t("homepage.how.open.title", "Open the original posting"),
      text: t(
        "homepage.how.open.text",
        "Most jobs are collected from other job sites. We link to where each one was published."
      ),
    },
    {
      title: t("homepage.how.apply.title", "Apply directly"),
      text: t(
        "homepage.how.apply.text",
        "You apply on that site, to the employer or recruiter. Jobs posted by members need a free account."
      ),
    },
  ];

  return (
    <section
      aria-labelledby="home-how"
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6"
    >
      <SectionHeading
        accent={t("homepage.how.titleAccent", "works")}
        id="home-how"
        title={t("homepage.how.title", "How it")}
      />
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li
            className="rounded-2xl border border-border bg-card p-5 shadow-sm"
            key={step.title}
          >
            <h3 className="font-semibold text-foreground">
              {index + 1}. {step.title}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-center text-muted-foreground text-sm">
        {t(
          "homepage.how.who",
          "Backpacker Portal is run by {{name}} (company ID {{id}}), Czech Republic.",
          {
            name: CONTACT_CONFIG.company.legalName,
            id: CONTACT_CONFIG.company.registrationNumber,
          }
        )}{" "}
        <Link
          className="font-medium text-primary underline underline-offset-2"
          to="/info/about"
        >
          {t("footer.about.aboutUs", "About Us")}
        </Link>
      </p>
    </section>
  );
}
