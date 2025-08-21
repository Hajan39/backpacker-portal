import { useNavigate } from '@tanstack/react-router';
import {
  Building,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  User,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ContactPageSEO } from '../seo/seo-wrapper';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';

const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const contactInfo = [
    {
      icon: <Mail className="h-6 w-6 text-primary-600" />,
      title: t('contact.info.email.title', 'Email'),
      value: 'info@backpackerportal.com',
      description: t('contact.info.email.description', 'Write to us anytime'),
    },
    {
      icon: <Phone className="h-6 w-6 text-primary-600" />,
      title: t('contact.info.phone.title', 'Phone'),
      value: '+420 123 456 789',
      description: t('contact.info.phone.description', 'Mon-Fri 9:00-17:00'),
    },
    {
      icon: <MapPin className="h-6 w-6 text-primary-600" />,
      title: t('contact.info.address.title', 'Address'),
      value: 'Prague, Czech Republic',
      description: t('contact.info.address.description', 'Main office'),
    },
    {
      icon: <Clock className="h-6 w-6 text-primary-600" />,
      title: t('contact.info.hours.title', 'Opening Hours'),
      value: 'Mon-Fri 9:00-17:00',
      description: t('contact.info.hours.description', 'CET/CEST'),
    },
  ];

  const departments = [
    {
      icon: <User className="h-5 w-5 text-primary-600" />,
      title: t('contact.departments.support.title', 'User Support'),
      email: 'support@backpackerportal.com',
      description: t(
        'contact.departments.support.description',
        'Help with using the platform'
      ),
    },
    {
      icon: <Building className="h-5 w-5 text-primary-600" />,
      title: t('contact.departments.business.title', 'Business Cooperation'),
      email: 'business@backpackerportal.com',
      description: t(
        'contact.departments.business.description',
        'Partner programs and collaboration'
      ),
    },
    {
      icon: <MessageSquare className="h-5 w-5 text-primary-600" />,
      title: t(
        'contact.departments.feedback.title',
        'Feedback and Suggestions'
      ),
      email: 'feedback@backpackerportal.com',
      description: t(
        'contact.departments.feedback.description',
        'Your opinions and suggestions for improvement'
      ),
    },
  ];

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    },
    []
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      // TODO: Implement form submission
      console.log('Form submitted:', formData);
      // Reset form
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: '',
      });
    },
    [formData]
  );

  const handleShowFAQ = useCallback(() => {
    navigate({ to: '/faq' });
  }, [navigate]);

  return (
    <ContactPageSEO>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="container mx-auto px-4 py-16">
            <div className="mx-auto max-w-4xl text-center">
              <Badge
                className="mb-4 bg-white text-primary-800"
                variant="secondary"
              >
                {t('contact.hero.badge', 'Kontakt')}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t('contact.hero.title', 'Spojte se s námi')}
              </h1>
              <p className="text-primary-100 text-xl md:text-2xl">
                {t('contact.hero.subtitle', 'Máte otázky? Rádi vám pomůžeme!')}
              </p>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-16">
          <div className="grid gap-12 lg:grid-cols-2">
            {/* Contact Form */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">
                    {t('contact.form.title', 'Napište nám')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form className="space-y-4" onSubmit={handleSubmit}>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label
                          className="mb-2 block font-medium text-gray-700 text-sm"
                          htmlFor="name"
                        >
                          {t('contact.form.name', 'Jméno')} *
                        </label>
                        <Input
                          id="name"
                          name="name"
                          onChange={handleInputChange}
                          placeholder={t(
                            'contact.form.namePlaceholder',
                            'Vaše jméno'
                          )}
                          required
                          type="text"
                          value={formData.name}
                        />
                      </div>
                      <div>
                        <label
                          className="mb-2 block font-medium text-gray-700 text-sm"
                          htmlFor="email"
                        >
                          {t('contact.form.email', 'Email')} *
                        </label>
                        <Input
                          id="email"
                          name="email"
                          onChange={handleInputChange}
                          placeholder={t(
                            'contact.form.emailPlaceholder',
                            'vas@email.com'
                          )}
                          required
                          type="email"
                          value={formData.email}
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        className="mb-2 block font-medium text-gray-700 text-sm"
                        htmlFor="subject"
                      >
                        {t('contact.form.subject', 'Předmět')} *
                      </label>
                      <Input
                        id="subject"
                        name="subject"
                        onChange={handleInputChange}
                        placeholder={t(
                          'contact.form.subjectPlaceholder',
                          'O čem se chcete bavit?'
                        )}
                        required
                        type="text"
                        value={formData.subject}
                      />
                    </div>
                    <div>
                      <label
                        className="mb-2 block font-medium text-gray-700 text-sm"
                        htmlFor="message"
                      >
                        {t('contact.form.message', 'Zpráva')} *
                      </label>
                      <Textarea
                        id="message"
                        name="message"
                        onChange={handleInputChange}
                        placeholder={t(
                          'contact.form.messagePlaceholder',
                          'Napište nám vaši zprávu...'
                        )}
                        required
                        rows={6}
                        value={formData.message}
                      />
                    </div>
                    <Button className="w-full" size="lg" type="submit">
                      <Send className="mr-2 h-4 w-4" />
                      {t('contact.form.send', 'Odeslat zprávu')}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Contact Information */}
            <div className="space-y-8">
              {/* General Contact Info */}
              <div>
                <h3 className="mb-6 font-bold text-2xl text-gray-900">
                  {t('contact.info.title', 'Kontaktní informace')}
                </h3>
                <div className="space-y-4">
                  {contactInfo.map((info) => (
                    <Card key={`contact-${crypto.randomUUID()}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-4">
                          <div className="mt-1 flex-shrink-0">{info.icon}</div>
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {info.title}
                            </h4>
                            <p className="font-medium text-primary-600">
                              {info.value}
                            </p>
                            <p className="text-gray-600 text-sm">
                              {info.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Departments */}
              <div>
                <h3 className="mb-6 font-bold text-2xl text-gray-900">
                  {t('contact.departments.title', 'Oddělení')}
                </h3>
                <div className="space-y-4">
                  {departments.map((dept) => (
                    <Card key={`dept-${crypto.randomUUID()}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-4">
                          <div className="mt-1 flex-shrink-0">{dept.icon}</div>
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {dept.title}
                            </h4>
                            <p className="font-medium text-primary-600">
                              {dept.email}
                            </p>
                            <p className="text-gray-600 text-sm">
                              {dept.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* FAQ Link */}
              <Card>
                <CardContent className="p-6 text-center">
                  <h4 className="mb-2 font-semibold text-gray-900 text-lg">
                    {t('contact.faq.title', 'Často kladené otázky')}
                  </h4>
                  <p className="mb-4 text-gray-600">
                    {t(
                      'contact.faq.description',
                      'Možná najdete odpověď na vaši otázku v našem FAQ'
                    )}
                  </p>
                  <Button
                    className="w-full"
                    onClick={handleShowFAQ}
                    variant="outline"
                  >
                    {t('contact.faq.button', 'Zobrazit FAQ')}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </ContactPageSEO>
  );
};

export default ContactPage;
