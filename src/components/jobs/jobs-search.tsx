import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui';

interface JobsSearchProps {
    searchQuery: string;
    onSearchQueryChange: (query: string) => void;
    onSearch: () => void;
    loading: boolean;
}

export const JobsSearch: React.FC<JobsSearchProps> = ({
    searchQuery,
    onSearchQueryChange,
    onSearch,
    loading,
}) => {
    const { t } = useTranslation();

    return (
        <div className="flex gap-4">
            <div className="flex-1">
                <input
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    onChange={(e) => onSearchQueryChange(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && onSearch()}
                    placeholder={t(
                        'jobs.searchPlaceholder',
                        'Hledat v nabídkách...'
                    )}
                    type="text"
                    value={searchQuery}
                />
            </div>
            <Button disabled={loading} onClick={onSearch} variant="outline">
                {t('jobs.search', 'Hledat')}
            </Button>
        </div>
    );
};