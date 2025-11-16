import { Link } from '@tanstack/react-router';
import type { TravelPlan } from '@/types/travel';
import { Badge } from '../ui/badge';
import { MapPin, Calendar, Eye, EyeOff, Users, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface TravelPlanCardProps {
  plan: TravelPlan;
  showActions?: boolean;
  variant?: 'default' | 'shared';
}

export function TravelPlanCard({
  plan,
  showActions = false,
  variant = 'default',
}: TravelPlanCardProps) {
  const { t } = useTranslation();

  const formatDate = (dateString?: string | null) => {
    if (!dateString) {
      return '—';
    }
    return new Date(dateString).toLocaleDateString();
  };

  const getDuration = (startDate?: string | null, endDate?: string | null) => {
    if (!startDate || !endDate) {
      return '—';
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays} ${t('travel.days', 'days')}`;
  };

  const cardClasses =
    variant === 'shared'
      ? 'group cursor-pointer rounded-xl border border-blue-200 bg-blue-50 p-4 shadow-sm transition-all hover:border-blue-300 hover:shadow-md'
      : 'group cursor-pointer rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-primary-200 hover:shadow-md';

  return (
    <Link
      to="/travel/$planId"
      params={{ planId: plan.id }}
      className={cardClasses}
    >
      {variant === 'shared' && (
        <div className="mb-2 flex items-center gap-2">
          <Users className="h-4 w-4 text-blue-600" />
          <Badge className="bg-blue-100 text-blue-700 text-xs">
            {t('travel.shared.badge', 'Shared')}
          </Badge>
        </div>
      )}

      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <h3 className="line-clamp-2 font-semibold text-gray-900">
          {plan.title}
        </h3>
        <div className="flex items-center gap-1 text-gray-400">
          {plan.visibility === 'PUBLIC' ? (
            <Eye className="h-4 w-4" />
          ) : (
            <EyeOff className="h-4 w-4" />
          )}
        </div>
      </div>

      {/* Destinations */}
      {plan.destinations && plan.destinations.length > 0 && (
        <div className="mb-3 flex items-center gap-2 text-gray-600 text-sm">
          <MapPin className="h-4 w-4 text-gray-400" />
          <span className="line-clamp-1">
            {plan.destinations.join(' • ')}
          </span>
        </div>
      )}

      {/* Dates and Duration */}
      <div className="mb-3 space-y-1 text-gray-600 text-sm">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span>
            {formatDate(plan.start_date)} - {formatDate(plan.end_date)}
          </span>
        </div>
        <div className="ml-6 text-gray-500 text-xs">
          {t('travel.duration', 'Duration')}:{' '}
          {getDuration(plan.start_date, plan.end_date)}
        </div>
      </div>

      {/* Notes Preview */}
      {plan.notes && (
        <p className="mb-3 line-clamp-2 text-gray-600 text-sm">{plan.notes}</p>
      )}

      {/* Footer */}
      <div className="mt-auto flex items-center justify-between text-gray-500 text-xs">
        <div className="flex items-center gap-1">
          <Users className="h-3 w-3" />
          <span>
            {plan.participant_ids ? plan.participant_ids.length + 1 : 1}{' '}
            {t('travel.participants', 'participants')}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Globe className="h-3 w-3" />
          <span>
            {plan.visibility === 'PUBLIC'
              ? t('travel.public', 'Public')
              : t('travel.private', 'Private')}
          </span>
        </div>
      </div>
    </Link>
  );
}

