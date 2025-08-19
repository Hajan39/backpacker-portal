import { Link, createLazyFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { PageLayout } from '../components/common';
import { UserService } from '../services/user/user-service';
import type { UserProfile } from '../types/user';

const CommunityPage: React.FC = () => {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const result = await UserService.getPublicProfiles(48);
        setProfiles(result);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load community');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <PageLayout description="Connect with fellow backpackers" title="Community">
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
              <div className="flex h-full cursor-pointer flex-col rounded-lg border border-gray-100 bg-white p-4 shadow-sm transition-all hover:border-primary-200 hover:shadow-md">
                <div className="mb-3 flex items-center gap-3">
                  {p.profilePicture ? (
                    <img
                      alt={p.displayName || p.email}
                      className="h-12 w-12 rounded-full object-cover"
                      src={p.profilePicture}
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700 ring-1 ring-primary-200">
                      {(p.displayName || p.email || '?')
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="font-semibold text-gray-900">
                      {p.displayName || p.email}
                    </div>
                    <div className="text-gray-600 text-sm">{p.location}</div>
                  </div>
                </div>
                {p.bio && (
                  <p className="line-clamp-3 text-gray-600 text-sm">{p.bio}</p>
                )}
                <div className="mt-auto pt-3 text-gray-500 text-xs">
                  {(p.languages || []).slice(0, 3).join(' • ')}
                </div>
              </div>
            </Link>
          ))}
          {profiles.length === 0 && (
            <div className="col-span-full py-12 text-center text-gray-600">
              No public profiles yet.
            </div>
          )}
        </div>
      )}
    </PageLayout>
  );
};

export const Route = createLazyFileRoute('/community')({
  component: CommunityPage,
});
