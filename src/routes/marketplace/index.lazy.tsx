import { createLazyFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Briefcase, Car } from 'lucide-react';
import { PageLayout } from '@/components/common/page-layout';
import { SectionCards } from '@/components/common/section-cards';

export const Route = createLazyFileRoute('/marketplace/')({
    component: MarketplaceIndex,
});

function MarketplaceIndex() {
    const { t } = useTranslation();

    const marketplaceSections = [
        {
            title: t('navigation.jobs', 'Jobs'),
            description: t('marketplace.jobs.description', 'Find travel jobs and opportunities worldwide'),
            icon: Briefcase,
            to: '/marketplace/jobs',
            createTo: '/marketplace/jobs/create',
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
        },
        {
            title: t('navigation.vehicles', 'Vehicles'),
            description: t('marketplace.vehicles.description', 'Buy, sell, or rent vehicles for your travels'),
            icon: Car,
            to: '/marketplace/vehicles',
            createTo: '/marketplace/vehicles/create',
            color: 'text-green-600',
            bgColor: 'bg-green-50',
        },
    ];

    return (
        <PageLayout
            title={t('navigation.marketplace', 'Marketplace')}
            description={t('marketplace.description', 'Connect with travelers worldwide to find jobs, vehicles, and travel companions')}
        >
            <SectionCards
                sections={marketplaceSections}
                title={t('marketplace.title', 'Backpacker Marketplace')}
                subtitle={t('marketplace.subtitle', 'Find everything you need for your backpacking adventures')}
            />
        </PageLayout>
    );
}
