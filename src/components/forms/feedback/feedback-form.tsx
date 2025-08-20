import { useForm } from '@tanstack/react-form';
import { Bug, MessageSquare, Plus, Settings, Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import { useToast } from '../../../contexts/toast/toast-context';
import { feedbackService } from '../../../services/feedback/feedback-service';
import type {
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
} from '../../../types/feedback';
import { Button, FormInput, TagsInput } from '../../ui';

interface FeedbackFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

const FeedbackForm: React.FC<FeedbackFormProps> = ({ onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);

  const form = useForm({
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
    switch (type) {
      case 'bug':
        return <Bug className="h-5 w-5" />;
      case 'feature':
        return <Star className="h-5 w-5" />;
      case 'improvement':
        return <Settings className="h-5 w-5" />;
      case 'question':
        return <MessageSquare className="h-5 w-5" />;
      default:
        return <Plus className="h-5 w-5" />;
    }
  };

  const getTypeLabel = (type: FeedbackType) => {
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
  };

  const getCategoryLabel = (category: FeedbackCategory) => {
    switch (category) {
      case 'ui-ux':
        return t('feedback.categories.ui-ux', 'UI/UX');
      case 'performance':
        return t('feedback.categories.performance', 'Performance');
      case 'functionality':
        return t('feedback.categories.functionality', 'Functionality');
      case 'mobile':
        return t('feedback.categories.mobile', 'Mobile');
      case 'accessibility':
        return t('feedback.categories.accessibility', 'Accessibility');
      case 'internationalization':
        return t(
          'feedback.categories.internationalization',
          'Internationalization'
        );
      case 'security':
        return t('feedback.categories.security', 'Security');
      case 'documentation':
        return t('feedback.categories.documentation', 'Documentation');
      default:
        return t('feedback.categories.other', 'Other');
    }
  };

  const getPriorityLabel = (priority: FeedbackPriority) => {
    switch (priority) {
      case 'low':
        return t('feedback.priorities.low', 'Low');
      case 'medium':
        return t('feedback.priorities.medium', 'Medium');
      case 'high':
        return t('feedback.priorities.high', 'High');
      case 'critical':
        return t('feedback.priorities.critical', 'Critical');
      default:
        return priority;
    }
  };

  const getPriorityColor = (priority: FeedbackPriority) => {
    switch (priority) {
      case 'low':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'critical':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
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
        <div>
          <label className="mb-3 block font-medium text-gray-700 text-sm">
            {t('feedback.type', 'Feedback Type')}
          </label>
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
                  form.state.values.type === type
                    ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                    : 'border-primary-200 hover:border-primary-300 hover:bg-primary-25'
                }`}
                key={type}
                onClick={() => form.setFieldValue('type', type)}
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

        {/* Category */}
        <div>
          <label className="mb-2 block font-medium text-gray-700 text-sm">
            {t('feedback.category', 'Category')}
          </label>
          <select
            className="w-full rounded-lg border border-primary-300 px-3 py-2 hover:border-primary-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            onChange={(e) =>
              form.setFieldValue('category', e.target.value as FeedbackCategory)
            }
            value={form.state.values.category}
          >
            {(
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
            ).map((category) => (
              <option key={category} value={category}>
                {getCategoryLabel(category)}
              </option>
            ))}
          </select>
        </div>

        {/* Priority */}
        <div>
          <label className="mb-2 block font-medium text-gray-700 text-sm">
            {t('feedback.priority', 'Priority')}
          </label>
          <div className="flex gap-2">
            {(['low', 'medium', 'high', 'critical'] as FeedbackPriority[]).map(
              (priority) => (
                <button
                  className={`rounded-lg border px-4 py-2 transition-colors ${
                    form.state.values.priority === priority
                      ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                      : 'border-primary-200 hover:border-primary-300 hover:bg-primary-25'
                  }`}
                  key={priority}
                  onClick={() => form.setFieldValue('priority', priority)}
                  type="button"
                >
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${getPriorityColor(priority)}`}
                  >
                    {getPriorityLabel(priority)}
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        {/* Title */}
        <form.Field
          name="title"
          validators={{
            onChange: ({ value }) => {
              if (!value || value.trim().length === 0) {
                return t('feedback.errors.titleRequired', 'Title is required');
              }
              if (value.trim().length < 5) {
                return t(
                  'feedback.errors.titleTooShort',
                  'Title must be at least 5 characters long'
                );
              }
              if (value.trim().length > 100) {
                return t(
                  'feedback.errors.titleTooLong',
                  'Title must be less than 100 characters'
                );
              }
              return;
            },
          }}
        >
          {(field) => (
            <div>
              <FormInput
                error={
                  field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                }
                label={t('feedback.title', 'Title')}
                onBlur={field.handleBlur}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(e.target.value)
                }
                placeholder={t(
                  'feedback.titlePlaceholder',
                  'Brief description of your feedback'
                )}
                required
                value={field.state.value}
              />
            </div>
          )}
        </form.Field>

        {/* Description */}
        <form.Field
          name="description"
          validators={{
            onChange: ({ value }) => {
              if (!value || value.trim().length === 0) {
                return t(
                  'feedback.errors.descriptionRequired',
                  'Description is required'
                );
              }
              if (value.trim().length < 20) {
                return t(
                  'feedback.errors.descriptionTooShort',
                  'Description must be at least 20 characters long'
                );
              }
              if (value.trim().length > 2000) {
                return t(
                  'feedback.errors.descriptionTooLong',
                  'Description must be less than 2000 characters'
                );
              }
              return;
            },
          }}
        >
          {(field) => (
            <div>
              <label className="mb-2 block font-medium text-gray-700 text-sm">
                {t('feedback.description', 'Description')}
              </label>
              <textarea
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                onBlur={field.handleBlur}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  field.handleChange(e.target.value)
                }
                placeholder={t(
                  'feedback.descriptionPlaceholder',
                  "Detailed description of your feedback, including steps to reproduce if it's a bug report"
                )}
                required
                rows={6}
                value={field.state.value}
              />
              {field.state.meta.isTouched && field.state.meta.errors[0] && (
                <p className="mt-1 text-danger-600 text-sm">
                  {field.state.meta.errors[0]}
                </p>
              )}
              <div className="mt-1 text-gray-500 text-sm">
                {field.state.value.length}/2000 characters
              </div>
            </div>
          )}
        </form.Field>

        {/* Tags */}
        <form.Field name="tags">
          {(field) => (
            <div>
              <TagsInput
                onChange={(tags: string[]) => field.handleChange(tags)}
                placeholder={t('feedback.tagsPlaceholder', 'Add tags...')}
                value={field.state.value}
              />
              <div className="mt-1 text-gray-500 text-sm">
                {t(
                  'feedback.tagsHelp',
                  'Add relevant tags to help categorize your feedback'
                )}
              </div>
            </div>
          )}
        </form.Field>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4">
          {onCancel && (
            <Button onClick={onCancel} variant="outline">
              {t('common.cancel', 'Cancel')}
            </Button>
          )}
          <Button
            disabled={!form.state.canSubmit}
            loading={loading}
            type="submit"
          >
            {loading
              ? t('feedback.submitting', 'Submitting...')
              : t('feedback.submit', 'Submit Feedback')}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default FeedbackForm;
