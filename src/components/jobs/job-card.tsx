import type { Timestamp } from 'firebase/firestore';
import i18n from 'i18next';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import type { Job } from '../../types/jobs';
import { Button } from '../ui';

interface JobCardProps {
    job: Job;
    onViewDetails: (jobId: string) => void;
}

export const JobCard: React.FC<JobCardProps> = ({ job, onViewDetails }) => {
    const { t } = useTranslation();

    const formatDate = (date: Timestamp): string => {
        try {
            const dateObj = date.toDate();

            if (Number.isNaN(dateObj.getTime())) {
                return `${t('common.invalidDate', 'Neplatné datum')} ${JSON.stringify(date)}`;
            }

            return new Intl.DateTimeFormat(i18n.language, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            }).format(dateObj);
        } catch (error) {
            console.error('Error formatting date:', error, 'Input date:', date);
            return t('common.invalidDate', 'Neplatné datum');
        }
    };

    const isNewJob = (() => {
        try {
            const createdDate = job.createdAt.toDate();
            return (
                !Number.isNaN(createdDate.getTime()) &&
                Date.now() - createdDate.getTime() < 7 * 24 * 60 * 60 * 1000
            );
        } catch {
            return false;
        }
    })();

    return (
        <div className="group rounded-xl border border-gray-100 bg-white p-6 shadow-lg transition-all hover:border-primary-200 hover:shadow-xl hover:shadow-primary-500/10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                <div className="flex-1">
                    <div className="mb-3">
                        <h3 className="font-bold text-gray-900 text-xl">
                            {job.title}
                        </h3>
                        <p className="mt-1 font-medium text-primary-600">{job.company}</p>
                    </div>
                    <div className="mb-2 flex items-center justify-end">
                        {isNewJob && (
                            <span className="ml-3 rounded-full bg-primary-600 px-3 py-1 font-semibold text-white text-xs shadow-sm">
                                {t('jobs.badge.new', 'Nové')}
                            </span>
                        )}
                    </div>

                    <div className="mb-3 flex flex-wrap items-center text-gray-600 text-sm">
                        <span className="mr-4 flex items-center">
                            <svg
                                className="mr-1 h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <title>Location</title>
                                <path
                                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                />
                                <path
                                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                />
                            </svg>
                            {job.location}
                        </span>
                        <span className="mr-4 flex items-center">
                            <svg
                                className="mr-1 h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <title>Duration</title>
                                <path
                                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                />
                            </svg>
                            {job.duration}
                        </span>
                        <span className="mr-4 flex items-center">
                            <svg
                                className="mr-1 h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <title>Company</title>
                                <path
                                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                />
                            </svg>
                            {job.company}
                        </span>
                        {job.accommodation && (
                            <span className="mr-4 flex items-center">
                                <svg
                                    className="mr-1 h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <title>Accommodation</title>
                                    <path
                                        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2z"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                    />
                                    <path
                                        d="M8 21v-4a2 2 0 012-2h4a2 2 0 012 2v4"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                    />
                                </svg>
                                {t('jobs.accommodationIncluded', 'Ubytování zahrnuto')}
                            </span>
                        )}
                    </div>

                    <p className="mb-4 line-clamp-3 text-gray-600">
                        {job.description}
                    </p>

                    <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-primary-100 px-3 py-1 font-medium text-primary-800 text-xs">
                            {job.category}
                        </span>
                        {job.tags.slice(0, 3).map((tag) => (
                            <span
                                className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-800 text-xs"
                                key={tag}
                            >
                                {tag}
                            </span>
                        ))}
                        {job.tags.length > 3 && (
                            <span className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-800 text-xs">
                                +{job.tags.length - 3} {t('jobs.moreTags', 'více')}
                            </span>
                        )}
                    </div>

                    <div className="mt-3 text-gray-500 text-xs">
                        {t('jobs.createdAt', 'Vytvořeno')}:{' '}
                        {formatDate(job.createdAt)}
                    </div>
                </div>

                <div className="mt-4 flex flex-col gap-3 md:mt-0 md:ml-6">
                    <div className="rounded-lg bg-white p-3 text-center shadow-sm ring-1 ring-primary-200">
                        <div className="font-bold text-primary-800 text-lg">
                            {job.salary}
                        </div>
                    </div>
                    <Button
                        onClick={() => onViewDetails(job.id)}
                        size="sm"
                        variant="outline"
                        className="w-full"
                    >
                        {t('jobs.viewDetails', 'Zobrazit detail')}
                    </Button>
                </div>
            </div>
        </div>
    );
};