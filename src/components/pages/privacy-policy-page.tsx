import {
  Calendar,
  Database,
  Eye,
  FileText,
  Globe,
  Lock,
  Mail,
  Phone,
  Shield,
  UserCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PrivacyPolicyPageSEO } from '../seo/seo-wrapper';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

const PrivacyPolicyPage: React.FC = () => {
  const { t } = useTranslation();

  const lastUpdated = '2024-01-15';

  const sections = [
    {
      icon: <Eye className="h-6 w-6 text-primary-600" />,
      title: t('privacy.sections.dataCollection.title', 'What data we collect'),
      content: [
        t(
          'privacy.sections.dataCollection.personal',
          'Personal data: name, email, phone, date of birth'
        ),
        t(
          'privacy.sections.dataCollection.profile',
          'Profile data: photos, resume, skills'
        ),
        t(
          'privacy.sections.dataCollection.usage',
          'Usage data: logins, activity, preferences'
        ),
        t(
          'privacy.sections.dataCollection.technical',
          'Technical data: IP address, browser type, cookies'
        ),
      ],
    },
    {
      icon: <Database className="h-6 w-6 text-primary-600" />,
      title: t('privacy.sections.dataUsage.title', 'How we use your data'),
      content: [
        t(
          'privacy.sections.dataUsage.service',
          'Providing our services and functions'
        ),
        t(
          'privacy.sections.dataUsage.communication',
          'Communicating with you and providing support'
        ),
        t(
          'privacy.sections.dataUsage.improvement',
          'Improving our services and developing new features'
        ),
        t(
          'privacy.sections.dataUsage.security',
          'Ensuring security and preventing abuse'
        ),
        t('privacy.sections.dataUsage.legal', 'Fulfilling legal obligations'),
      ],
    },
    {
      icon: <Globe className="h-6 w-6 text-primary-600" />,
      title: t('privacy.sections.dataSharing.title', 'Data sharing'),
      content: [
        t(
          'privacy.sections.dataSharing.users',
          'With other platform users (according to your settings)'
        ),
        t(
          'privacy.sections.dataSharing.partners',
          'With our partners and service providers'
        ),
        t(
          'privacy.sections.dataSharing.legal',
          'When required by law or court order'
        ),
        t('privacy.sections.dataSharing.consent', 'With your explicit consent'),
      ],
    },
    {
      icon: <Lock className="h-6 w-6 text-primary-600" />,
      title: t('privacy.sections.dataSecurity.title', 'Data security'),
      content: [
        t(
          'privacy.sections.dataSecurity.encryption',
          'Encryption of sensitive data'
        ),
        t(
          'privacy.sections.dataSecurity.access',
          'Limited access to data only for authorized persons'
        ),
        t(
          'privacy.sections.dataSecurity.monitoring',
          'Regular security audits and monitoring'
        ),
        t('privacy.sections.dataSecurity.backup', 'Data backup and recovery'),
      ],
    },
    {
      icon: <UserCheck className="h-6 w-6 text-primary-600" />,
      title: t('privacy.sections.yourRights.title', 'Your rights'),
      content: [
        t('privacy.sections.yourRights.access', 'Right to access your data'),
        t(
          'privacy.sections.yourRights.correction',
          'Right to correct inaccurate data'
        ),
        t('privacy.sections.yourRights.deletion', 'Right to delete data'),
        t(
          'privacy.sections.yourRights.portability',
          'Right to data portability'
        ),
        t(
          'privacy.sections.yourRights.objection',
          'Right to object to processing'
        ),
        t(
          'privacy.sections.yourRights.withdrawal',
          'Right to withdraw consent'
        ),
      ],
    },
    {
      icon: <Calendar className="h-6 w-6 text-primary-600" />,
      title: t('privacy.sections.dataRetention.title', 'Data retention'),
      content: [
        t(
          'privacy.sections.dataRetention.active',
          'We retain data for the duration of active account use'
        ),
        t(
          'privacy.sections.dataRetention.deletion',
          'After account deletion, we remove data within 30 days'
        ),
        t(
          'privacy.sections.dataRetention.legal',
          'Some data may be retained longer for legal purposes'
        ),
        t(
          'privacy.sections.dataRetention.backup',
          'Backups may be retained for up to 90 days'
        ),
      ],
    },
  ];

  const contactInfo = [
    {
      icon: <Mail className="h-5 w-5 text-primary-600" />,
      title: t('privacy.contact.email.title', 'Email'),
      value: 'privacy@backpackerportal.com',
    },
    {
      icon: <Phone className="h-5 w-5 text-primary-600" />,
      title: t('privacy.contact.phone.title', 'Telefon'),
      value: '+420 123 456 789',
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
                {t('privacy.hero.badge', 'Ochrana osobních údajů')}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t('privacy.hero.title', 'Ochrana osobních údajů')}
              </h1>
              <p className="text-primary-100 text-xl md:text-2xl">
                {t(
                  'privacy.hero.subtitle',
                  'Informace o tom, jak chráníme a zpracováváme vaše údaje'
                )}
              </p>
              <div className="mt-6 text-primary-200">
                {t('privacy.hero.lastUpdated', 'Poslední aktualizace')}:{' '}
                {lastUpdated}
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
                  <Shield className="mt-1 h-8 w-8 text-primary-600" />
                  <div>
                    <h2 className="mb-4 font-bold text-2xl text-gray-900">
                      {t('privacy.introduction.title', 'Úvod')}
                    </h2>
                    <p className="mb-4 text-gray-600">
                      {t(
                        'privacy.introduction.description',
                        "BackpackerPortal (dále jen 'my', 'nás', 'naše') se zavazuje chránit vaše soukromí a osobní údaje. Tato politika ochrany osobních údajů vysvětluje, jak shromažďujeme, používáme, chráníme a sdílíme vaše informace při používání naší platformy."
                      )}
                    </p>
                    <p className="text-gray-600">
                      {t(
                        'privacy.introduction.gdpr',
                        'Tato politika je v souladu s Nařízením Evropského parlamentu a Rady (EU) 2016/679 (GDPR) a dalšími platnými právními předpisy o ochraně osobních údajů.'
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
              <Card key={`privacy-section-${crypto.randomUUID()}`}>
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
                        key={`privacy-item-${crypto.randomUUID()}`}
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

          {/* Cookies Section */}
          <div className="mx-auto mt-16 max-w-4xl">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <FileText className="h-6 w-6 text-primary-600" />
                  {t('privacy.cookies.title', 'Cookies a podobné technologie')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-gray-700">
                    {t(
                      'privacy.cookies.description',
                      'Používáme cookies a podobné technologie pro zlepšení vašeho uživatelského zážitku, analýzu používání našich služeb a personalizaci obsahu.'
                    )}
                  </p>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-lg bg-blue-50 p-4">
                      <h4 className="mb-2 font-semibold text-blue-900">
                        {t(
                          'privacy.cookies.essential.title',
                          'Nezbytné cookies'
                        )}
                      </h4>
                      <p className="text-blue-700 text-sm">
                        {t(
                          'privacy.cookies.essential.description',
                          'Potřebné pro základní funkce platformy'
                        )}
                      </p>
                    </div>
                    <div className="rounded-lg bg-green-50 p-4">
                      <h4 className="mb-2 font-semibold text-green-900">
                        {t(
                          'privacy.cookies.analytics.title',
                          'Analytické cookies'
                        )}
                      </h4>
                      <p className="text-green-700 text-sm">
                        {t(
                          'privacy.cookies.analytics.description',
                          'Pomáhají nám pochopit, jak používáte platformu'
                        )}
                      </p>
                    </div>
                    <div className="rounded-lg bg-purple-50 p-4">
                      <h4 className="mb-2 font-semibold text-purple-900">
                        {t(
                          'privacy.cookies.marketing.title',
                          'Marketingové cookies'
                        )}
                      </h4>
                      <p className="text-purple-700 text-sm">
                        {t(
                          'privacy.cookies.marketing.description',
                          'Používáme je pro personalizaci reklam'
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Contact Information */}
          <div className="mx-auto mt-16 max-w-4xl">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">
                  {t(
                    'privacy.contact.title',
                    'Kontakt pro otázky ohledně ochrany osobních údajů'
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-6 text-gray-700">
                  {t(
                    'privacy.contact.description',
                    'Máte-li jakékoliv otázky ohledně této politiky ochrany osobních údajů nebo chcete uplatnit svá práva, neváhejte nás kontaktovat:'
                  )}
                </p>
                <div className="grid gap-6 md:grid-cols-2">
                  {contactInfo.map((info) => (
                    <div
                      className="flex items-center gap-3"
                      key={`contact-info-${crypto.randomUUID()}`}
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
                    {t('privacy.updates.title', 'Aktualizace této politiky')}
                  </h3>
                  <p className="text-gray-600">
                    {t(
                      'privacy.updates.description',
                      'Tuto politiku můžeme čas od času aktualizovat. O významných změnách vás budeme informovat e-mailem nebo oznámením na platformě.'
                    )}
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
