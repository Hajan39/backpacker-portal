import ProfileForm from '@/components/forms/user/profile-form';
import { PageLayout } from '@/components/common/page-layout';

const ProfilePage: React.FC = () => {
  return (
    <PageLayout title="Profile">
      <ProfileForm />
    </PageLayout>
  );
};

export default ProfilePage;

