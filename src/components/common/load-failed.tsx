import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "./empty-state";

type LoadFailedProps = {
  onRetry?: () => void;
  /** What did not load. A general sentence without it. */
  text?: string;
  className?: string;
};

/** The server did not answer: not the same as nothing being there. */
export function LoadFailed({ onRetry, text, className }: LoadFailedProps) {
  const { t } = useTranslation();
  return (
    <div className={className} role="alert">
      <EmptyState
        action={onRetry && { label: t("common.retry"), onClick: onRetry }}
        description={text ?? t("error.loadFailed")}
        icon={TriangleAlert}
        title={t("error.somethingWentWrong")}
      />
    </div>
  );
}
