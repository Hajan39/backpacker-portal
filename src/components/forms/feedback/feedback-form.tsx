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
import { Button } from '../../ui/button';
import TagsInput from '../../ui/tags-input';
import { FormInput } from '../form-input';

type FeedbackFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

// Validation constants
const MIN_TITLE_LENGTH = 5;
const MAX_TITLE_LENGTH = 100;
const MIN_DESCRIPTION_LENGTH = 20;
const MAX_DESCRIPTION_LENGTH = 2000;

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
          <div className="mb-2 block font-medium text-gray-700 text-sm">
            {t('feedback.category', 'Category')}
          </div>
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
          <div className="mb-2 block font-medium text-gray-700 text-sm">
            {t('feedback.priority', 'Priority')}
          </div>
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
              if (value.trim().length < MIN_TITLE_LENGTH) {
                return t(
                  'feedback.errors.titleTooShort',
                  'Title must be at least 5 characters long'
                );
              }
              if (value.trim().length > MAX_TITLE_LENGTH) {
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
              if (value.trim().length < MIN_DESCRIPTION_LENGTH) {
                return t(
                  'feedback.errors.descriptionTooShort',
                  'Description must be at least 20 characters long'
                );
              }
              if (value.trim().length > MAX_DESCRIPTION_LENGTH) {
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
              <div className="mb-2 block font-medium text-gray-700 text-sm">
                {t('feedback.description', 'Description')}
              </div>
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
