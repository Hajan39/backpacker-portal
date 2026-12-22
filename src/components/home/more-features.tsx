import { Link } from "@tanstack/react-router";
import { ArrowRight, Map as MapIcon, Package } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "@/components/home/section-heading";

export function MoreFeatures() {
  const { t } = useTranslation();

  const features = [
    {
      to: "/marketplace/listings" as const,
      Icon: Package,
      title: t("homepage.more.marketplace.title", "Marketplace"),
      description: t(
        "homepage.more.marketplace.description",
        "Buy or sell vans, camping gear and other travel equipment."
      ),
    },
    {
      to: "/travel" as const,
      Icon: MapIcon,
      title: t("homepage.more.travel.title", "Travel plans"),
      description: t(
        "homepage.more.travel.description",
        "Sketch out your route and share it with other travellers."
      ),
    },
  ];

  return (
    <section
      aria-labelledby="home-more"
      className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12"
    >
      <SectionHeading
        accent={t("homepage.more.titleAccent", "the road")}
        id="home-more"
        title={t("homepage.more.title", "Also for")}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {features.map(({ to, Icon, title, description }) => (
          <Link
            className="group hover:-translate-y-0.5 flex items-start gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition duration-200 hover:border-primary-200 hover:shadow-lg"
            key={to}
            to={to}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-900">
              <Icon aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-slate-900">
                {title}
              </span>
              <span className="mt-1 block text-slate-600 text-sm">
                {description}
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
