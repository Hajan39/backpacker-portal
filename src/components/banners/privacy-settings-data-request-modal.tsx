import { Button } from "@ui/button";
import Modal from "@ui/modal";
import { useTranslation } from "react-i18next";

type PrivacySettingsDataRequestModalProps = {
  isOpen: boolean;
  onClose: () => void;
  dataRequestType: string;
  dataRequestDescription: string;
  loading: boolean;
  onDataRequestTypeChange: (value: string) => void;
  onDataRequestDescriptionChange: (value: string) => void;
  onSubmit: () => void;
};

const PrivacySettingsDataRequestModal: React.FC<
  PrivacySettingsDataRequestModalProps
> = ({
  isOpen,
  onClose,
  dataRequestType,
  dataRequestDescription,
  loading,
  onDataRequestTypeChange,
  onDataRequestDescriptionChange,
  onSubmit,
}) => {
  const { t } = useTranslation();

  return (
    <Modal
      onClose={onClose}
      open={isOpen}
      title={t("gdpr.dataRequest.title", "Data Request")}
    >
      <div className="space-y-4">
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="data-request-type"
          >
            {t("gdpr.dataRequest.type", "Request Type")}
          </label>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="data-request-type"
            onChange={(e) => onDataRequestTypeChange(e.target.value)}
            value={dataRequestType}
          >
            <option value="">
              {t("gdpr.dataRequest.selectType", "Select request type")}
            </option>
            <option value="data_correction">
              {t("gdpr.dataRequest.correction", "Correct My Data")}
            </option>
            <option value="consent_withdrawal">
              {t("gdpr.dataRequest.withdrawal", "Withdraw Consent")}
            </option>
            <option value="data_portability">
              {t("gdpr.dataRequest.portability", "Data Portability")}
            </option>
          </select>
        </div>

        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="data-request-description"
          >
            {t("gdpr.dataRequest.description", "Description")}
          </label>
          <textarea
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            id="data-request-description"
            onChange={(e) => onDataRequestDescriptionChange(e.target.value)}
            placeholder={t(
              "gdpr.dataRequest.descriptionPlaceholder",
              "Please describe your request..."
            )}
            rows={4}
            value={dataRequestDescription}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button onClick={onClose} variant="outline">
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            disabled={!dataRequestType}
            loading={loading}
            onClick={onSubmit}
          >
            {t("gdpr.dataRequest.submit", "Submit Request")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default PrivacySettingsDataRequestModal;
