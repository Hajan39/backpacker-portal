import { useAuth } from '@contexts/auth/auth-context';
import { useToast } from '@contexts/toast/toast-context';
import { feedbackService } from '@services/feedback/feedback-service';
import { Bug, MessageSquare, Plus, Settings, Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
} from '@/types/feedback';
import { useAppForm } from '../form-context';

type FeedbackFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

const FeedbackForm: React.FC<FeedbackFormProps> = ({ onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);

  const form = useAppForm({
    defaultValues: {
      type: 'bug' as FeedbackType,
      category: 'ui-ux' as FeedbackCategory,
      priority: 'medium' as FeedbackPriority,
      title: '',
      description: '',
      tags: [] as string[],
    },
    onSubmit: async ({ value }) => {
      if (!currentUser) {
        showError(
          t('auth.required', 'Authentication required'),
          t('feedback.authRequired', 'Please sign in to submit feedback')
        );
        return;
      }

      setLoading(true);
      try {
        await feedbackService.submitFeedback({
          userId: currentUser.uid,
          userEmail: currentUser.email || '',
          userName: currentUser.displayName || undefined,
          status: 'submitted' as FeedbackStatus,
          ...value,
        });

        showSuccess(
          t('feedback.successTitle', 'Feedback submitted!'),
          t(
            'feedback.successMessage',
            'Thank you for helping improve BackpackerPortal!'
          )
        );
        onSuccess?.();
      } catch (err: unknown) {
        showError(
          t('feedback.submitError', 'Failed to submit feedback'),
          err instanceof Error
            ? err.message
            : t('common.tryAgain', 'Please try again')
        );
      } finally {
        setLoading(false);
      }
    },
  });

  const getTypeIcon = (type: FeedbackType) => {
    if (type === 'bug') {
      return <Bug className="h-5 w-5" />;
    }
    if (type === 'feature') {
      return <Star className="h-5 w-5" />;
    }
    if (type === 'improvement') {
      return <Settings className="h-5 w-5" />;
    }
    if (type === 'question') {
      return <MessageSquare className="h-5 w-5" />;
    }
    return <Plus className="h-5 w-5" />;
  };

  const getTypeLabel = (type: FeedbackType) => {
    if (type === 'bug') {
      return t('feedback.types.bug', 'Bug Report');
    }
    if (type === 'feature') {
      return t('feedback.types.feature', 'Feature Request');
    }
    if (type === 'improvement') {
      return t('feedback.types.improvement', 'Improvement');
    }
    if (type === 'question') {
      return t('feedback.types.question', 'Question');
    }
    return t('feedback.types.other', 'Other');
  };

  const getCategoryLabel = (category: FeedbackCategory) => {
    if (category === 'ui-ux') {
      return t('feedback.categories.ui-ux', 'UI/UX');
    }
    if (category === 'performance') {
      return t('feedback.categories.performance', 'Performance');
    }
    if (category === 'functionality') {
      return t('feedback.categories.functionality', 'Functionality');
    }
    if (category === 'mobile') {
      return t('feedback.categories.mobile', 'Mobile');
    }
    if (category === 'accessibility') {
      return t('feedback.categories.accessibility', 'Accessibility');
    }
    if (category === 'internationalization') {
      return t(
        'feedback.categories.internationalization',
        'Internationalization'
      );
    }
    if (category === 'security') {
      return t('feedback.categories.security', 'Security');
    }
    if (category === 'documentation') {
      return t('feedback.categories.documentation', 'Documentation');
    }
    return t('feedback.categories.other', 'Other');
  };

  const getPriorityLabel = (priority: FeedbackPriority) => {
    if (priority === 'low') {
      return t('feedback.priorities.low', 'Low');
    }
    if (priority === 'medium') {
      return t('feedback.priorities.medium', 'Medium');
    }
    if (priority === 'high') {
      return t('feedback.priorities.high', 'High');
    }
    if (priority === 'critical') {
      return t('feedback.priorities.critical', 'Critical');
    }
    return priority;
  };

  const getPriorityColor = (priority: FeedbackPriority) => {
    if (priority === 'low') {
      return 'bg-green-100 text-green-800';
    }
    if (priority === 'medium') {
      return 'bg-yellow-100 text-yellow-800';
    }
    if (priority === 'high') {
      return 'bg-orange-100 text-orange-800';
    }
    if (priority === 'critical') {
      return 'bg-red-100 text-red-800';
    }
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 text-center">
        <h2 className="font-bold text-2xl text-gray-900">
          {t('feedback.submitTitle', 'Submit Feedback')}
        </h2>
        <p className="mt-2 text-gray-600">
          {t(
            'feedback.submitDescription',
            'Help us improve BackpackerPortal by sharing your ideas, reporting bugs, or asking questions.'
          )}
        </p>
      </div>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        {/* Feedback Type */}
        <form.AppField name="type">
          {(field) => (
            <div>
              <div className="mb-3 block font-medium text-gray-700 text-sm">
                {t('feedback.type', 'Feedback Type')}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    'bug',
                    'feature',
                    'improvement',
                    'question',
                    'other',
                  ] as FeedbackType[]
                ).map((type) => (
                  <button
                    className={`flex items-center gap-2 rounded-lg border p-3 transition-colors ${
                      field.state.value === type
                        ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                        : 'border-primary-200 hover:border-primary-300 hover:bg-primary-25'
                    }`}
                    key={type}
                    onClick={() => field.handleChange(type)}
                    type="button"
                  >
                    {getTypeIcon(type)}
                    <span className="font-medium text-sm">
                      {getTypeLabel(type)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form.AppField>

        {/* Category */}
        <form.AppField name="category">
          {(field) => (
            <field.Select
              label={t('feedback.category', 'Category')}
              name="category"
              options={(
                [
                  'ui-ux',
                  'performance',
                  'functionality',
                  'mobile',
                  'accessibility',
                  'internationalization',
                  'security',
                  'documentation',
                  'other',
                ] as FeedbackCategory[]
              ).map((category) => ({
                value: category,
                label: getCategoryLabel(category),
              }))}
            />
          )}
        </form.AppField>

        {/* Priority */}
        <form.AppField name="priority">
          {(field) => (
            <div>
              <div className="mb-2 block font-medium text-gray-700 text-sm">
                {t('feedback.priority', 'Priority')}
              </div>
              <div className="flex gap-2">
                {(
                  ['low', 'medium', 'high', 'critical'] as FeedbackPriority[]
                ).map((priority) => (
                  <button
                    className={`rounded-lg border px-4 py-2 transition-colors ${
                      field.state.value === priority
                        ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                        : 'border-primary-200 hover:border-primary-300 hover:bg-primary-25'
                    }`}
                    key={priority}
                    onClick={() => field.handleChange(priority)}
                    type="button"
                  >
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${getPriorityColor(priority)}`}
                    >
                      {getPriorityLabel(priority)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form.AppField>

        {/* Title */}
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              label={t('feedback.title', 'Title')}
              name="title"
              placeholder={t(
                'feedback.titlePlaceholder',
                'Brief description of your feedback'
              )}
              required
            />
          )}
        </form.AppField>

        {/* Description */}
        <form.AppField name="description">
          {(field) => (
            <field.Textarea
              label={t('feedback.description', 'Description')}
              name="description"
              placeholder={t(
                'feedback.descriptionPlaceholder',
                "Detailed description of your feedback, including steps to reproduce if it's a bug report"
              )}
              required
              rows={6}
            />
          )}
        </form.AppField>

        {/* Tags */}
        <form.AppField name="tags">
          {(field) => (
            <field.TagsInput
              label={t('feedback.tags', 'Tags')}
              name="tags"
              placeholder={t('feedback.tagsPlaceholder', 'Add tags...')}
            />
          )}
        </form.AppField>
        <div className="mt-1 text-gray-500 text-sm">
          {t(
            'feedback.tagsHelp',
            'Add relevant tags to help categorize your feedback'
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4">
          {onCancel && (
            <form.CancelButton onClick={onCancel}>
              {t('common.cancel', 'Cancel')}
            </form.CancelButton>
          )}
          <form.SubmitButton loading={loading}>
            {loading
              ? t('feedback.submitting', 'Submitting...')
              : t('feedback.submit', 'Submit Feedback')}
          </form.SubmitButton>
        </div>
      </form>
    </div>
  );
};

export default FeedbackForm;
