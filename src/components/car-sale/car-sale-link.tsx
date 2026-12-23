import { Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import type { Prefill } from "./contract";

const Inner: React.FC<{ prefill: Prefill }> = ({ prefill }) => {
  const { t } = useTranslation("carsale");
  return (
    <Link
      className="mt-3 inline-flex min-h-11 items-center gap-2 text-primary-700 text-sm underline"
      search={prefill}
      to="/tools/car-sale"
    >
      <FileText aria-hidden className="size-4 shrink-0" />
      {t("link")}
    </Link>
  );
};

/** Its own boundary: loading these texts must not blank the listing. */
export const CarSaleLink: React.FC<{ prefill: Prefill }> = ({ prefill }) => (
  <Suspense fallback={null}>
    <Inner prefill={prefill} />
  </Suspense>
);
