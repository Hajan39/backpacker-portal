import { useAuth } from '@contexts/auth/auth-context';
import { TravelService } from '@services/travel/travel-service';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  Calendar,
  Edit,
  Eye,
  EyeOff,
  MapPin,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { TravelPlan } from '@/types/travel';
import { MyTravelPlansPageSEO } from '../../seo/seo-wrapper';

const MyTravelPlansPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const {
    data: plans = [],
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery<TravelPlan[], Error>({
    queryKey: ['my-travel-plans', currentUser?.id],
    queryFn: () => TravelService.getMyPlans(currentUser!),
    enabled: !!currentUser,
  });

  useEffect(() => {
    if (!currentUser) {
      navigate({ to: '/' });
    }
  }, [currentUser, navigate]);

  const formatDate = (dateString?: string) => {
    if (!dateString) {
      return '—';
    }
    return new Date(dateString).toLocaleDateString();
  };

  const handleDeletePlan = async (planId: string) => {
    if (
      !confirm(
        t(
          'travel.delete.confirm',
          'Are you sure you want to delete this travel plan?'
        )
      )
    ) {
      return;
    }

    try {
      await TravelService.deletePlan(planId, currentUser);
      setPlans((prev) => prev.filter((plan) => plan.id !== planId));
    } catch (error) {
      console.error('Failed to delete travel plan:', error);
      alert(
        t(
          'travel.delete.error',
          'Failed to delete travel plan. Please try again.'
        )
      );
    }
  };

  if (loading) {
    return (
      <MyTravelPlansPageSEO>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
              <span className="ml-3 text-gray-600">
                {t('common.loading', 'Loading...')}
              </span>
            </div>
          </div>
        </div>
      </MyTravelPlansPageSEO>
    );
  }

  return (
    <MyTravelPlansPageSEO>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="font-semibold text-2xl">
              {t('travel.my.title', 'My Travel Plans')}
            </h1>
            <Link
              className="inline-flex items-center rounded-md bg-primary-600 px-4 py-2 text-white hover:bg-primary-700"
              to="/travel"
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('travel.actions.create', 'Create Plan')}
            </Link>
          </div>
          {isError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 text-sm">
              {(error as Error)?.message || t('common.error', 'Something went wrong')}
              <button className="ml-3 underline" onClick={() => refetch()} type="button">
                {t('common.retry', 'Retry')}
              </button>
            </div>
          )}

          {plans.length === 0 ? (
            <div className="rounded-lg border bg-white p-8 text-center text-gray-600">
              {t('travel.my.empty', "You don't have any travel plans yet.")}
              <div className="mt-4">
                <Link
                  className="text-primary-600 hover:text-primary-700"
                  to="/travel"
                >
                  {t('travel.my.createFirst', 'Create your first travel plan')}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {plans.map((plan: TravelPlan) => (
                <div
                  className="group relative rounded-xl border bg-white p-4 shadow-sm transition-all hover:shadow-md"
                  key={plan.id}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {plan.visibility === 'PUBLIC' ? (
                        <Eye className="h-4 w-4 text-green-600" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-gray-600" />
                      )}
                      <span
                        className={`font-medium text-xs ${plan.visibility === 'PUBLIC'
                            ? 'text-green-600'
                            : 'text-gray-600'
                          }`}
                      >
                        {plan.visibility === 'PUBLIC'
                          ? t('travel.visibility.public', 'Public')
                          : t('travel.visibility.private', 'Private')}
                      </span>
                    </div>
                    <div className="flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                      <Link
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        params={{ planId: plan.id }}
                        title={t('travel.actions.edit', 'Edit plan')}
                        to="/travel/$planId/edit"
                      >
                        <Edit className="h-4 w-4" />
                      </Link>
                      <button
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                        onClick={() => handleDeletePlan(plan.id)}
                        title={t('travel.actions.delete', 'Delete plan')}
                        type="button"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mb-2 line-clamp-2 font-semibold text-gray-900">
                    {plan.title}
                  </h3>

                  {plan.destinations && plan.destinations.length > 0 && (
                    <div className="mb-2 flex items-center gap-2 text-gray-600 text-sm">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <span className="line-clamp-1">
                        {plan.destinations?.join(' • ')}
                      </span>
                    </div>
                  )}

                  <div className="mb-2 flex items-center gap-2 text-gray-600 text-sm">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span>
                      {formatDate(plan.start_date ?? '')} - {formatDate(plan.end_date ?? '')}
                    </span>
                  </div>

                  {plan.participant_ids && plan.participant_ids.length > 0 && (
                    <div className="mb-2 flex items-center gap-2 text-gray-600 text-sm">
                      <Users className="h-4 w-4 text-gray-400" />
                      <span>
                        {plan.participant_ids.length}{' '}
                        {t('travel.participants', 'participants')}
                      </span>
                    </div>
                  )}

                  <div className="mt-4">
                    <button
                      className="w-full rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 font-medium text-primary-700 text-sm hover:bg-primary-100"
                      onClick={() =>
                        navigate({
                          to: '/travel/$planId',
                          params: { planId: plan.id },
                        })
                      }
                      type="button"
                    >
                      {t('travel.actions.view', 'View Details')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </MyTravelPlansPageSEO>
  );
};

export default MyTravelPlansPage;
