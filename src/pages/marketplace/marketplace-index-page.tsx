import { useTranslation } from 'react-i18next';
import { Briefcase, Car } from 'lucide-react';
import { SectionCards } from '@/components/common/section-cards';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { PageLayout } from '@/components/common/page-layout';

const MarketplaceIndexPage: React.FC = () => {
  const { t } = useTranslation();

  const marketplaceSections = [
    {
      title: t('navigation.jobs', 'Jobs'),
      description: t('marketplace.jobs.description', 'Find travel jobs and opportunities worldwide'),
      icon: Briefcase,
      to: '/marketplace/jobs',
      createTo: '/me/jobs/create',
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
    <PageLayout maxWidth="2xl">
      <Breadcrumbs
        items={[
          { name: t('navigation.marketplace', 'Marketplace'), url: '/marketplace', isCurrentPage: true }
        ]}
      />
      <SectionCards
        sections={marketplaceSections}
        title={t('marketplace.title', 'Backpacker Marketplace')}
        subtitle={t('marketplace.subtitle', 'Find everything you need for your backpacking adventures')}
        maxWidth="2xl"
      />
    </PageLayout>
  );
};

export default MarketplaceIndexPage;

