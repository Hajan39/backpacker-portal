import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "./empty-state";

type LoadFailedProps = {
  onRetry: () => void;
  className?: string;
};

/** The server did not answer: not the same as nothing being there. */
export function LoadFailed({ onRetry, className }: LoadFailedProps) {
  const { t } = useTranslation();
  return (
    <div className={className} role="alert">
      <EmptyState
        action={{ label: t("common.retry"), onClick: onRetry }}
        description={t("error.loadFailed")}
        icon={TriangleAlert}
        title={t("error.somethingWentWrong")}
      />
    </div>
  );
}
