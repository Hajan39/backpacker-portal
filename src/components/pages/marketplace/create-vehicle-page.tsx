import { useAuth } from '@contexts/auth/auth-context';
import CreateVehicleForm from '@forms/vehicles/create-vehicle-form';
import { useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CreateVehiclePageSEO } from '../../seo/seo-wrapper';

const CreateVehiclePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const handleCancel = useCallback(
    () =>
      navigate({
        to: '/marketplace/vehicles',
      }),
    [navigate]
  );
  const handleSuccess = useCallback(
    () =>
      navigate({
        to: '/marketplace/vehicles',
      }),
    [navigate]
  );

  useEffect(() => {
    if (!currentUser) {
      navigate({ to: '/' });
    }
  }, [currentUser, navigate]);

  if (!currentUser) {
    return (
      <CreateVehiclePageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
              <span className="ml-3 text-gray-600">
                {t('common.loading', 'Loading...')}
              </span>
            </div>
          </div>
        </div>
      </CreateVehiclePageSEO>
    );
  }

  return (
    <CreateVehiclePageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <CreateVehicleForm
            onCancel={handleCancel}
            onSuccess={handleSuccess}
          />
        </div>
      </div>
    </CreateVehiclePageSEO>
  );
};

export default CreateVehiclePage;
