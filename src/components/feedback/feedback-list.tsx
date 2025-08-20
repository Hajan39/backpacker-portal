import { formatDistanceToNow } from 'date-fns';
import {
  Bug,
  ChevronDown,
  ChevronUp,
  Filter,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Star,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { useToast } from '../../contexts/toast/toast-context';
import { feedbackService } from '../../services/feedback/feedback-service';
import type {
  Feedback,
  FeedbackCategory,
  FeedbackFilters,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
} from '../../types/feedback';
import { Button, FormInput, SkeletonCard } from '../ui';

type FeedbackListProps = {
  onFeedbackClick?: (feedback: Feedback) => void;
  onNewFeedback?: () => void;
};

const FeedbackList: React.FC<FeedbackListProps> = ({
  onFeedbackClick,
  onNewFeedback,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess, showError } = useToast();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FeedbackFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const loadFeedbacks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await feedbackService.getFeedbackList(filters);
      setFeedbacks(data);
    } catch (err: unknown) {
      showError(
        t('feedback.loadError', 'Failed to load feedback'),
        err instanceof Error
          ? err.message
          : t('common.tryAgain', 'Please try again')
      );
    } finally {
      setLoading(false);
    }
  }, [filters, showError, t]);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      await loadFeedbacks();
      return;
    }

    setLoading(true);
    try {
      const results = await feedbackService.searchFeedback(searchTerm, filters);
      setFeedbacks(results);
    } catch (err: unknown) {
      showError(
        t('feedback.searchError', 'Search failed'),
        err instanceof Error
          ? err.message
          : t('common.tryAgain', 'Please try again')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVote = useCallback(
    async (feedbackId: string, isUpvote: boolean) => {
      if (!currentUser) {
        showError(
          t('auth.required', 'Authentication required'),
          t('feedback.voteAuthRequired', 'Please sign in to vote')
        );
        return;
      }

      try {
        if (isUpvote) {
          await feedbackService.upvoteFeedback(feedbackId);
        } else {
          await feedbackService.downvoteFeedback(feedbackId);
        }

        // Update local state
        setFeedbacks((prev) =>
          prev.map((f) => {
            if (f.id === feedbackId) {
              return {
                ...f,
                upvotes: isUpvote ? f.upvotes + 1 : f.upvotes,
                downvotes: isUpvote ? f.downvotes : f.downvotes + 1,
              };
            }
            return f;
          })
        );

        showSuccess(
          t('feedback.voteSuccess', 'Vote recorded!'),
          t('feedback.voteSuccessMessage', 'Thank you for your feedback!')
        );
      } catch (err: unknown) {
        showError(
          t('feedback.voteError', 'Vote failed'),
          err instanceof Error
            ? err.message
            : t('common.tryAgain', 'Please try again')
        );
      }
    },
    [currentUser, showError, showSuccess, t]
  );

  const getTypeIcon = useCallback((type: FeedbackType) => {
    switch (type) {
      case 'bug':
        return <Bug className="h-4 w-4" />;
      case 'feature':
        return <Plus className="h-4 w-4" />;
      case 'improvement':
        return <Star className="h-4 w-4" />;
      case 'question':
        return <MessageSquare className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  }, []);

  const getTypeLabel = useCallback(
    (type: FeedbackType) => {
      switch (type) {
        case 'bug':
          return t('feedback.types.bug', 'Bug Report');
        case 'feature':
          return t('feedback.types.feature', 'Feature Request');
        case 'improvement':
          return t('feedback.types.improvement', 'Improvement');
        case 'question':
          return t('feedback.types.question', 'Question');
        default:
          return t('feedback.types.other', 'Other');
      }
    },
    [t]
  );

  const getPriorityColor = useCallback((priority: FeedbackPriority) => {
    switch (priority) {
      case 'low':
        return 'text-green-600 bg-green-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'high':
        return 'text-orange-600 bg-orange-100';
      case 'critical':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  }, []);

  const getStatusColor = useCallback(
    (status: FeedbackStatus) => {
      switch (status) {
        case 'submitted':
          return 'text-blue-600 bg-blue-100';
        case 'under-review':
          return 'text-purple-600 bg-purple-100';
        case 'planned':
          return 'text-indigo-600 bg-indigo-100';
        case 'in-progress':
          return 'text-orange-600 bg-orange-100';
        case 'testing':
          return 'text-yellow-600 bg-yellow-100';
        case 'completed':
          return 'text-green-600 bg-green-100';
        case 'rejected':
          return 'text-red-600 bg-red-100';
        case 'duplicate':
          return 'text-gray-600 bg-gray-100';
        default:
          return 'text-gray-600 bg-gray-100';
      }
    },
    [t]
  );

  const getStatusLabel = useCallback(
    (status: FeedbackStatus) => {
      switch (status) {
        case 'submitted':
          return t('feedback.status.submitted', 'Submitted');
        case 'under-review':
          return t('feedback.status.under-review', 'Under Review');
        case 'planned':
          return t('feedback.status.planned', 'Planned');
        case 'in-progress':
          return t('feedback.status.in-progress', 'In Progress');
        case 'testing':
          return t('feedback.status.testing', 'Testing');
        case 'completed':
          return t('feedback.status.completed', 'Completed');
        case 'rejected':
          return t('feedback.status.rejected', 'Rejected');
        case 'duplicate':
          return t('feedback.status.duplicate', 'Duplicate');
        default:
          return status;
      }
    },
    [t]
  );

  if (loading && feedbacks.length === 0) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-2xl text-gray-900">
            {t('feedback.communityFeedback', 'Community Feedback')}
          </h2>
          <p className="text-gray-600">
            {t(
              'feedback.communityDescription',
              'Help shape the future of BackpackerPortal'
            )}
          </p>
        </div>
        {onNewFeedback && (
          <Button onClick={onNewFeedback} size="lg">
            <Plus className="mr-2 h-4 w-4" />
            {t('feedback.submitNew', 'Submit New')}
          </Button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex gap-3">
          <div className="flex-1">
            <FormInput
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder={t(
                'feedback.searchPlaceholder',
                'Search feedback...'
              )}
              value={searchTerm}
            />
          </div>
          <Button onClick={handleSearch} variant="outline">
            <Search className="h-4 w-4" />
          </Button>
          <Button
            onClick={() => setShowFilters(!showFilters)}
            variant="outline"
          >
            <Filter className="mr-2 h-4 w-4" />
            {t('common.filters', 'Filters')}
            {showFilters ? (
              <ChevronUp className="ml-2 h-4 w-4" />
            ) : (
              <ChevronDown className="ml-2 h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <label className="mb-2 block font-medium text-gray-700 text-sm">
                  {t('feedback.type', 'Type')}
                </label>
                <select
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      type: (e.target.value as FeedbackType) || undefined,
                    }))
                  }
                  value={filters.type || ''}
                >
                  <option value="">{t('common.all', 'All')}</option>
                  <option value="bug">
                    {t('feedback.types.bug', 'Bug Report')}
                  </option>
                  <option value="feature">
                    {t('feedback.types.feature', 'Feature Request')}
                  </option>
                  <option value="improvement">
                    {t('feedback.types.improvement', 'Improvement')}
                  </option>
                  <option value="question">
                    {t('feedback.types.question', 'Question')}
                  </option>
                  <option value="other">
                    {t('feedback.types.other', 'Other')}
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700 text-sm">
                  {t('feedback.category', 'Category')}
                </label>
                <select
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      category:
                        (e.target.value as FeedbackCategory) || undefined,
                    }))
                  }
                  value={filters.category || ''}
                >
                  <option value="">{t('common.all', 'All')}</option>
                  <option value="ui-ux">
                    {t('feedback.categories.ui-ux', 'UI/UX')}
                  </option>
                  <option value="performance">
                    {t('feedback.categories.performance', 'Performance')}
                  </option>
                  <option value="functionality">
                    {t('feedback.categories.functionality', 'Functionality')}
                  </option>
                  <option value="mobile">
                    {t('feedback.categories.mobile', 'Mobile')}
                  </option>
                  <option value="accessibility">
                    {t('feedback.categories.accessibility', 'Accessibility')}
                  </option>
                  <option value="internationalization">
                    {t(
                      'feedback.categories.internationalization',
                      'Internationalization'
                    )}
                  </option>
                  <option value="security">
                    {t('feedback.categories.security', 'Security')}
                  </option>
                  <option value="documentation">
                    {t('feedback.categories.documentation', 'Documentation')}
                  </option>
                  <option value="other">
                    {t('feedback.categories.other', 'Other')}
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700 text-sm">
                  {t('feedback.priority', 'Priority')}
                </label>
                <select
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      priority:
                        (e.target.value as FeedbackPriority) || undefined,
                    }))
                  }
                  value={filters.priority || ''}
                >
                  <option value="">{t('common.all', 'All')}</option>
                  <option value="low">
                    {t('feedback.priorities.low', 'Low')}
                  </option>
                  <option value="medium">
                    {t('feedback.priorities.medium', 'Medium')}
                  </option>
                  <option value="high">
                    {t('feedback.priorities.high', 'High')}
                  </option>
                  <option value="critical">
                    {t('feedback.priorities.critical', 'Critical')}
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700 text-sm">
                  {t('feedback.status', 'Status')}
                </label>
                <select
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      status: (e.target.value as FeedbackStatus) || undefined,
                    }))
                  }
                  value={filters.status || ''}
                >
                  <option value="">{t('common.all', 'All')}</option>
                  <option value="submitted">
                    {t('feedback.status.submitted', 'Submitted')}
                  </option>
                  <option value="under-review">
                    {t('feedback.status.under-review', 'Under Review')}
                  </option>
                  <option value="planned">
                    {t('feedback.status.planned', 'Planned')}
                  </option>
                  <option value="in-progress">
                    {t('feedback.status.in-progress', 'In Progress')}
                  </option>
                  <option value="testing">
                    {t('feedback.status.testing', 'Testing')}
                  </option>
                  <option value="completed">
                    {t('feedback.status.completed', 'Completed')}
                  </option>
                  <option value="rejected">
                    {t('feedback.status.rejected', 'Rejected')}
                  </option>
                  <option value="duplicate">
                    {t('feedback.status.duplicate', 'Duplicate')}
                  </option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => setFilters({})}
                size="sm"
                variant="outline"
              >
                {t('common.clearFilters', 'Clear Filters')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Feedback List */}
      <div className="space-y-4">
        {feedbacks.length === 0 ? (
          <div className="py-12 text-center">
            <MessageSquare className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 font-medium text-gray-900 text-sm">
              {t('feedback.noFeedback', 'No feedback found')}
            </h3>
            <p className="mt-1 text-gray-500 text-sm">
              {t(
                'feedback.noFeedbackDescription',
                'Try adjusting your search or filters'
              )}
            </p>
          </div>
        ) : (
          feedbacks.map((feedback) => (
            <div
              className="cursor-pointer rounded-lg border border-gray-200 bg-white p-6 transition-shadow hover:shadow-md"
              key={feedback.id}
              onClick={() => onFeedbackClick?.(feedback)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="mb-2 flex items-center gap-3">
                    <div className="flex items-center gap-2 text-gray-600 text-sm">
                      {getTypeIcon(feedback.type)}
                      <span>{getTypeLabel(feedback.type)}</span>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${getPriorityColor(feedback.priority)}`}
                    >
                      {feedback.priority}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${getStatusColor(feedback.status)}`}
                    >
                      {getStatusLabel(feedback.status)}
                    </span>
                  </div>

                  <h3 className="mb-2 font-semibold text-gray-900 text-lg">
                    {feedback.title}
                  </h3>

                  <p className="mb-3 line-clamp-2 text-gray-600">
                    {feedback.description}
                  </p>

                  {feedback.tags && feedback.tags.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {feedback.tags.map((tag) => (
                        <span
                          className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 font-medium text-gray-800 text-xs"
                          key={tag}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-gray-500 text-sm">
                    <div className="flex items-center gap-4">
                      <span>By {feedback.userName || feedback.userEmail}</span>
                      <span>
                        {formatDistanceToNow(feedback.createdAt, {
                          addSuffix: true,
                        })}
                      </span>
                      {feedback.comments.length > 0 && (
                        <span className="flex items-center gap-1">
                          <MessageSquare className="h-4 w-4" />
                          {feedback.comments.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Voting */}
                <div className="ml-4 flex flex-col items-center gap-2">
                  <button
                    className="flex flex-col items-center rounded-lg p-2 transition-colors hover:bg-gray-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleVote(feedback.id, true);
                    }}
                  >
                    <ThumbsUp className="h-5 w-5 text-gray-600" />
                    <span className="font-medium text-gray-900 text-sm">
                      {feedback.upvotes}
                    </span>
                  </button>
                  <button
                    className="flex flex-col items-center rounded-lg p-2 transition-colors hover:bg-gray-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleVote(feedback.id, false);
                    }}
                  >
                    <ThumbsDown className="h-5 w-5 text-gray-600" />
                    <span className="font-medium text-gray-900 text-sm">
                      {feedback.downvotes}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default FeedbackList;
