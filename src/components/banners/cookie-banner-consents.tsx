import { useTranslation } from "react-i18next";
import ConsentCheckbox from "@/components/common/consent-checkbox";
import type { ConsentType } from "@/types/gdpr";

type CookieBannerConsentsProps = {
  consents: Record<ConsentType, boolean>;
  failedConsents: string[];
  onConsentChange: (consentType: ConsentType, value: boolean) => void;
  getConsentDescription: (consentType: ConsentType) => string;
};

const CookieBannerConsents: React.FC<CookieBannerConsentsProps> = ({
  consents,
  failedConsents,
  onConsentChange,
  getConsentDescription,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      {Object.entries(consents).map(([type, granted]) => {
        const consentType = type as ConsentType;
        const isEssential = consentType === "essential";
        const hasFailed = failedConsents.includes(consentType);

        return (
          <ConsentCheckbox
            checked={granted}
            description={getConsentDescription(consentType)}
            disabled={isEssential}
            errorMessage={
              hasFailed
                ? t(
                    "gdpr.consent.failed",
                    "Failed to save - will retry automatically"
                  )
                : undefined
            }
            hasError={hasFailed}
            id={`consent-${consentType}`}
            key={consentType}
            onChange={(checked) => onConsentChange(consentType, checked)}
            title={t(
              `gdpr.consent.${consentType}.title`,
              consentType.replace(/_/g, " ")
            )}
          />
        );
      })}
    </div>
  );
};

export default CookieBannerConsents;
