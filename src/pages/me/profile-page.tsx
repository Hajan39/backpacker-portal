import { useTranslation } from "react-i18next";
import { PageLayout } from "@/components/common/page-layout";
import ProfileForm from "@/components/forms/user/profile-form";
import { SEOHead } from "@/components/seo/seo-head";

const ProfilePage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <PageLayout
      description={t(
        "profile.pageDescription",
        "Manage your personal information and preferences"
      )}
      heroBadge={t("profile.badge", "Your Profile")}
      title={t("navigation.profile", "Profile")}
      useHeroMode={true}
    >
      <SEOHead
        description="Manage your profile."
        noIndex={true}
        title={t("navigation.profile", "Profile")}
      />
      <ProfileForm />
    </PageLayout>
  );
};

export default ProfilePage;
