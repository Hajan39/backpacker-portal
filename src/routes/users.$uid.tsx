import { useMessages } from '@contexts/messages/messages-context';
import { UserService } from '@services/user/user-service';
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { Button } from '@ui/button';
import { useEffect, useState } from 'react';
import type { UserProfile } from '@/types/user';
import { PageLayout } from '../components/common/page-layout';

const UserPublicProfilePage: React.FC = () => {
  const { uid } = useParams({ from: '/users/$uid' });
  const navigate = useNavigate();
  const { openOrStartConversation } = useMessages();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const p = await UserService.getPublicProfileByUserId(uid);
        setProfile(p);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [uid]);

  return (
    <PageLayout title={profile?.display_name || 'User profile'}>
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
        </div>
      )}
      {error && (
        <div className="rounded-md border border-error-200 bg-error-50 p-3 text-error-800">
          {error}
        </div>
      )}
      {profile && (
        <div className="mx-auto max-w-3xl rounded-lg bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-4">
            {profile.profile_picture ? (
              <img
                alt={profile.display_name || ''}
                className="h-20 w-20 rounded-full object-cover"
                height={80}
                src={profile.profile_picture}
                width={80}
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 font-bold text-2xl text-primary-700">
                {(profile.display_name || profile.email || '?')
                  .charAt(0)
                  .toUpperCase()}
              </div>
            )}
            <div>
              <div className="font-bold text-2xl text-gray-900">
                {profile.display_name || profile.email}
              </div>
              <div className="text-gray-600">{profile.location}</div>
            </div>
          </div>
          <div className="mb-6">
            <Button
              onClick={() => {
                void openOrStartConversation({
                  type: 'USER',
                  participant_ids: [profile.id],
                }).then(async (convId) => {
                  await navigate({ to: '/me/messages', search: { convId } });
                });
              }}
            >
              Napsat zprávu
            </Button>
          </div>
          {profile.bio && <p className="mb-4 text-gray-700">{profile.bio}</p>}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md bg-gray-50 p-3">
              <div className="mb-1 font-medium text-gray-800 text-sm">
                Languages
              </div>
              <div className="text-gray-600 text-sm">
                {(profile.profile_data?.languages as string[] || []).join(', ') || '—'}
              </div>
            </div>
            <div className="rounded-md bg-gray-50 p-3">
              <div className="mb-1 font-medium text-gray-800 text-sm">
                Interests
              </div>
              <div className="text-gray-600 text-sm">
                {(profile.profile_data?.interests as string[] || []).join(', ') || '—'}
              </div>
            </div>
            <div className="rounded-md bg-gray-50 p-3">
              <div className="mb-1 font-medium text-gray-800 text-sm">
                Nationality
              </div>
              <div className="text-gray-600 text-sm">
                {profile.nationality || '—'}
              </div>
            </div>
            <div className="rounded-md bg-gray-50 p-3">
              <div className="mb-1 font-medium text-gray-800 text-sm">
                Experience
              </div>
              <div className="text-gray-600 text-sm">
                {profile.travel_experience || '—'}
              </div>
            </div>
          </div>
          {profile.profile_data?.social_media && (
            <div className="mt-4 flex flex-wrap gap-3 text-primary-700 text-sm">
              {profile.profile_data?.social_media?.instagram && (
                <a
                  className="hover:underline"
                  href={`https://instagram.com/${profile.profile_data?.social_media?.instagram.replace('@', '')}`}
                  rel="noreferrer"
                  target="_blank"
                >
                  Instagram
                </a>
              )}
              {profile.profile_data?.social_media?.facebook && (
                <a
                  className="hover:underline"
                  href={`https://${profile.profile_data?.social_media?.facebook}`}
                  rel="noreferrer"
                  target="_blank"
                >
                  Facebook
                </a>
              )}
              {profile.profile_data?.social_media?.linkedin && (
                <a
                  className="hover:underline"
                  href={`https://${profile.profile_data?.social_media?.linkedin}`}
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
  );
};

export const Route = createFileRoute('/users/$uid')({
  component: UserPublicProfilePage,
});
