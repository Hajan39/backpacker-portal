import { createLazyFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import GuestRestrictionBanner from '../components/common/guest-restriction-banner';
import { PageLayout } from '../components/common/page-layout';
import { CommunityPageSEO } from '../components/seo/seo-wrapper';
import { useAuth } from '../contexts/auth/auth-context';
import { UserService } from '../services/user/user-service';
import type { UserProfile } from '../types/user';
import { canAccessCommunity } from '../utils/auth-utils';

const CommunityPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Constants
  const MAX_PROFILES_TO_LOAD = 48;
  const MAX_LANGUAGES_TO_DISPLAY = 3;

  // Check if user can access community - memoized to prevent unnecessary recalculations
  const canAccess = useMemo(
    () => canAccessCommunity(currentUser),
    [currentUser]
  );

  useEffect(() => {
    if (!canAccess) {
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        const result =
          await UserService.getPublicProfiles(MAX_PROFILES_TO_LOAD);
        setProfiles(result);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load community');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [canAccess]);

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <CommunityPageSEO>
        <PageLayout
          description="Connect with fellow backpackers"
          title="Community"
        >
          <GuestRestrictionBanner
            actionType="both"
            message="Pro přístup ke komunitě se musíte přihlásit nebo zaregistrovat."
            title="Komunita je pouze pro přihlášené uživatele"
          />
        </PageLayout>
      </CommunityPageSEO>
    );
  }

  return (
    <CommunityPageSEO>
      <PageLayout
        description="Connect with fellow backpackers"
        title="Community"
      >
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
          </div>
        )}
        {error && (
          <div className="mb-6 rounded-md border border-error-200 bg-error-50 p-3 text-error-800">
            {error}
          </div>
        )}
        {!(loading || error) && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {profiles.map((p) => (
              <Link
                className="block h-full focus:outline-none focus:ring-2 focus:ring-primary-500"
                key={p.uid}
                params={{ uid: p.uid }}
                to="/users/$uid"
              >
                <div className="flex h-full cursor-pointer flex-col rounded-lg border border-primary-100 bg-white p-4 shadow-sm transition-all hover:border-primary-200 hover:shadow-md">
                  <div className="mb-3 flex items-center gap-3">
                    {p.profilePicture ? (
                      <img
                        alt={p.displayName || p.email}
                        className="h-12 w-12 rounded-full object-cover"
                        height={48}
                        src={p.profilePicture}
                        width={48}
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700 ring-1 ring-primary-200">
                        {(p.displayName || p.email || '?')
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-semibold text-primary-800">
                        {p.displayName || p.email}
                      </div>
                      <div className="text-primary-700 text-sm">
                        {p.location}
                      </div>
                    </div>
                  </div>
                  {p.bio && (
                    <p className="line-clamp-3 text-primary-700 text-sm">
                      {p.bio}
                    </p>
                  )}
                  <div className="mt-auto pt-3 text-primary-600 text-xs">
                    {(p.languages || [])
                      .slice(0, MAX_LANGUAGES_TO_DISPLAY)
                      .join(' • ')}
                  </div>
                </div>
              </Link>
            ))}
            {profiles.length === 0 && (
              <div className="col-span-full py-12 text-center text-primary-700">
                No public profiles yet.
              </div>
            )}
          </div>
        )}
      </PageLayout>
    </CommunityPageSEO>
  );
};

export const Route = createLazyFileRoute('/community')({
  component: CommunityPage,
});
