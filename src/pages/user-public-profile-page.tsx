import { useAuth } from "@contexts/auth/auth-context";
import { useMessages } from "@contexts/messages/messages-context";
import { UserService } from "@services/user/user-service";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Button } from "@ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ui/card";
import {
  Award,
  Facebook,
  Globe,
  Heart,
  Instagram,
  Languages,
  Linkedin,
  MapPin,
  MessageSquare,
  Share2,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  PortfolioCard,
  portfolioQuery,
} from "@/components/experience/portfolio-card";
import { MemberRating } from "@/components/reviews/member-rating";
import { MemberTrustCard } from "@/components/trust/member-trust-card";
import { ReportButton } from "@/components/trust/report-button";
import { BlockButton } from "@/components/user/block-button";
import {
  getReferralCountRpc,
  referralProgress,
} from "@/services/referrals/referrals-service";
import type { UserProfile } from "@/types/user";
import { socialLink } from "@/utils/social-link";
import { ErrorMessage } from "../components/common/error-message";
import { LoadingSpinner } from "../components/common/loading-spinner";
import { PageLayout } from "../components/common/page-layout";
import { PublicProfileSEO } from "../components/seo/seo-wrapper";

const REFERRAL_TIER_LABELS: Record<string, string> = {
  scout: "Scout",
  ambassador: "Ambassador",
  legend: "Legend",
};

const UserPublicProfilePage: React.FC = () => {
  const { uid } = useParams({ from: "/users/$uid" });
  const navigate = useNavigate();
  const { openOrStartConversation } = useMessages();
  const { currentUser } = useAuth();
  const { t } = useTranslation();
  const { data: portfolio } = useQuery(portfolioQuery(uid));
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [referralCount, setReferralCount] = useState(0);

  useEffect(() => {
    getReferralCountRpc(uid)
      .then(setReferralCount)
      .catch(() => setReferralCount(0));
  }, [uid]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const p = await UserService.getPublicProfileByUserId(uid);
        setProfile(p);
      } catch (e: unknown) {
        setError(
          e instanceof Error
            ? e.message
            : t("profile.loadError", "Failed to load profile")
        );
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [uid, t]);

  const getExperienceColor = (experience?: string) => {
    switch (experience) {
      case "beginner":
        return "bg-green-100 text-green-800 border-green-200";
      case "intermediate":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "expert":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getExperienceLabel = (experience?: string) => {
    switch (experience) {
      case "beginner":
        return t("profile.experienceBeginner", "Beginner");
      case "intermediate":
        return t("profile.experienceIntermediate", "Intermediate");
      case "expert":
        return t("profile.experienceExpert", "Expert");
      default:
        return experience || "—";
    }
  };

  if (loading) {
    return (
      <PageLayout title={t("profile.profileInfo", "User Profile")}>
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    );
  }

  if (error) {
    return (
      <PageLayout title={t("profile.profileInfo", "User Profile")}>
        <ErrorMessage message={error} />
      </PageLayout>
    );
  }

  if (!profile) {
    return (
      <PageLayout title={t("profile.profileInfo", "User Profile")}>
        <ErrorMessage
          message={t("profile.notFound", "User profile not found")}
        />
      </PageLayout>
    );
  }

  const referralTier = referralProgress(referralCount).current;

  return (
    <PublicProfileSEO
      description={profile.bio?.substring(0, 160) ?? undefined}
      name={profile.display_name ?? "Traveler Profile"}
      // Only for members who allowed it.
      noIndex={!portfolio?.in_search}
    >
      <PageLayout
        maxWidth="2xl"
        title={profile.display_name || t("profile.profileInfo", "User Profile")}
      >
        <div className="space-y-6">
          {/* Header Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col gap-6 md:flex-row md:items-start">
                {/* Profile Picture */}
                <div className="flex-shrink-0">
                  {profile.profile_picture ? (
                    <img
                      alt={profile.display_name || ""}
                      className="h-24 w-24 rounded-full border-4 border-primary/10 object-cover"
                      height={96}
                      src={profile.profile_picture}
                      width={96}
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-primary/10 bg-primary/10">
                      <User className="h-12 w-12 text-primary/60" />
                    </div>
                  )}
                </div>

                {/* Profile Info */}
                <div className="flex-1">
                  <div className="mb-4">
                    <h1 className="mb-2 break-all font-bold text-2xl text-gray-900">
                      {profile.display_name || profile.name}
                    </h1>
                    {profile.location && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4 shrink-0" />
                        <span className="min-w-0 truncate">
                          {profile.location}
                        </span>
                      </div>
                    )}
                    {referralTier && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 font-medium text-primary-700 text-xs">
                        <span>{referralTier.emoji}</span>
                        <span>
                          {t(
                            `invite.tier.${referralTier.key}`,
                            REFERRAL_TIER_LABELS[referralTier.key]
                          )}
                        </span>
                        <span className="text-primary-400">
                          ·{" "}
                          {t("invite.invited", "{{count}} invited", {
                            count: referralCount,
                          })}
                        </span>
                      </div>
                    )}
                  </div>

                  {profile.bio && (
                    <p className="mb-4 text-gray-700 leading-relaxed">
                      {profile.bio}
                    </p>
                  )}

                  {/* Action Button */}
                  {currentUser?.id !== profile.id && (
                    <Button
                      className="flex w-full items-center gap-2 sm:w-auto"
                      onClick={() => {
                        if (!currentUser) {
                          document
                            .querySelector<HTMLElement>('[data-auth="login"]')
                            ?.click();
                          return;
                        }
                        void openOrStartConversation({
                          type: "USER",
                          participant_ids: [profile.id],
                        })
                          .then(async (convId) => {
                            await navigate({
                              to: "/me/messages",
                              search: { convId },
                            });
                          })
                          .catch(() =>
                            toast.error(
                              t("messages.sendFailed", "Failed to send message")
                            )
                          );
                      }}
                    >
                      <MessageSquare className="h-4 w-4" />
                      {t("contact.form.send", "Send Message")}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <MemberTrustCard userId={uid} />
          <PortfolioCard memberId={uid} own={currentUser?.id === uid} />
          <MemberRating userId={uid} />
          <div className="flex flex-wrap items-center gap-4">
            {currentUser?.id !== uid && <ReportButton id={uid} type="member" />}
            <BlockButton
              memberId={uid}
              name={profile.display_name || profile.name}
            />
          </div>

          {/* Quick Info Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Nationality */}
            {profile.nationality && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">
                      {t("profile.nationality")}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-900">{profile.nationality}</p>
                </CardContent>
              </Card>
            )}

            {/* Experience */}
            {profile.travel_experience && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">
                      {t("profile.travelExperience")}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <span
                    className={`inline-flex rounded-full border px-3 py-1 font-medium text-sm ${getExperienceColor(profile.travel_experience)}`}
                  >
                    {getExperienceLabel(profile.travel_experience)}
                  </span>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Languages */}
          {profile.profile_data?.languages &&
            (profile.profile_data.languages as string[]).length > 0 && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Languages className="h-5 w-5 text-primary" />
                    <CardTitle>{t("profile.languages")}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {(profile.profile_data.languages as string[]).map(
                      (language: string) => (
                        <span
                          className="inline-flex rounded-full bg-primary/10 px-3 py-1 font-medium text-primary text-sm"
                          key={language}
                        >
                          {language}
                        </span>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

          {/* Interests */}
          {profile.profile_data?.interests &&
            (profile.profile_data.interests as string[]).length > 0 && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Heart className="h-5 w-5 text-primary" />
                    <CardTitle>{t("profile.interests")}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {(profile.profile_data.interests as string[]).map(
                      (interest: string) => (
                        <span
                          className="inline-flex rounded-full bg-pink-100 px-3 py-1 font-medium text-pink-800 text-sm"
                          key={interest}
                        >
                          {interest}
                        </span>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

          {/* Social Media */}
          {profile.profile_data?.social_media &&
            (profile.profile_data.social_media.instagram ||
              profile.profile_data.social_media.facebook ||
              profile.profile_data.social_media.linkedin) && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Share2 className="h-5 w-5 text-primary" />
                    <CardTitle>{t("profile.socialMedia")}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-4">
                    {profile.profile_data.social_media.instagram && (
                      <a
                        className="flex items-center gap-2 text-pink-600 transition-colors hover:text-pink-700"
                        href={socialLink(
                          "instagram",
                          profile.profile_data.social_media.instagram
                        )}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <Instagram className="h-5 w-5" />
                        <span className="max-w-[180px] truncate font-medium">
                          @
                          {profile.profile_data.social_media.instagram.replace(
                            "@",
                            ""
                          )}
                        </span>
                      </a>
                    )}

                    {profile.profile_data.social_media.facebook && (
                      <a
                        className="flex items-center gap-2 text-blue-600 transition-colors hover:text-blue-700"
                        href={socialLink(
                          "facebook",
                          profile.profile_data.social_media.facebook
                        )}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <Facebook className="h-5 w-5" />
                        <span className="font-medium">Facebook</span>
                      </a>
                    )}

                    {profile.profile_data.social_media.linkedin && (
                      <a
                        className="flex items-center gap-2 text-blue-700 transition-colors hover:text-blue-800"
                        href={socialLink(
                          "linkedin",
                          profile.profile_data.social_media.linkedin
                        )}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <Linkedin className="h-5 w-5" />
                        <span className="font-medium">LinkedIn</span>
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
        </div>
      </PageLayout>
    </PublicProfileSEO>
  );
};

export default UserPublicProfilePage;
