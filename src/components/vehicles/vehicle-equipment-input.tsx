import type React from 'react';
import { useTranslation } from 'react-i18next';

interface VehicleEquipmentInputProps {
  equipment: string[];
  onEquipmentChange: (equipment: string[]) => void;
}

const VehicleEquipmentInput: React.FC<VehicleEquipmentInputProps> = ({
  equipment,
  onEquipmentChange,
}) => {
  const { t } = useTranslation();

  const handleAddEquipment = (value: string) => {
    if (value && !equipment.includes(value)) {
      onEquipmentChange([...equipment, value]);
    }
  };

  const handleRemoveEquipment = (itemToRemove: string) => {
    onEquipmentChange(equipment.filter((item) => item !== itemToRemove));
  };

  return (
    <div>
      <label
        className="mb-1 block font-medium text-primary-800 text-sm"
        htmlFor="equipment"
      >
        {t('vehicles.form.equipment', 'Equipment (confirm with Enter)')}
      </label>
      <input
        className="w-full rounded-md border border-primary-300 px-3 py-2 shadow-sm hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
        id="equipment"
        onKeyPress={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const value = (e.target as HTMLInputElement).value.trim();
            handleAddEquipment(value);
            (e.target as HTMLInputElement).value = '';
          }
        }}
        placeholder={t(
          'vehicles.form.equipmentPlaceholder',
          'e.g. air conditioning, awning, solar panel'
        )}
        type="text"
      />
      {equipment.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {equipment.map((eq) => (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2 py-1 text-primary-800 text-xs"
              key={eq}
            >
              {eq}
              <button
                className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary-200 text-primary-800 hover:bg-primary-300"
                onClick={() => handleRemoveEquipment(eq)}
                type="button"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default VehicleEquipmentInput;
