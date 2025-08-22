import { useTranslation } from 'react-i18next';
import { useAppForm } from '../form-context';

type VehicleListingFormData = {
  price: number;
  currency: string;
};

type VehicleListingFormProps = {
  initialData?: VehicleListingFormData;
  onSubmit: (data: VehicleListingFormData) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  loading?: boolean;
};

const VehicleListingForm: React.FC<VehicleListingFormProps> = ({
  initialData = { price: 0, currency: 'EUR' },
  onSubmit,
  onCancel,
  submitLabel,
  loading = false,
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: initialData,
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  const currencyOptions = [
    { value: 'EUR', label: 'EUR' },
    { value: 'USD', label: 'USD' },
    { value: 'CZK', label: 'CZK' },
    { value: 'GBP', label: 'GBP' },
  ];

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <form.AppField name="price">
          {(field) => (
            <field.TextField
              label={t('vehicles.listModal.price', 'Price')}
              min={0}
              name="price"
              placeholder="0"
              required
              type="number"
            />
          )}
        </form.AppField>
        <form.AppField name="currency">
          {(field) => (
            <field.Select
              label={t('vehicles.listModal.currency', 'Currency (ISO)')}
              name="currency"
              options={currencyOptions}
              required
            />
          )}
        </form.AppField>
      </div>

      <div className="flex justify-end gap-3">
        {onCancel && (
          <form.CancelButton onClick={onCancel}>
            {t('common.cancel', 'Cancel')}
          </form.CancelButton>
        )}
        <form.SubmitButton loading={loading}>
          {loading
            ? t('common.loading', 'Loading...')
            : submitLabel || t('common.save', 'Save')}
        </form.SubmitButton>
      </div>
    </form>
  );
};

export default VehicleListingForm;
