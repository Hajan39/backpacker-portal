import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ContractBuilder } from "@/components/car-sale/contract-builder";
import { RegionSteps } from "@/components/car-sale/region-steps";
import { REGIONS, type Region } from "@/components/car-sale/regions";
import { PageLayout } from "@/components/common/page-layout";
import { SEOHead } from "@/components/seo/seo-head";
import { Card, CardContent } from "@/components/ui/card";

const CarSalePage: React.FC = () => {
  const { t, i18n } = useTranslation("carsale");
  const prefill = useSearch({ from: "/tools/car-sale" });
  const [regionId, setRegionId] = useState("");
  const region = REGIONS.find(({ id }) => id === regionId);
  const countries = new Intl.DisplayNames([i18n.resolvedLanguage ?? "en"], {
    type: "region",
  });
  const regionName = ({ country, area }: Region) =>
    [countries.of(country), area].filter(Boolean).join(" · ");

  return (
    <PageLayout description={t("subtitle")} maxWidth="lg" title={t("title")}>
      <SEOHead description={t("subtitle")} title={t("title")} />
      <div className="space-y-8">
        <section>
          <h2 className="mb-3 font-semibold text-2xl text-foreground">
            {t("steps.title")}
          </h2>
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="space-y-1">
                <label
                  className="font-medium text-sm"
                  htmlFor="car-sale-region"
                >
                  {t("steps.region")}
                </label>
                <select
                  className="h-11 w-full rounded-md border border-input bg-card px-3"
                  id="car-sale-region"
                  onChange={(e) => setRegionId(e.target.value)}
                  value={regionId}
                >
                  <option value="">{t("steps.choose")}</option>
                  {REGIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {regionName(item)}
                    </option>
                  ))}
                </select>
              </div>
              {region && <RegionSteps region={region} />}
              <p className="text-muted-foreground text-sm">
                {t("steps.outside")}
              </p>
            </CardContent>
          </Card>
        </section>
        <section>
          <h2 className="mb-3 font-semibold text-2xl text-foreground">
            {t("form.title")}
          </h2>
          <ContractBuilder prefill={prefill} />
        </section>
      </div>
    </PageLayout>
  );
};

export default CarSalePage;
