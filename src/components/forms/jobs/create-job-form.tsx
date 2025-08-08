import { useNavigate } from '@tanstack/react-router';
import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/auth/auth-context';
import { useJobs } from '../../../contexts/jobs/jobs-context';
import { useUser } from '../../../contexts/user/user-context';
import type { CreateJobData } from '../../../types/jobs';
import { ErrorMessage } from '../../common/error-message';
import { Button } from '../../ui';

interface CreateJobFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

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

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = 'Název pozice je povinný';
    }

    if (!formData.location.trim()) {
      errors.location = 'Lokace je povinná';
    }

    if (!formData.company.trim()) {
      errors.company = 'Název společnosti je povinný';
    }

    if (!formData.salary.trim()) {
      errors.salary = 'Mzda je povinná';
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
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));

    // Clear validation error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const tagsString = e.target.value;
    const tags = tagsString
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    setFormData((prev) => ({
      ...prev,
      tags,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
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
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      navigate({ to: '/jobs' });
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <form className="space-y-6" onSubmit={handleSubmit}>
        {/* Form Header */}
        <div className="mb-8">
          <h2 className="mb-2 font-bold text-2xl text-gray-900">
            {t('jobs.create.title', 'Přidat novou pracovní nabídku')}
          </h2>
          <p className="text-gray-600">
            {t(
              'jobs.create.description',
              'Vyplňte všechny potřebné informace o pracovní pozici.'
            )}
          </p>
        </div>

        {/* Error Display */}
        {error && <ErrorMessage message={error} />}

        {/* Job Title */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="title"
          >
            {t('jobs.create.fields.title', 'Název pozice')} *
          </label>
          <input
            className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.title ? 'border-red-500' : 'border-gray-300'
            }`}
            id="title"
            name="title"
            onChange={handleInputChange}
            placeholder={t(
              'jobs.create.placeholders.title',
              'např. Hotel Receptionist'
            )}
            type="text"
            value={formData.title}
          />
          {validationErrors.title && (
            <p className="mt-1 text-red-600 text-sm">
              {validationErrors.title}
            </p>
          )}
        </div>

        {/* Company */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="company"
          >
            {t('jobs.create.fields.company', 'Název společnosti')} *
          </label>
          <input
            className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.company ? 'border-red-500' : 'border-gray-300'
            }`}
            id="company"
            name="company"
            onChange={handleInputChange}
            placeholder={t(
              'jobs.create.placeholders.company',
              'např. Hotel Prague'
            )}
            type="text"
            value={formData.company}
          />
          {validationErrors.company && (
            <p className="mt-1 text-red-600 text-sm">
              {validationErrors.company}
            </p>
          )}
        </div>

        {/* Location and Salary Row */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label
              className="mb-2 block font-medium text-gray-700 text-sm"
              htmlFor="location"
            >
              {t('jobs.create.fields.location', 'Lokace')} *
            </label>
            <input
              className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                validationErrors.location ? 'border-red-500' : 'border-gray-300'
              }`}
              id="location"
              name="location"
              onChange={handleInputChange}
              placeholder={t(
                'jobs.create.placeholders.location',
                'např. Praha, Česká republika'
              )}
              type="text"
              value={formData.location}
            />
            {validationErrors.location && (
              <p className="mt-1 text-red-600 text-sm">
                {validationErrors.location}
              </p>
            )}
          </div>

          <div>
            <label
              className="mb-2 block font-medium text-gray-700 text-sm"
              htmlFor="salary"
            >
              {t('jobs.create.fields.salary', 'Mzda')} *
            </label>
            <input
              className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                validationErrors.salary ? 'border-red-500' : 'border-gray-300'
              }`}
              id="salary"
              name="salary"
              onChange={handleInputChange}
              placeholder={t(
                'jobs.create.placeholders.salary',
                'např. €1,200/měsíc'
              )}
              type="text"
              value={formData.salary}
            />
            {validationErrors.salary && (
              <p className="mt-1 text-red-600 text-sm">
                {validationErrors.salary}
              </p>
            )}
          </div>
        </div>

        {/* Category and Duration Row */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label
              className="mb-2 block font-medium text-gray-700 text-sm"
              htmlFor="category"
            >
              {t('jobs.create.fields.category', 'Kategorie')} *
            </label>
            <select
              className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                validationErrors.category ? 'border-red-500' : 'border-gray-300'
              }`}
              id="category"
              name="category"
              onChange={handleInputChange}
              value={formData.category}
            >
              <option value="">
                {t('jobs.create.placeholders.category', 'Vyberte kategorii')}
              </option>
              <option value="hospitality">Hospitality</option>
              <option value="agriculture">Agriculture</option>
              <option value="tourism">Tourism</option>
              <option value="retail">Retail</option>
              <option value="construction">Construction</option>
              <option value="healthcare">Healthcare</option>
            </select>
            {validationErrors.category && (
              <p className="mt-1 text-red-600 text-sm">
                {validationErrors.category}
              </p>
            )}
          </div>

          <div>
            <label
              className="mb-2 block font-medium text-gray-700 text-sm"
              htmlFor="duration"
            >
              {t('jobs.create.fields.duration', 'Délka trvání')} *
            </label>
            <select
              className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                validationErrors.duration ? 'border-red-500' : 'border-gray-300'
              }`}
              id="duration"
              name="duration"
              onChange={handleInputChange}
              value={formData.duration}
            >
              <option value="">
                {t('jobs.create.placeholders.duration', 'Vyberte délku trvání')}
              </option>
              <option value="1-3 months">1-3 měsíce</option>
              <option value="3-6 months">3-6 měsíců</option>
              <option value="6+ months">6+ měsíců</option>
              <option value="permanent">Trvalá pozice</option>
            </select>
            {validationErrors.duration && (
              <p className="mt-1 text-red-600 text-sm">
                {validationErrors.duration}
              </p>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="description"
          >
            {t('jobs.create.fields.description', 'Popis pozice')} *
          </label>
          <textarea
            className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.description
                ? 'border-red-500'
                : 'border-gray-300'
            }`}
            id="description"
            name="description"
            onChange={handleInputChange}
            placeholder={t(
              'jobs.create.placeholders.description',
              'Podrobný popis pozice, požadavků a benefitů...'
            )}
            rows={6}
            value={formData.description}
          />
          {validationErrors.description && (
            <p className="mt-1 text-red-600 text-sm">
              {validationErrors.description}
            </p>
          )}
        </div>

        {/* Tags */}
        <div>
          <label
            className="mb-2 block font-medium text-gray-700 text-sm"
            htmlFor="tags"
          >
            {t('jobs.create.fields.tags', 'Tagy')}
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            id="tags"
            name="tags"
            onChange={handleTagsChange}
            placeholder={t(
              'jobs.create.placeholders.tags',
              'např. anglický jazyk, zkušenosti výhodou (oddělte čárkou)'
            )}
            type="text"
            value={formData.tags.join(', ')}
          />
          <p className="mt-1 text-gray-500 text-sm">
            {t('jobs.create.hints.tags', 'Oddělte jednotlivé tagy čárkou')}
          </p>
        </div>

        {/* Accommodation */}
        <div className="flex items-center">
          <input
            checked={formData.accommodation}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            id="accommodation"
            name="accommodation"
            onChange={handleInputChange}
            type="checkbox"
          />
          <label
            className="ml-2 block text-gray-900 text-sm"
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
