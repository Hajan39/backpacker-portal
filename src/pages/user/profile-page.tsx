import ProfileForm from "@forms/user/profile-form";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import { ProfilePageSEO } from "@/components/seo/seo-wrapper";
import ProfileDisplay from "@/components/user/profile-display";

const ProfilePage: React.FC = () => {
  const { t } = useTranslation();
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
      <PageLayout title={isEditing ? t("profile.editProfile") : undefined}>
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

export default ProfilePage;
