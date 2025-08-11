import { createFileRoute, useParams } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { PageLayout } from '../components/common';
import type { UserProfile } from '../types/user';
import { UserService } from '../services/user/user-service';

const PublicProfilePage: React.FC = () => {
    const { uid } = useParams({ from: '/community/$uid' });
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const p = await UserService.getProfile(uid);
                if (p && p.isPublic) {
                    setProfile(p);
                } else {
                    setError('Profile is private or not available');
                }
            } catch (e: unknown) {
                setError(e instanceof Error ? e.message : 'Failed to load profile');
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, [uid]);

    return (
        <PageLayout title={profile?.displayName || 'Public profile'}>
            {loading && (
                <div className="flex items-center justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
                </div>
            )}
            {error && (
                <div className="rounded-md border border-error-200 bg-error-50 p-3 text-error-800">{error}</div>
            )}
            {profile && (
                <div className="mx-auto max-w-2xl rounded-lg bg-white p-6 shadow-sm">
                    <div className="mb-6 flex items-center gap-4">
                        {profile.profilePicture ? (
                            <img alt={profile.displayName || profile.email} className="h-20 w-20 rounded-full object-cover" src={profile.profilePicture} />
                        ) : (
                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 text-2xl font-bold text-primary-700">
                                {(profile.displayName || profile.email || '?').charAt(0).toUpperCase()}
                            </div>
                        )}
                        <div>
                            <div className="font-bold text-2xl text-gray-900">{profile.displayName || profile.email}</div>
                            <div className="text-gray-600">{profile.location}</div>
                        </div>
                    </div>
                    {profile.bio && <p className="mb-4 text-gray-700">{profile.bio}</p>}
                    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-md bg-gray-50 p-3">
                            <div className="mb-1 font-medium text-gray-800 text-sm">Languages</div>
                            <div className="text-gray-600 text-sm">{(profile.languages || []).join(', ') || '—'}</div>
                        </div>
                        <div className="rounded-md bg-gray-50 p-3">
                            <div className="mb-1 font-medium text-gray-800 text-sm">Interests</div>
                            <div className="text-gray-600 text-sm">{(profile.interests || []).join(', ') || '—'}</div>
                        </div>
                        <div className="rounded-md bg-gray-50 p-3">
                            <div className="mb-1 font-medium text-gray-800 text-sm">Nationality</div>
                            <div className="text-gray-600 text-sm">{profile.nationality || '—'}</div>
                        </div>
                        <div className="rounded-md bg-gray-50 p-3">
                            <div className="mb-1 font-medium text-gray-800 text-sm">Experience</div>
                            <div className="text-gray-600 text-sm">{profile.travelExperience || '—'}</div>
                        </div>
                    </div>
                    {profile.socialMedia && (
                        <div className="mt-4 flex flex-wrap gap-3 text-sm text-primary-700">
                            {profile.socialMedia.instagram && <a className="hover:underline" href={`https://instagram.com/${profile.socialMedia.instagram.replace('@', '')}`} target="_blank" rel="noreferrer">Instagram</a>}
                            {profile.socialMedia.facebook && <a className="hover:underline" href={`https://${profile.socialMedia.facebook}`} target="_blank" rel="noreferrer">Facebook</a>}
                            {profile.socialMedia.linkedin && <a className="hover:underline" href={`https://${profile.socialMedia.linkedin}`} target="_blank" rel="noreferrer">LinkedIn</a>}
                        </div>
                    )}
                </div>
            )}
        </PageLayout>
    );
};

export const Route = createFileRoute('/community/$uid')({
    component: PublicProfilePage,
});

