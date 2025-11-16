import { Badge } from '@ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import {
  AlertTriangle,
  CheckCircle,
  FileText,
  Info,
  Mail,
  Phone,
  Shield,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { generateId } from '@/utils/utils';
import { TermsOfServicePageSEO } from '../../components/seo/seo-wrapper';

const TermsOfServicePage: React.FC = () => {
  const { t } = useTranslation();

  const lastUpdated = '2025-08-20';

  const sections = [
    {
      icon: <Info className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.acceptance.title', 'Acceptance of terms'),
      content: [
        t(
          'terms.sections.acceptance.usage',
          'By using BackpackerPortal you agree to these terms'
        ),
        t(
          'terms.sections.acceptance.age',
          'You must be over 18 years old or have parental consent'
        ),
        t(
          'terms.sections.acceptance.legal',
          'You must have the right to enter into legal obligations'
        ),
        t(
          'terms.sections.acceptance.changes',
          'You agree that terms may be changed'
        ),
      ],
    },
    {
      icon: <UserCheck className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.userObligations.title', 'User obligations'),
      content: [
        t(
          'terms.sections.userObligations.truthful',
          'Provide truthful and accurate information'
        ),
        t(
          'terms.sections.userObligations.respectful',
          'Behave respectfully to other users'
        ),
        t(
          'terms.sections.userObligations.legal',
          'Do not violate laws or third-party rights'
        ),
        t(
          'terms.sections.userObligations.security',
          'Protect your login credentials'
        ),
        t(
          'terms.sections.userObligations.content',
          'Do not send inappropriate or illegal content'
        ),
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.prohibited.title', 'Prohibited activities'),
      content: [
        t(
          'terms.sections.prohibited.spam',
          'Spamming or harassing other users'
        ),
        t(
          'terms.sections.prohibited.fraud',
          'Fraudulent behavior or deception'
        ),
        t(
          'terms.sections.prohibited.illegal',
          'Offering illegal services or goods'
        ),
        t(
          'terms.sections.prohibited.hacking',
          'Attempts to gain unauthorized access to the system'
        ),
        t(
          'terms.sections.prohibited.violence',
          'Violence, hatred or discrimination'
        ),
      ],
    },
    {
      icon: <CheckCircle className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.allowed.title', 'Allowed activities'),
      content: [
        t('terms.sections.allowed.jobs', 'Finding and offering jobs'),
        t('terms.sections.allowed.vehicles', 'Vehicle rental and sale'),
        t(
          'terms.sections.allowed.community',
          'Connecting with the traveler community'
        ),
        t(
          'terms.sections.allowed.communication',
          'Communication with other users'
        ),
        t('terms.sections.allowed.feedback', 'Providing feedback'),
      ],
    },
    {
      icon: <AlertTriangle className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.disclaimer.title', 'Disclaimer'),
      content: [
        t(
          'terms.sections.disclaimer.service',
          "We provide services 'as is' without warranty"
        ),
        t(
          'terms.sections.disclaimer.accuracy',
          'We do not guarantee the accuracy of information from users'
        ),
        t(
          'terms.sections.disclaimer.thirdParty',
          'We are not responsible for third-party actions'
        ),
        t(
          'terms.sections.disclaimer.damages',
          'We are not liable for indirect damages'
        ),
      ],
    },
    {
      icon: <XCircle className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.termination.title', 'Account termination'),
      content: [
        t(
          'terms.sections.termination.violation',
          'We may terminate your account for violations of these terms'
        ),
        t(
          'terms.sections.termination.inactive',
          'Inactive accounts may be deactivated'
        ),
        t(
          'terms.sections.termination.request',
          'You can request account deletion'
        ),
        t(
          'terms.sections.termination.data',
          'Your data will be deleted within 30 days'
        ),
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.ugc.title', 'User-generated content & license'),
      content: [
        t(
          'terms.sections.ugc.ownership',
          'You retain ownership of content you post; by posting you grant us a non-exclusive, worldwide, royalty-free license to host, store, reproduce, and display it for the purpose of operating and improving the service'
        ),
        t(
          'terms.sections.ugc.rights',
          'You represent you have all rights to the content you submit and that it does not infringe third-party rights'
        ),
        t(
          'terms.sections.ugc.removal',
          'We may remove content that violates these Terms or applicable law'
        ),
      ],
    },
    {
      icon: <FileText className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.payments.title', 'Payments & fees'),
      content: [
        t(
          'terms.sections.payments.platform',
          'Some features may be subject to fees; where applicable, prices and taxes are shown before purchase'
        ),
        t(
          'terms.sections.payments.refunds',
          'Refunds, if any, are handled according to the policy communicated at purchase time and applicable consumer law'
        ),
        t(
          'terms.sections.payments.thirdparty',
          'Payments may be processed by third‑party providers; we are not liable for their errors beyond what the law mandates'
        ),
      ],
    },
    {
      icon: <Info className="h-6 w-6 text-primary-600" />,
      title: t(
        'terms.sections.governingLaw.title',
        'Governing law & jurisdiction'
      ),
      content: [
        t(
          'terms.sections.governingLaw.law',
          'These Terms are governed by the laws of the Czech Republic, without regard to conflict of law principles'
        ),
        t(
          'terms.sections.governingLaw.courts',
          'Any disputes will be resolved by the competent courts of the Czech Republic unless mandatory consumer laws grant you different rights'
        ),
      ],
    },
    {
      icon: <CheckCircle className="h-6 w-6 text-primary-600" />,
      title: t('terms.sections.misc.title', 'Miscellaneous'),
      content: [
        t(
          'terms.sections.misc.severability',
          'If any provision is found invalid or unenforceable, the remaining provisions remain in full force and effect'
        ),
        t(
          'terms.sections.misc.assignment',
          'You may not assign these Terms without our consent; we may assign them in connection with a merger, acquisition, or sale of assets'
        ),
        t(
          'terms.sections.misc.changes',
          'We will notify you of material changes to these Terms in advance; continued use after the effective date constitutes acceptance'
        ),
      ],
    },
  ];

  const contactInfo = [
    {
      icon: <Mail className="h-5 w-5 text-primary-600" />,
      title: t('terms.contact.email.title', 'Email'),
      value: 'legal@backpackerportal.com',
    },
    {
      icon: <Phone className="h-5 w-5 text-primary-600" />,
      title: t('terms.contact.phone.title', 'Telefon'),
      value: '+420 123 456 789',
    },
  ];

  return (
    <TermsOfServicePageSEO>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="container mx-auto px-4 py-16">
            <div className="mx-auto max-w-4xl text-center">
              <Badge
                className="mb-4 bg-white text-primary-800"
                variant="secondary"
              >
                {t('terms.hero.badge', 'Terms of use')}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t('terms.hero.title', 'Terms of use')}
              </h1>
              <p className="text-primary-100 text-xl md:text-2xl">
                {t(
                  'terms.hero.subtitle',
                  'Read the rules and terms of use for BackpackerPortal'
                )}
              </p>
              <div className="mt-6 text-primary-200">
                {t('terms.hero.lastUpdated', 'Last update')}: {lastUpdated}
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-16">
          {/* Introduction */}
          <div className="mx-auto mb-16 max-w-4xl">
            <Card>
              <CardContent className="p-8">
                <div className="mb-6 flex items-start gap-4">
                  <FileText className="mt-1 h-8 w-8 text-primary-600" />
                  <div>
                    <h2 className="mb-4 font-bold text-2xl text-gray-900">
                      {t('terms.introduction.title', 'Introduction')}
                    </h2>
                    <p className="mb-4 text-gray-600">
                      {t(
                        'terms.introduction.description',
                        "These terms of use (hereinafter referred to as 'Terms') regulate your use of the BackpackerPortal platform and all related services. By using our services, you agree to these terms."
                      )}
                    </p>
                    <p className="text-gray-600">
                      {t(
                        'terms.introduction.important',
                        'Important: These Terms constitute a legally binding agreement between you and BackpackerPortal. Please read them carefully before using our services.'
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Sections */}
          <div className="mx-auto max-w-6xl space-y-8">
            {sections.map((section) => (
              <Card key={`terms-section-${generateId()}`}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    {section.icon}
                    {section.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {section.content.map((item) => (
                      <li
                        className="flex items-start gap-3"
                        key={`terms-item-${generateId()}`}
                      >
                        <div className="mt-2 h-2 w-2 flex-shrink-0 rounded-full bg-primary-600" />
                        <span className="text-gray-700">{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Intellectual Property */}
          <div className="mx-auto mt-16 max-w-4xl">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <FileText className="h-6 w-6 text-primary-600" />
                  {t(
                    'terms.intellectualProperty.title',
                    'Intellectual Property'
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-gray-700">
                    {t(
                      'terms.intellectualProperty.description',
                      'All texts, images, logos, design and software on BackpackerPortal are protected by copyright and other intellectual property rights.'
                    )}
                  </p>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg bg-blue-50 p-4">
                      <h4 className="mb-2 font-semibold text-blue-900">
                        {t(
                          'terms.intellectualProperty.youKeep.title',
                          'What you keep'
                        )}
                      </h4>
                      <ul className="space-y-1 text-blue-700 text-sm">
                        <li>
                          •{' '}
                          {t(
                            'terms.intellectualProperty.youKeep.content',
                            'Content you create'
                          )}
                        </li>
                        <li>
                          •{' '}
                          {t(
                            'terms.intellectualProperty.youKeep.photos',
                            'Your photos and videos'
                          )}
                        </li>
                        <li>
                          •{' '}
                          {t(
                            'terms.intellectualProperty.youKeep.profile',
                            'Your profile and information'
                          )}
                        </li>
                      </ul>
                    </div>
                    <div className="rounded-lg bg-green-50 p-4">
                      <h4 className="mb-2 font-semibold text-green-900">
                        {t(
                          'terms.intellectualProperty.weKeep.title',
                          'What we keep'
                        )}
                      </h4>
                      <ul className="space-y-1 text-green-700 text-sm">
                        <li>
                          •{' '}
                          {t(
                            'terms.intellectualProperty.weKeep.platform',
                            'The platform and software'
                          )}
                        </li>
                        <li>
                          •{' '}
                          {t(
                            'terms.intellectualProperty.weKeep.branding',
                            'The brand and design'
                          )}
                        </li>
                        <li>
                          •{' '}
                          {t(
                            'terms.intellectualProperty.weKeep.analytics',
                            'Analytical data'
                          )}
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Limitation of Liability */}
          <div className="mx-auto mt-16 max-w-4xl">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-primary-600" />
                  {t('terms.liability.title', 'Limitation of Liability')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-gray-700">
                    {t(
                      'terms.liability.description',
                      'BackpackerPortal is not liable for damages resulting from the use of our services, including but not limited to:'
                    )}
                  </p>
                  <ul className="space-y-2 text-gray-700">
                    <li>
                      •{' '}
                      {t(
                        'terms.liability.items.technical',
                        'Technical issues or service interruptions'
                      )}
                    </li>
                    <li>
                      •{' '}
                      {t(
                        'terms.liability.items.userContent',
                        'Content created by other users'
                      )}
                    </li>
                    <li>
                      •{' '}
                      {t(
                        'terms.liability.items.thirdParty',
                        'Actions of third parties or partners'
                      )}
                    </li>
                    <li>
                      •{' '}
                      {t(
                        'terms.liability.items.dataLoss',
                        'Loss or damage to data'
                      )}
                    </li>
                    <li>
                      •{' '}
                      {t(
                        'terms.liability.items.indirect',
                        'Indirect or consequential damages'
                      )}
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Contact Information */}
          <div className="mx-auto mt-16 max-w-4xl">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">
                  {t('terms.contact.title', 'Contact for legal questions')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-6 text-gray-700">
                  {t(
                    'terms.contact.description',
                    'If you have any questions regarding these terms of use or need legal advice, please do not hesitate to contact us:'
                  )}
                </p>
                <div className="grid gap-6 md:grid-cols-2">
                  {contactInfo.map((info) => (
                    <div
                      className="flex items-center gap-3"
                      key={`contact-info-${generateId()}`}
                    >
                      {info.icon}
                      <div>
                        <h4 className="font-semibold text-gray-900">
                          {info.title}
                        </h4>
                        <p className="text-primary-600">{info.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Updates Notice */}
          <div className="mx-auto mt-16 max-w-4xl">
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <h3 className="mb-3 font-semibold text-gray-900 text-lg">
                    {t('terms.updates.title', 'Terms updates')}
                  </h3>
                  <p className="text-gray-600">
                    {t(
                      'terms.updates.description',
                      'We may update these terms from time to time. We will inform you about significant changes by email or on the platform. By continuing to use the services, you agree to the updated terms.'
                    )}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </TermsOfServicePageSEO>
  );
};

export default TermsOfServicePage;
