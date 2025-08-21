import { useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import { useJobs } from '../../../contexts/jobs/jobs-context';
import { useUser } from '../../../contexts/user/user-context';
import type { CreateJobData } from '../../../types/jobs';
import { sanitizeText } from '../../../utils/sanitization';
import { ErrorMessage } from '../../common/error-message';
import { Button } from '../../ui/button';
import JobBasicsFields from './job-basics-fields';
import JobCategoryDurationFields from './job-category-duration-fields';
import JobDescriptionTagsFields from './job-description-tags-fields';
import JobLocationSalaryFields from './job-location-salary-fields';

type CreateJobFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

const CreateJobForm: React.FC<CreateJobFormProps> = ({
  onSuccess,
  onCancel,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { createJob, loading, error } = useJobs();

  const [formData, setFormData] = useState<CreateJobData>({
    title: '',
    location: '',
    company: '',
    salary: '',
    description: '',
    category: '',
    duration: '',
    accommodation: false,
    tags: [],
  });

  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  const validateForm = useCallback((): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = 'Job title is required';
    }

    if (!formData.location.trim()) {
      errors.location = 'Location is required';
    }

    if (!formData.company.trim()) {
      errors.company = 'Company name is required';
    }

    if (!formData.salary.trim()) {
      errors.salary = 'Salary information is required';
    }

    if (!formData.description.trim()) {
      errors.description = 'Popis pozice je povinný';
    }

    if (!formData.category.trim()) {
      errors.category = 'Kategorie je povinná';
    }

    if (!formData.duration.trim()) {
      errors.duration = 'Délka trvání je povinná';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;

    // Sanitize text inputs (not checkboxes or selects)
    const sanitizedValue =
      type === 'checkbox'
        ? (e.target as HTMLInputElement).checked
        : sanitizeText(value, { maxLength: 1000 });

    setFormData((prev) => ({
      ...prev,
      [name]: sanitizedValue,
    }));

    // Clear validation error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleTagsChange = (tags: string[]) => {
    // Sanitize tags
    const sanitizedTags = tags.map((tag) =>
      sanitizeText(tag, { maxLength: 50 })
    );
    setFormData((prev) => ({ ...prev, tags: sanitizedTags }));
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!validateForm()) {
        return;
      }

      try {
        const newJob = await createJob(formData, currentUser, profile);

        if (newJob) {
          if (onSuccess) {
            onSuccess();
          } else {
            navigate({ to: '/jobs' });
          }
        }
      } catch (err) {
        console.error('Failed to create job:', err);
      }
    },
    [
      createJob,
      formData,
      currentUser,
      profile,
      onSuccess,
      navigate,
      validateForm,
    ]
  );

  const handleCancel = useCallback(() => {
    if (onCancel) {
      onCancel();
    } else {
      navigate({ to: '/jobs' });
    }
  }, [onCancel, navigate]);

  return (
    <div className="mx-auto max-w-2xl">
      <form className="space-y-6" onSubmit={handleSubmit}>
        {/* Form Header */}
        <div className="mb-8">
          <h2 className="mb-2 font-bold text-2xl text-gray-900">
            {t('jobs.create.title', 'Přidat novou pracovní nabídku')}
          </h2>
          <p className="text-primary-700">
            {t(
              'jobs.create.description',
              'Vyplňte všechny potřebné informace o pracovní pozici.'
            )}
          </p>
        </div>

        {/* Error Display */}
        {error && <ErrorMessage message={error} />}

        <JobBasicsFields
          company={formData.company}
          errors={{
            title: validationErrors.title,
            company: validationErrors.company,
          }}
          onChange={handleInputChange}
          title={formData.title}
        />

        <JobLocationSalaryFields
          errors={{
            location: validationErrors.location,
            salary: validationErrors.salary,
          }}
          location={formData.location}
          onChange={handleInputChange}
          salary={formData.salary}
        />

        <JobCategoryDurationFields
          category={formData.category}
          duration={formData.duration}
          errors={{
            category: validationErrors.category,
            duration: validationErrors.duration,
          }}
          onChange={
            handleInputChange as unknown as (
              e: React.ChangeEvent<HTMLSelectElement>
            ) => void
          }
        />

        <JobDescriptionTagsFields
          description={formData.description}
          error={validationErrors.description}
          onDescriptionChange={
            handleInputChange as unknown as (
              e: React.ChangeEvent<HTMLTextAreaElement>
            ) => void
          }
          onTagsChange={handleTagsChange}
          tags={formData.tags}
        />

        {/* Accommodation */}
        <div className="flex items-center">
          <input
            checked={formData.accommodation}
            className="h-4 w-4 rounded border-primary-300 text-primary-600 focus:ring-primary-500"
            id="accommodation"
            name="accommodation"
            onChange={handleInputChange}
            type="checkbox"
          />
          <label
            className="ml-2 block text-primary-800 text-sm"
            htmlFor="accommodation"
          >
            {t('jobs.create.fields.accommodation', 'Ubytování je zahrnuto')}
          </label>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-4 border-t pt-6">
          <Button
            disabled={loading}
            onClick={handleCancel}
            type="button"
            variant="secondary"
          >
            {t('common.cancel', 'Zrušit')}
          </Button>
          <Button disabled={loading} type="submit">
            {loading
              ? t('jobs.create.submitting', 'Vytváření...')
              : t('jobs.create.submit', 'Vytvořit nabídku')}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CreateJobForm;
