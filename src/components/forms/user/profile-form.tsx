import { useUser } from '@contexts/user/user-context';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { sanitizeTags, sanitizeText } from '@/utils/sanitization';
import { useAppForm } from '../form-context';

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

  const form = useAppForm({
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
            <form.AppField name="firstName">
              {(field) => (
                <field.TextField
                  label={t('profile.firstName')}
                  name="firstName"
                  placeholder={t('profile.firstNamePlaceholder')}
                />
              )}
            </form.AppField>

            <form.AppField name="lastName">
              {(field) => (
                <field.TextField
                  label={t('profile.lastName')}
                  name="lastName"
                  placeholder={t('profile.lastNamePlaceholder')}
                />
              )}
            </form.AppField>
          </div>

          <form.AppField name="displayName">
            {(field) => (
              <field.TextField
                label={t('profile.displayName')}
                name="displayName"
                placeholder={t('profile.displayNamePlaceholder')}
              />
            )}
          </form.AppField>

          <form.AppField name="bio">
            {(field) => (
              <field.Textarea
                label={t('profile.bio')}
                name="bio"
                placeholder={t('profile.bioPlaceholder')}
                rows={4}
              />
            )}
          </form.AppField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.AppField name="location">
              {(field) => (
                <field.TextField
                  label={t('profile.location')}
                  name="location"
                  placeholder={t('profile.locationPlaceholder')}
                />
              )}
            </form.AppField>

            <form.AppField name="nationality">
              {(field) => (
                <field.TextField
                  label={t('profile.nationality')}
                  name="nationality"
                  placeholder={t('profile.nationalityPlaceholder')}
                />
              )}
            </form.AppField>
          </div>

          <form.AppField name="dateOfBirth">
            {(field) => (
              <field.TextField
                label={t('profile.dateOfBirth')}
                name="dateOfBirth"
                type="date"
              />
            )}
          </form.AppField>

          <form.AppField name="travelExperience">
            {(field) => (
              <field.Select
                label={t('profile.travelExperience')}
                name="travelExperience"
                options={[
                  { value: 'beginner', label: t('profile.experienceBeginner') },
                  {
                    value: 'intermediate',
                    label: t('profile.experienceIntermediate'),
                  },
                  { value: 'expert', label: t('profile.experienceExpert') },
                ]}
              />
            )}
          </form.AppField>
        </div>

        {/* Languages */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900 text-lg">
              {t('profile.languages')}
            </h3>
            <form.CancelButton onClick={addLanguage}>
              {t('profile.addLanguage')}
            </form.CancelButton>
          </div>

          <form.Field name="languages">
            {(field) => (
              <div className="space-y-2">
                {field.state.value.map((language: string, index: number) => (
                  <div className="flex items-center space-x-2" key={language}>
                    <form.AppField name="languages">
                      {(fieldItem) => (
                        <fieldItem.TextField
                          name="languages"
                          onChange={(
                            e: React.ChangeEvent<HTMLInputElement>
                          ) => {
                            const newLanguages = [...field.state.value];
                            newLanguages[index] = e.target.value;
                            field.handleChange(newLanguages);
                          }}
                          placeholder={t('profile.languagePlaceholder')}
                          value={language}
                        />
                      )}
                    </form.AppField>
                    <form.Button
                      className="rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                      onClick={() => removeLanguage(index)}
                      type="button"
                    >
                      {t('common.remove')}
                    </form.Button>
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
            <form.CancelButton onClick={addInterest}>
              {t('profile.addInterest')}
            </form.CancelButton>
          </div>

          <form.Field name="interests">
            {(field) => (
              <div className="space-y-2">
                {field.state.value.map((interest: string, index: number) => (
                  <div className="flex items-center space-x-2" key={interest}>
                    <form.AppField name="interests">
                      {(fieldItem) => (
                        <fieldItem.TextField
                          name="interests"
                          onChange={(
                            e: React.ChangeEvent<HTMLInputElement>
                          ) => {
                            const newInterests = [...field.state.value];
                            newInterests[index] = e.target.value;
                            field.handleChange(newInterests);
                          }}
                          placeholder={t('profile.interestPlaceholder')}
                          value={interest}
                        />
                      )}
                    </form.AppField>
                    <form.Button
                      className="rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                      onClick={() => removeInterest(index)}
                      type="button"
                    >
                      {t('common.remove')}
                    </form.Button>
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

          <form.AppField name="socialMedia.instagram">
            {(field) => (
              <field.TextField
                label="Instagram"
                name="socialMedia.instagram"
                placeholder="@username"
              />
            )}
          </form.AppField>

          <form.AppField name="socialMedia.facebook">
            {(field) => (
              <field.TextField
                label="Facebook"
                name="socialMedia.facebook"
                placeholder="facebook.com/username"
              />
            )}
          </form.AppField>

          <form.AppField name="socialMedia.linkedin">
            {(field) => (
              <field.TextField
                label="LinkedIn"
                name="socialMedia.linkedin"
                placeholder="linkedin.com/in/username"
              />
            )}
          </form.AppField>
        </div>

        {/* Privacy */}
        <div className="space-y-4">
          <h3 className="font-medium text-lg text-primary-800">
            {t('profile.privacy')}
          </h3>

          <form.AppField name="isPublic">
            {(field) => (
              <field.Checkbox
                label={t('profile.makeProfilePublic')}
                name="isPublic"
              />
            )}
          </form.AppField>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-3 border-gray-200 border-t pt-6">
          {onCancel && (
            <form.CancelButton onClick={onCancel}>
              {t('common.cancel')}
            </form.CancelButton>
          )}
          <form.SubmitButton loading={loading}>
            {profile ? t('profile.updateProfile') : t('profile.createProfile')}
          </form.SubmitButton>
        </div>
      </form>
    </div>
  );
};

export default ProfileForm;
