import { createLazyFileRoute, Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Briefcase, Car, Plus } from 'lucide-react';
import { PageLayout } from '@/components/common/page-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const Route = createLazyFileRoute('/marketplace/')({
    component: MarketplaceIndex,
});

function MarketplaceIndex() {
    const { t } = useTranslation();

    const marketplaceItems = [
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
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-4">
                        {t('marketplace.title', 'Backpacker Marketplace')}
                    </h1>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        {t('marketplace.subtitle', 'Find everything you need for your backpacking adventures')}
                    </p>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {marketplaceItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Card key={item.to} className="hover:shadow-lg transition-shadow">
                                <CardHeader>
                                    <div className={`w-12 h-12 rounded-lg ${item.bgColor} flex items-center justify-center mb-4`}>
                                        <Icon className={`h-6 w-6 ${item.color}`} />
                                    </div>
                                    <CardTitle className="text-xl">{item.title}</CardTitle>
                                    <CardDescription>{item.description}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex gap-3">
                                        <Button asChild className="flex-1">
                                            <Link to={item.to}>
                                                {t('marketplace.browse', 'Browse')} {item.title}
                                            </Link>
                                        </Button>
                                        <Button asChild variant="outline" size="icon">
                                            <Link to={item.createTo} aria-label={t('marketplace.create', 'Create')}>
                                                <Plus className="h-4 w-4" />
                                            </Link>
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </div>
        </PageLayout>
    );
}
