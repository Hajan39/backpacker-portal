import { lazy, Suspense } from 'react';
import Modal from '../ui/modal';

// Lazy load the privacy settings component
const PrivacySettingsComponent = lazy(() => import('./privacy-settings'));

type PrivacySettingsProps = {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
};

// Loading skeleton for privacy settings
const PrivacySettingsSkeleton = () => {
  // Constants for skeleton structure
  const SETTINGS_SECTIONS_COUNT = 4;
  const SETTINGS_ITEMS_PER_SECTION = 3;

  return (
    <div className="animate-pulse space-y-6">
      {/* Header */}
      <div>
        <div className="mb-2 h-6 w-1/3 rounded bg-gray-200" />
        <div className="h-4 w-2/3 rounded bg-gray-200" />
      </div>

      {/* Settings sections */}
      {Array.from({ length: SETTINGS_SECTIONS_COUNT }, (_, i) => (
        <div className="space-y-4" key={`section-${i + 1}`}>
          <div className="h-5 w-1/4 rounded bg-gray-200" />
          <div className="space-y-3">
            {Array.from({ length: SETTINGS_ITEMS_PER_SECTION }, (_, j) => (
              <div
                className="flex items-center justify-between"
                key={`item-${i + 1}-${j + 1}`}
              >
                <div className="h-4 w-1/2 rounded bg-gray-200" />
                <div className="h-6 w-11 rounded-full bg-gray-200" />
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Action buttons */}
      <div className="flex gap-3">
        <div className="h-10 w-24 rounded bg-gray-200" />
        <div className="h-10 w-20 rounded bg-gray-200" />
      </div>
    </div>
  );
};

// Lazy wrapper component
const PrivacySettingsLazy: React.FC<PrivacySettingsProps> = ({
  isOpen,
  onClose,
  className,
}) => {
  return (
    <Modal onClose={onClose} open={isOpen} title="Privacy Settings">
      <Suspense fallback={<PrivacySettingsSkeleton />}>
        <PrivacySettingsComponent
          className={className}
          isOpen={isOpen}
          onClose={onClose}
        />
      </Suspense>
    </Modal>
  );
};

export default PrivacySettingsLazy;
