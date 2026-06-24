import { Globe, Mail, MapPin, User } from "lucide-react";
import { PageLayout } from "@/components/common/page-layout";
import ProfileForm from "@/components/forms/user/profile-form";
import { SEOHead } from "@/components/seo/seo-head";

const ProfilePage: React.FC = () => (
  <PageLayout
    description="Manage your personal information and preferences"
    heroAnimatedIcons={[
      { icon: User, position: "left-10 top-10", animation: "float-slow" },
      { icon: Mail, position: "right-20 top-20", animation: "float-delayed" },
      { icon: MapPin, position: "left-20 bottom-20", animation: "float" },
      { icon: Globe, position: "right-10 bottom-10", animation: "float-slow" },
    ]}
    heroBadge="Your Profile"
    title="Profile"
    useHeroMode={true}
  >
    <SEOHead
      description="Manage your profile."
      noIndex={true}
      title="Edit Profile"
    />
    <ProfileForm />
  </PageLayout>
);

export default ProfilePage;
