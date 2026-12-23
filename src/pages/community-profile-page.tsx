import { UserService } from "@services/user/user-service";
import { useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { UserProfile } from "@/types/user";
import { socialLink } from "@/utils/social-link";
import { LoadingSpinner } from "../components/common/loading-spinner";
import { PageLayout } from "../components/common/page-layout";
import { PublicProfileSEO } from "../components/seo/seo-wrapper";

const CommunityProfilePage: React.FC = () => {
  const { uid } = useParams({ from: "/community/$uid" });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const p = await UserService.getProfile(uid);
        if (p?.is_visible_in_community) {
          setProfile(p);
        } else {
          setError("Profile is private or not available");
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid]);

  return (
    <PublicProfileSEO
      description={profile?.bio?.substring(0, 160) ?? undefined}
      name={profile?.display_name ?? "Traveler Profile"}
    >
      <PageLayout title={profile?.display_name || "Public profile"}>
        {loading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
          </div>
        )}
        {error && (
          <div className="rounded-md border border-error-200 bg-error-50 p-3 text-error-800">
            {error}
          </div>
        )}
        {profile && (
          <div className="mx-auto max-w-2xl rounded-lg bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-4">
              {profile.profile_picture ? (
                <img
                  alt={profile.display_name || profile.name}
                  className="h-20 w-20 rounded-full object-cover"
                  height={80}
                  src={profile.profile_picture}
                  width={80}
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 font-bold text-2xl text-primary-700">
                  {(profile.display_name || profile.name || "?")
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <div className="font-bold text-2xl text-gray-900">
                  {profile.display_name || profile.name}
                </div>
                <div className="text-gray-600">{profile.location}</div>
              </div>
            </div>
            {profile.bio && <p className="mb-4 text-gray-700">{profile.bio}</p>}
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md bg-gray-50 p-3">
                <div className="mb-1 font-medium text-gray-800 text-sm">
                  Languages
                </div>
                <div className="text-gray-600 text-sm">
                  {(profile.profile_data?.languages || []).join(", ") || "—"}
                </div>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <div className="mb-1 font-medium text-gray-800 text-sm">
                  Interests
                </div>
                <div className="text-gray-600 text-sm">
                  {(profile.profile_data?.interests || []).join(", ") || "—"}
                </div>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <div className="mb-1 font-medium text-gray-800 text-sm">
                  Nationality
                </div>
                <div className="text-gray-600 text-sm">
                  {profile.nationality || "—"}
                </div>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <div className="mb-1 font-medium text-gray-800 text-sm">
                  Experience
                </div>
                <div className="text-gray-600 text-sm">
                  {profile.travel_experience || "—"}
                </div>
              </div>
            </div>
            {profile.profile_data?.social_media && (
              <div className="mt-4 flex flex-wrap gap-3 text-primary-700 text-sm">
                {profile.profile_data?.social_media?.instagram && (
                  <a
                    className="hover:underline"
                    href={socialLink(
                      "instagram",
                      profile.profile_data.social_media.instagram
                    )}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Instagram
                  </a>
                )}
                {profile.profile_data?.social_media?.facebook && (
                  <a
                    className="hover:underline"
                    href={socialLink(
                      "facebook",
                      profile.profile_data.social_media.facebook
                    )}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Facebook
                  </a>
                )}
                {profile.profile_data?.social_media?.linkedin && (
                  <a
                    className="hover:underline"
                    href={socialLink(
                      "linkedin",
                      profile.profile_data.social_media.linkedin
                    )}
                    rel="noreferrer"
                    target="_blank"
                  >
                    LinkedIn
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </PageLayout>
    </PublicProfileSEO>
  );
};

export default CommunityProfilePage;
