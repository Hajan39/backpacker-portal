import { createFileRoute, useParams } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GuestRestrictionBanner from '@/components/common/guest-restriction-banner';
import { PageLayout } from '@/components/common/page-layout';
import { JobsPageSEO } from '@/components/seo/seo-wrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth/auth-context';
import { JobsService } from '@/services/jobs/jobs-service';
import type { Job } from '@/types/jobs';

// Mock function for now - should be imported from auth-utils
const canAccessJobDetails = (user: unknown) => user !== null;

const JobDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { jobId } = useParams({ from: '/marketplace/jobs/$jobId' });
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if user can access job details
  const canAccess = canAccessJobDetails(currentUser);

  useEffect(() => {
    const load = async () => {
      if (!jobId) {
        return;
      }
      try {
        setLoading(true);
        const result = await JobsService.getJobById(jobId);
        setJob(result);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : t('jobs.error.loadFailed'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [jobId, t]);

  // Show restriction banner for unauthenticated users
  if (!canAccess) {
    return (
      <JobsPageSEO>
        <PageLayout
          description={t('jobs.seo.description')}
          title={t('jobs.seo.title')}
        >
          <GuestRestrictionBanner
            actionType="both"
            message={t('jobs.restriction.message')}
            title={t('jobs.restriction.title')}
          />
        </PageLayout>
      </JobsPageSEO>
    );
  }

  if (loading) {
    return (
      <JobsPageSEO>
        <PageLayout
          description={t('jobs.seo.description')}
          title={t('jobs.seo.title')}
        >
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-primary-600 border-b-2" />
          </div>
        </PageLayout>
      </JobsPageSEO>
    );
  }

  if (error || !job) {
    return (
      <JobsPageSEO>
        <PageLayout
          description={t('jobs.seo.description')}
          title={t('jobs.seo.title')}
        >
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-6 text-red-500">
              <svg
                className="mx-auto h-16 w-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Error icon</title>
                <path
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
            </div>
            <h2 className="mb-4 font-bold text-2xl text-gray-900">
              {t('jobs.error.title')}
            </h2>
            <p className="mb-6 text-gray-600">
              {error || t('jobs.error.notFound')}
            </p>
            <Button asChild>
              <a href="/jobs">{t('jobs.error.backToList')}</a>
            </Button>
          </div>
        </PageLayout>
      </JobsPageSEO>
    );
  }

  return (
    <JobsPageSEO>
      <PageLayout
        description={job.description || t('jobs.seo.description')}
        title={job.title}
      >
        <div className="mx-auto max-w-4xl">
          {/* Job Header */}
          <div className="mb-8 rounded-lg bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{job.category}</Badge>
              {job.accommodation && (
                <Badge variant="outline">
                  {t('jobs.badges.accommodation')}
                </Badge>
              )}
              {job.tags.includes('urgent') && (
                <Badge variant="destructive">{t('jobs.badges.urgent')}</Badge>
              )}
            </div>
            <h1 className="mb-4 font-bold text-3xl text-gray-900">
              {job.title}
            </h1>
            <div className="mb-4 grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('jobs.details.location')}
                </div>
                <div className="text-gray-900">{job.location}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('jobs.details.salary')}
                </div>
                <div className="text-gray-900">
                  {job.salary || t('jobs.details.salaryNotSpecified')}
                </div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('jobs.details.duration')}
                </div>
                <div className="text-gray-900">{job.duration}</div>
              </div>
              <div>
                <div className="mb-1 font-medium text-gray-700 text-sm">
                  {t('jobs.details.type')}
                </div>
                <div className="text-gray-900">{job.duration}</div>
              </div>
            </div>
          </div>

          {/* Job Description */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>{t('jobs.description.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <p className="whitespace-pre-wrap text-gray-700">
                  {job.description}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>{t('jobs.contact.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t('jobs.contact.employer')}
                  </div>
                  <div className="text-gray-900">{job.company}</div>
                </div>
                <div>
                  <div className="mb-1 font-medium text-gray-700 text-sm">
                    {t('jobs.contact.author')}
                  </div>
                  <div className="text-gray-900">ID: {job.authorId}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4">
            <Button asChild size="lg">
              <a
                href={`mailto:info@example.com?subject=${encodeURIComponent(
                  t('jobs.contact.emailSubject', { title: job.title })
                )}`}
              >
                {t('jobs.actions.apply')}
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="/jobs">{t('jobs.actions.backToList')}</a>
            </Button>
          </div>
        </div>
      </PageLayout>
    </JobsPageSEO>
  );
};

export const Route = createFileRoute('/marketplace/jobs/$jobId')({
  component: JobDetailPage,
});
