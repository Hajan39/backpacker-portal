import { PageLayout } from "@/components/common/page-layout";
import ProfileForm from "@/components/forms/user/profile-form";

const ProfilePage: React.FC = () => (
  <PageLayout title="Profile">
    <ProfileForm />
  </PageLayout>
);

export default ProfilePage;
