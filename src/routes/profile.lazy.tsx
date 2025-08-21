import { createLazyFileRoute } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import { PageLayout } from '../components/common/page-layout';
import ProfileForm from '../components/forms/user/profile-form';
import { ProfilePageSEO } from '../components/seo/seo-wrapper';
import ProfileDisplay from '../components/user/profile-display';

const ProfilePage: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);

  const handleEditSuccess = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleEditCancel = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleEdit = useCallback(() => {
    setIsEditing(true);
  }, []);

  return (
    <ProfilePageSEO>
      <PageLayout>
        {isEditing ? (
          <ProfileForm
            onCancel={handleEditCancel}
            onSuccess={handleEditSuccess}
          />
        ) : (
          <ProfileDisplay onEdit={handleEdit} />
        )}
      </PageLayout>
    </ProfilePageSEO>
  );
};

export const Route = createLazyFileRoute('/profile')({
  component: ProfilePage,
});
