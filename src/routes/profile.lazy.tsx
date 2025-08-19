import { createLazyFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { PageLayout } from '../components/common';
import ProfileForm from '../components/forms/user/profile-form';
import ProfileDisplay from '../components/user/profile-display';

const ProfilePage: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);

  const handleEditSuccess = () => {
    setIsEditing(false);
  };

  const handleEditCancel = () => {
    setIsEditing(false);
  };

  return (
    <PageLayout>
      {isEditing ? (
        <ProfileForm
          onCancel={handleEditCancel}
          onSuccess={handleEditSuccess}
        />
      ) : (
        <ProfileDisplay onEdit={() => setIsEditing(true)} />
      )}
    </PageLayout>
  );
};

export const Route = createLazyFileRoute('/profile')({
  component: ProfilePage,
});
