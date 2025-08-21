import type React from 'react';
import { useTranslation } from 'react-i18next';
import TagsInput from '../../ui/tags-input';

type Props = {
  description: string;
  onDescriptionChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  error?: string;
};

const JobDescriptionTagsFields: React.FC<Props> = ({
  description,
  onDescriptionChange,
  tags,
  onTagsChange,
  error,
}) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="description"
        >
          {t('jobs.create.fields.description', 'Job description')} *
        </label>
        <textarea
          className={`w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${error ? 'border-danger-500' : 'border-gray-300'}`}
          id="description"
          name="description"
          onChange={onDescriptionChange}
          placeholder={t(
            'jobs.create.placeholders.description',
            'Detailed job description, requirements and benefits...'
          )}
          rows={6}
          value={description}
        />
        {error && <p className="mt-1 text-danger-600 text-sm">{error}</p>}
      </div>
      <div>
        <label
          className="mb-2 block font-medium text-gray-700 text-sm"
          htmlFor="tags"
        >
          {t('jobs.create.fields.tags', 'Tags')}
        </label>
        <TagsInput
          id="tags"
          name="tags"
          onChange={onTagsChange}
          placeholder={t(
            'jobs.create.placeholders.tags',
            'Enter tag and confirm with Enter'
          )}
          value={tags}
        />
        <p className="mt-1 text-gray-500 text-xs">
          {t(
            'jobs.create.fields.tagsHelp',
            'Add relevant tags to help others find your job offer'
          )}
        </p>
      </div>
    </div>
  );
};

export default JobDescriptionTagsFields;
