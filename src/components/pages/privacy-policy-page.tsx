import { Badge } from '@ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import { Shield, Users, Eye, Lock, Database, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PrivacyPolicyPageSEO } from '../seo/seo-wrapper';

const PrivacyPolicyPage: React.FC = () => {
  const { t } = useTranslation();

  const privacyPrinciples = [
    {
      icon: <Shield className="h-8 w-8 text-primary-600" />,
      title: t('privacy.principles.transparency.title'),
      description: t('privacy.principles.transparency.description'),
    },
    {
      icon: <Users className="h-8 w-8 text-primary-600" />,
      title: t('privacy.principles.userControl.title'),
      description: t('privacy.principles.userControl.description'),
    },
    {
      icon: <Eye className="h-8 w-8 text-primary-600" />,
      title: t('privacy.principles.minimalData.title'),
      description: t('privacy.principles.minimalData.description'),
    },
    {
      icon: <Lock className="h-8 w-8 text-primary-600" />,
      title: t('privacy.principles.security.title'),
      description: t('privacy.principles.security.description'),
    },
    {
      icon: <Database className="h-8 w-8 text-primary-600" />,
      title: t('privacy.principles.dataRetention.title'),
      description: t('privacy.principles.dataRetention.description'),
    },
    {
      icon: <Globe className="h-8 w-8 text-primary-600" />,
      title: t('privacy.principles.globalCompliance.title'),
      description: t('privacy.principles.globalCompliance.description'),
    },
  ];

  const dataCategories = [
    {
      category: t('privacy.data.personal.title'),
      description: t('privacy.data.personal.description'),
      examples: [
        t('privacy.data.personal.examples.name'),
        t('privacy.data.personal.examples.email'),
        t('privacy.data.personal.examples.phone'),
        t('privacy.data.personal.examples.location'),
      ],
      purpose: t('privacy.data.personal.purpose'),
    },
    {
      category: t('privacy.data.profile.title'),
      description: t('privacy.data.profile.description'),
      examples: [
        t('privacy.data.profile.examples.bio'),
        t('privacy.data.profile.examples.skills'),
        t('privacy.data.profile.examples.preferences'),
        t('privacy.data.profile.examples.photo'),
      ],
      purpose: t('privacy.data.profile.purpose'),
    },
    {
      category: t('privacy.data.usage.title'),
      description: t('privacy.data.usage.description'),
      examples: [
        t('privacy.data.usage.examples.pages'),
        t('privacy.data.usage.examples.actions'),
        t('privacy.data.usage.examples.preferences'),
        t('privacy.data.usage.examples.device'),
      ],
      purpose: t('privacy.data.usage.purpose'),
    },
    {
      category: t('privacy.data.communication.title'),
      description: t('privacy.data.communication.description'),
      examples: [
        t('privacy.data.communication.examples.messages'),
        t('privacy.data.communication.examples.feedback'),
        t('privacy.data.communication.examples.reviews'),
      ],
      purpose: t('privacy.data.communication.purpose'),
    },
  ];

  const dataSharing = [
    {
      partner: t('privacy.sharing.serviceProviders.title'),
      purpose: t('privacy.sharing.serviceProviders.purpose'),
      data: t('privacy.sharing.serviceProviders.data'),
      safeguards: t('privacy.sharing.serviceProviders.safeguards'),
    },
    {
      partner: t('privacy.sharing.analytics.title'),
      purpose: t('privacy.sharing.analytics.purpose'),
      data: t('privacy.sharing.analytics.data'),
      safeguards: t('privacy.sharing.analytics.safeguards'),
    },
    {
      partner: t('privacy.sharing.legal.title'),
      purpose: t('privacy.sharing.legal.purpose'),
      data: t('privacy.sharing.legal.data'),
      safeguards: t('privacy.sharing.legal.safeguards'),
    },
  ];

  const userRights = [
    {
      right: t('privacy.rights.access.title'),
      description: t('privacy.rights.access.description'),
    },
    {
      right: t('privacy.rights.correction.title'),
      description: t('privacy.rights.correction.description'),
    },
    {
      right: t('privacy.rights.deletion.title'),
      description: t('privacy.rights.deletion.description'),
    },
    {
      right: t('privacy.rights.portability.title'),
      description: t('privacy.rights.portability.description'),
    },
    {
      right: t('privacy.rights.restriction.title'),
      description: t('privacy.rights.restriction.description'),
    },
    {
      right: t('privacy.rights.objection.title'),
      description: t('privacy.rights.objection.description'),
    },
  ];

  return (
    <PrivacyPolicyPageSEO>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="container mx-auto px-4 py-16">
            <div className="mx-auto max-w-4xl text-center">
              <Badge
                className="mb-4 bg-white text-primary-800"
                variant="secondary"
              >
                {t('privacy.hero.badge')}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t('privacy.hero.title')}
              </h1>
              <p className="text-primary-100 text-xl md:text-2xl">
                {t('privacy.hero.subtitle')}
              </p>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-16">
          {/* Introduction */}
          <div className="mx-auto mb-16 max-w-4xl">
            <h2 className="mb-6 font-bold text-3xl text-gray-900">
              {t('privacy.introduction.title')}
            </h2>
            <p className="mb-4 text-gray-600 text-lg">
              {t('privacy.introduction.description')}
            </p>
            <p className="text-gray-600 text-lg">
              {t('privacy.introduction.commitment')}
            </p>
          </div>

          {/* Privacy Principles */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-bold text-3xl text-gray-900">
              {t('privacy.principles.title')}
            </h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {privacyPrinciples.map((principle) => (
                <Card
                  className="border-0 bg-white shadow-lg"
                  key={`principle-${crypto.randomUUID()}`}
                >
                  <CardContent className="p-6 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50">
                      {principle.icon}
                    </div>
                    <h3 className="mb-3 font-semibold text-gray-900 text-lg">
                      {principle.title}
                    </h3>
                    <p className="text-gray-600 text-sm">
                      {principle.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Data Collection */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-bold text-3xl text-gray-900">
              {t('privacy.data.title')}
            </h2>
            <div className="space-y-6">
              {dataCategories.map((category) => (
                <Card
                  className="border-0 bg-white shadow-lg"
                  key={`category-${crypto.randomUUID()}`}
                >
                  <CardHeader>
                    <CardTitle className="text-primary-600">
                      {category.category}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="mb-4 text-gray-600">
                      {category.description}
                    </p>
                    <div className="mb-4">
                      <h4 className="mb-2 font-semibold text-gray-900">
                        {t('privacy.data.examples')}:
                      </h4>
                      <ul className="list-inside list-disc space-y-1 text-gray-600">
                        {category.examples.map((example) => (
                          <li key={`example-${crypto.randomUUID()}`}>
                            {example}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="mb-2 font-semibold text-gray-900">
                        {t('privacy.data.purpose')}:
                      </h4>
                      <p className="text-gray-600">{category.purpose}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Data Sharing */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-bold text-3xl text-gray-900">
              {t('privacy.sharing.title')}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-200 bg-white">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-200 p-3 text-left font-semibold text-gray-900">
                      {t('privacy.sharing.table.partner')}
                    </th>
                    <th className="border border-gray-200 p-3 text-left font-semibold text-gray-900">
                      {t('privacy.sharing.table.purpose')}
                    </th>
                    <th className="border border-gray-200 p-3 text-left font-semibold text-gray-900">
                      {t('privacy.sharing.table.data')}
                    </th>
                    <th className="border border-gray-200 p-3 text-left font-semibold text-gray-900">
                      {t('privacy.sharing.table.safeguards')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {dataSharing.map((sharing) => (
                    <tr key={`sharing-${crypto.randomUUID()}`}>
                      <td className="border border-gray-200 p-3 font-medium text-gray-900">
                        {sharing.partner}
                      </td>
                      <td className="border border-gray-200 p-3 text-gray-600">
                        {sharing.purpose}
                      </td>
                      <td className="border border-gray-200 p-3 text-gray-600">
                        {sharing.data}
                      </td>
                      <td className="border border-gray-200 p-3 text-gray-600">
                        {sharing.safeguards}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* User Rights */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-bold text-3xl text-gray-900">
              {t('privacy.rights.title')}
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {userRights.map((right) => (
                <Card
                  className="border-0 bg-white shadow-lg"
                  key={`right-${crypto.randomUUID()}`}
                >
                  <CardContent className="p-6">
                    <h3 className="mb-3 font-semibold text-primary-600 text-lg">
                      {right.right}
                    </h3>
                    <p className="text-gray-600">{right.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Contact Information */}
          <div className="mx-auto max-w-2xl text-center">
            <Card className="border-0 bg-primary-50">
              <CardContent className="p-8">
                <h3 className="mb-4 font-bold text-2xl text-gray-900">
                  {t('privacy.contact.title')}
                </h3>
                <p className="mb-6 text-gray-600">
                  {t('privacy.contact.description')}
                </p>
                <div className="space-y-2 text-gray-600">
                  <p>
                    <strong>{t('privacy.contact.email')}:</strong>{' '}
                    {t('privacy.contact.emailValue')}
                  </p>
                  <p>
                    <strong>{t('privacy.contact.address')}:</strong>{' '}
                    {t('privacy.contact.addressValue')}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PrivacyPolicyPageSEO>
  );
};

export default PrivacyPolicyPage;
