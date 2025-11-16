import { Button } from "@ui/button";
import { Download, Edit3, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

type PrivacySettingsDataActionsProps = {
  loading: boolean;
  onExportData: () => void;
  onRequestData: () => void;
  onDeleteData: () => void;
};

const PrivacySettingsDataActions: React.FC<PrivacySettingsDataActionsProps> = ({
  loading,
  onExportData,
  onRequestData,
  onDeleteData,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <h3 className="font-medium text-lg text-primary-800">
        {t("gdpr.privacySettings.dataActions", "Data Actions")}
      </h3>

      <div className="grid gap-3 md:grid-cols-2">
        <Button
          className="justify-start"
          loading={loading}
          onClick={onExportData}
          variant="outline"
        >
          <Download className="mr-2 h-4 w-4" />
          {t("gdpr.privacySettings.exportData", "Export My Data")}
        </Button>

        <Button
          className="justify-start"
          onClick={onRequestData}
          variant="outline"
        >
          <Edit3 className="mr-2 h-4 w-4" />
          {t("gdpr.privacySettings.requestData", "Request Data Changes")}
        </Button>

        <Button
          className="justify-start text-red-600 hover:text-red-700"
          loading={loading}
          onClick={onDeleteData}
          variant="outline"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          {t("gdpr.privacySettings.deleteData", "Delete My Data")}
        </Button>
      </div>
    </div>
  );
};

export default PrivacySettingsDataActions;
