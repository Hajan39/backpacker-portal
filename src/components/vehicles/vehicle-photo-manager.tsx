import type React from 'react';
import { useTranslation } from 'react-i18next';

type VehiclePhotoManagerProps = {
  photos: string[];
  mainPhotoIdx: number;
  onMainPhotoChange: (index: number) => void;
  onNewFilesChange: (files: File[]) => void;
};

const VehiclePhotoManager: React.FC<VehiclePhotoManagerProps> = ({
  photos,
  mainPhotoIdx,
  onMainPhotoChange,
  onNewFilesChange,
}) => {
  const { t } = useTranslation();

  return (
    <div>
      <label
        className="mb-1 block font-medium text-primary-800 text-sm"
        htmlFor="vehicle-photos"
      >
        {t('vehicles.form.photos', 'Vehicle photos (max 5)')}
      </label>
      {photos && photos.length > 0 && (
        <div className="mb-3">
          <div className="mb-2 text-primary-700 text-sm">
            {t('vehicles.form.mainPhoto', 'Select main photo')}:
          </div>
          <div className="flex flex-wrap gap-3">
            {photos.map((src, idx) => (
              <button
                className={`relative cursor-pointer rounded-md ring-2 ${
                  mainPhotoIdx === idx ? 'ring-primary-500' : 'ring-transparent'
                }`}
                key={`${src}`}
                onClick={() => onMainPhotoChange(idx)}
                tabIndex={0}
                type="button"
              >
                <img
                  alt={t('vehicles.form.mainPhoto', 'Main photo')}
                  className="h-20 w-28 rounded object-cover"
                  height={80}
                  src={src}
                  width={112}
                />
              </button>
            ))}
          </div>
        </div>
      )}
      <input
        accept="image/*"
        className="block w-full text-gray-600 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary-600 file:px-3 file:py-2 file:text-white hover:file:bg-primary-700"
        id="vehicle-photos"
        multiple
        onChange={(e) => onNewFilesChange(Array.from(e.target.files ?? []))}
        type="file"
      />
    </div>
  );
};

export default VehiclePhotoManager;
