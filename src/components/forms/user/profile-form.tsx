import { useForm } from '@tanstack/react-form';
import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUser } from '../../../contexts/user/user-context';
import { sanitizeTags, sanitizeText } from '../../../utils/sanitization';
import { validateRequired } from '../../../utils/validation';
import { Button } from '../../ui/button';
import { FormInput } from '../form-input';

type ProfileFormData = {
  displayName: string;
  firstName: string;
  lastName: string;
  bio: string;
  location: string;
  nationality: string;
  dateOfBirth: string;
  languages: string[];
  interests: string[];
  travelExperience: 'beginner' | 'intermediate' | 'expert';
  isPublic: boolean;
  socialMedia: {
    instagram: string;
    facebook: string;
    linkedin: string;
  };
};

type ProfileFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

const ProfileForm: React.FC<ProfileFormProps> = ({ onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { profile, updateProfile, createProfile, loading } = useUser();
  const [error, setError] = useState<string>('');

  const form = useForm({
    defaultValues: {
      displayName: profile?.displayName || '',
      firstName: profile?.firstName || '',
      lastName: profile?.lastName || '',
      bio: profile?.bio || '',
      location: profile?.location || '',
      nationality: profile?.nationality || '',
      dateOfBirth: profile?.dateOfBirth || '',
      languages: profile?.languages || [],
      interests: profile?.interests || [],
      travelExperience: profile?.travelExperience || 'beginner',
      isPublic: profile?.isPublic ?? true,
      socialMedia: {
        instagram: profile?.socialMedia?.instagram || '',
        facebook: profile?.socialMedia?.facebook || '',
        linkedin: profile?.socialMedia?.linkedin || '',
      },
    } as ProfileFormData,
    onSubmit: async ({ value }) => {
      setError('');

      try {
        const profileData = {
          ...value,
          // Sanitize text fields
          displayName: sanitizeText(value.displayName, { maxLength: 100 }),
          firstName: sanitizeText(value.firstName, { maxLength: 50 }),
          lastName: sanitizeText(value.lastName, { maxLength: 50 }),
          bio: sanitizeText(value.bio, { maxLength: 500 }),
          location: sanitizeText(value.location, { maxLength: 100 }),
          nationality: sanitizeText(value.nationality, { maxLength: 50 }),
          // Sanitize arrays
          languages: sanitizeTags(
            value.languages.filter((lang) => lang.trim() !== '')
          ),
          interests: sanitizeTags(
            value.interests.filter((interest) => interest.trim() !== '')
          ),
          // Sanitize social media
          socialMedia: {
            instagram: sanitizeText(value.socialMedia.instagram, {
              maxLength: 100,
              allowUrls: true,
            }),
            facebook: sanitizeText(value.socialMedia.facebook, {
              maxLength: 100,
              allowUrls: true,
            }),
            linkedin: sanitizeText(value.socialMedia.linkedin, {
              maxLength: 100,
              allowUrls: true,
            }),
          },
        };

        if (profile) {
          await updateProfile(profileData);
        } else {
          await createProfile({
            ...profileData,
            role: 'USER',
            // lastLogin is set on server side during auth onboarding; pass a placeholder to satisfy type
            // The service will override with serverTimestamp
            lastLogin: {} as never,
          } as never);
        }

        onSuccess?.();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to save profile');
      }
    },
  });

  const addLanguage = () => {
    const currentLanguages = form.getFieldValue('languages');
    form.setFieldValue('languages', [...currentLanguages, '']);
  };

  const removeLanguage = (index: number) => {
    const currentLanguages = form.getFieldValue('languages');
    form.setFieldValue(
      'languages',
      currentLanguages.filter((_, i) => i !== index)
    );
  };

  const addInterest = () => {
    const currentInterests = form.getFieldValue('interests');
    form.setFieldValue('interests', [...currentInterests, '']);
  };

  const removeInterest = (index: number) => {
    const currentInterests = form.getFieldValue('interests');
    form.setFieldValue(
      'interests',
      currentInterests.filter((_, i) => i !== index)
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-bold text-2xl text-gray-900">
          {profile ? t('profile.editProfile') : t('profile.createProfile')}
        </h2>
        <p className="mt-1 text-gray-600 text-sm">
          {t('profile.profileDescription')}
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-danger-200 bg-danger-50 p-3">
          <p className="text-danger-800 text-sm">{error}</p>
        </div>
      )}

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="font-medium text-gray-900 text-lg">
            {t('profile.basicInfo')}
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.Field
              name="firstName"
              validators={{
                onChange: ({ value }) => validateRequired(value, 'First name'),
              }}
            >
              {(field) => (
                <FormInput
                  error={
                    field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                  }
                  label={t('profile.firstName')}
                  onBlur={field.handleBlur}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    field.handleChange(e.target.value)
                  }
                  placeholder={t('profile.firstNamePlaceholder')}
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field
              name="lastName"
              validators={{
                onChange: ({ value }) => validateRequired(value, 'Last name'),
              }}
            >
              {(field) => (
                <FormInput
                  error={
                    field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                  }
                  label={t('profile.lastName')}
                  onBlur={field.handleBlur}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    field.handleChange(e.target.value)
                  }
                  placeholder={t('profile.lastNamePlaceholder')}
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>

          <form.Field name="displayName">
            {(field) => (
              <FormInput
                error={
                  field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                }
                label={t('profile.displayName')}
                onBlur={field.handleBlur}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(e.target.value)
                }
                placeholder={t('profile.displayNamePlaceholder')}
                value={field.state.value}
              />
            )}
          </form.Field>

          <form.Field name="bio">
            {(field) => (
              <div className="space-y-2">
                <label
                  className="block font-medium text-gray-700 text-sm"
                  htmlFor="bio"
                >
                  {t('profile.bio')}
                </label>
                <textarea
                  className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  onBlur={field.handleBlur}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    field.handleChange(e.target.value)
                  }
                  placeholder={t('profile.bioPlaceholder')}
                  rows={4}
                  value={field.state.value}
                />
              </div>
            )}
          </form.Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.Field name="location">
              {(field) => (
                <FormInput
                  error={
                    field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                  }
                  label={t('profile.location')}
                  onBlur={field.handleBlur}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    field.handleChange(e.target.value)
                  }
                  placeholder={t('profile.locationPlaceholder')}
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name="nationality">
              {(field) => (
                <FormInput
                  error={
                    field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                  }
                  label={t('profile.nationality')}
                  onBlur={field.handleBlur}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    field.handleChange(e.target.value)
                  }
                  placeholder={t('profile.nationalityPlaceholder')}
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>

          <form.Field name="dateOfBirth">
            {(field) => (
              <FormInput
                error={
                  field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                }
                label={t('profile.dateOfBirth')}
                onBlur={field.handleBlur}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(e.target.value)
                }
                type="date"
                value={field.state.value}
              />
            )}
          </form.Field>

          <form.Field name="travelExperience">
            {(field) => (
              <div className="space-y-2">
                <label
                  className="block font-medium text-gray-700 text-sm"
                  htmlFor="travelExperience"
                >
                  {t('profile.travelExperience')}
                </label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  onBlur={field.handleBlur}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    field.handleChange(
                      e.target.value as 'beginner' | 'intermediate' | 'expert'
                    )
                  }
                  value={field.state.value}
                >
                  <option value="beginner">
                    {t('profile.experienceBeginner')}
                  </option>
                  <option value="intermediate">
                    {t('profile.experienceIntermediate')}
                  </option>
                  <option value="expert">
                    {t('profile.experienceExpert')}
                  </option>
                </select>
              </div>
            )}
          </form.Field>
        </div>

        {/* Languages */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900 text-lg">
              {t('profile.languages')}
            </h3>
            <Button
              onClick={addLanguage}
              size="sm"
              type="button"
              variant="ghost"
            >
              {t('profile.addLanguage')}
            </Button>
          </div>

          <form.Field name="languages">
            {(field) => (
              <div className="space-y-2">
                {field.state.value.map((language: string, index: number) => (
                  <div className="flex items-center space-x-2" key={language}>
                    <FormInput
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        const newLanguages = [...field.state.value];
                        newLanguages[index] = e.target.value;
                        field.handleChange(newLanguages);
                      }}
                      placeholder={t('profile.languagePlaceholder')}
                      value={language}
                    />
                    <Button
                      onClick={() => removeLanguage(index)}
                      size="sm"
                      type="button"
                      variant="danger"
                    >
                      {t('common.remove')}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </form.Field>
        </div>

        {/* Interests */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900 text-lg">
              {t('profile.interests')}
            </h3>
            <Button
              onClick={addInterest}
              size="sm"
              type="button"
              variant="ghost"
            >
              {t('profile.addInterest')}
            </Button>
          </div>

          <form.Field name="interests">
            {(field) => (
              <div className="space-y-2">
                {field.state.value.map((interest: string, index: number) => (
                  <div className="flex items-center space-x-2" key={interest}>
                    <FormInput
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        const newInterests = [...field.state.value];
                        newInterests[index] = e.target.value;
                        field.handleChange(newInterests);
                      }}
                      placeholder={t('profile.interestPlaceholder')}
                      value={interest}
                    />
                    <Button
                      onClick={() => removeInterest(index)}
                      size="sm"
                      type="button"
                      variant="danger"
                    >
                      {t('common.remove')}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </form.Field>
        </div>

        {/* Social Media */}
        <div className="space-y-4">
          <h3 className="font-medium text-gray-900 text-lg">
            {t('profile.socialMedia')}
          </h3>

          <form.Field name="socialMedia.instagram">
            {(field) => (
              <FormInput
                error={
                  field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                }
                label="Instagram"
                onBlur={field.handleBlur}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(e.target.value)
                }
                placeholder="@username"
                value={field.state.value}
              />
            )}
          </form.Field>

          <form.Field name="socialMedia.facebook">
            {(field) => (
              <FormInput
                error={
                  field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                }
                label="Facebook"
                onBlur={field.handleBlur}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(e.target.value)
                }
                placeholder="facebook.com/username"
                value={field.state.value}
              />
            )}
          </form.Field>

          <form.Field name="socialMedia.linkedin">
            {(field) => (
              <FormInput
                error={
                  field.state.meta.isTouched ? field.state.meta.errors[0] : ''
                }
                label="LinkedIn"
                onBlur={field.handleBlur}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(e.target.value)
                }
                placeholder="linkedin.com/in/username"
                value={field.state.value}
              />
            )}
          </form.Field>
        </div>

        {/* Privacy */}
        <div className="space-y-4">
          <h3 className="font-medium text-lg text-primary-800">
            {t('profile.privacy')}
          </h3>

          <form.Field name="isPublic">
            {(field) => (
              <div className="flex items-center space-x-2">
                <input
                  checked={field.state.value}
                  className="h-4 w-4 rounded border-primary-300 text-primary-600 focus:ring-primary-500"
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    field.handleChange(e.target.checked)
                  }
                  type="checkbox"
                />
                <label className="text-primary-700 text-sm" htmlFor="isPublic">
                  {t('profile.makeProfilePublic')}
                </label>
              </div>
            )}
          </form.Field>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-3 border-gray-200 border-t pt-6">
          {onCancel && (
            <Button onClick={onCancel} type="button" variant="ghost">
              {t('common.cancel')}
            </Button>
          )}
          <Button
            disabled={!form.state.canSubmit}
            loading={loading}
            type="submit"
          >
            {profile ? t('profile.updateProfile') : t('profile.createProfile')}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ProfileForm;
