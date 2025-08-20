import { Link } from '@tanstack/react-router';
import {
  BookOpen,
  Briefcase,
  Facebook,
  Instagram,
  Linkedin,
  MessageSquare,
  Users,
} from 'lucide-react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { canAccessCommunity, canSubmitFeedback } from '../../utils/auth-utils';

const Footer: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <footer className="bg-gray-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Company Info */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg text-white">
              {t('footer.company.title', 'BackpackerPortal')}
            </h3>
            <p className="text-gray-300 text-sm">
              {t(
                'footer.company.description',
                'Your gateway to jobs, vehicles, and community of travelers around the world.'
              )}
            </p>
            <div className="flex space-x-4">
              <a
                className="text-gray-400 transition-colors hover:text-white"
                href="https://instagram.com/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                className="text-gray-400 transition-colors hover:text-white"
                href="https://facebook.com/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                className="text-gray-400 transition-colors hover:text-white"
                href="https://linkedin.com/company/backpackerportal"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg text-white">
              {t('footer.quickLinks.title', 'Rychlé odkazy')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="flex items-center gap-2 transition-colors hover:text-white"
                  to="/jobs"
                >
                  <Briefcase className="h-4 w-4" />
                  {t('navigation.jobs', 'Práce')}
                </Link>
              </li>
              <li>
                <Link
                  className="flex items-center gap-2 transition-colors hover:text-white"
                  to="/vehicles"
                >
                  <BookOpen className="h-4 w-4" />
                  {t('navigation.vehicles', 'Vozidla')}
                </Link>
              </li>
              {canAccessCommunity(currentUser) && (
                <li>
                  <Link
                    className="flex items-center gap-2 transition-colors hover:text-white"
                    to="/community"
                  >
                    <Users className="h-4 w-4" />
                    {t('navigation.community', 'Komunita')}
                  </Link>
                </li>
              )}
              {canSubmitFeedback(currentUser) && (
                <li>
                  <Link
                    className="flex items-center gap-2 transition-colors hover:text-white"
                    to="/feedback"
                  >
                    <MessageSquare className="h-4 w-4" />
                    {t('navigation.feedback', 'Feedback')}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* About & Legal */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg text-white">
              {t('footer.about.title', 'O nás')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/info/about"
                >
                  {t('footer.about.aboutUs', 'O nás')}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/info/contact"
                >
                  {t('footer.about.contact', 'Kontakt')}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/info/help"
                >
                  {t('footer.about.help', 'Nápověda')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg text-white">
              {t('footer.legal.title', 'Právní informace')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/legal/privacy-policy"
                >
                  {t('footer.legal.privacy', 'Ochrana osobních údajů')}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/legal/terms-of-service"
                >
                  {t('footer.legal.terms', 'Podmínky použití')}
                </Link>
              </li>
              <li>
                <Link
                  className="text-gray-300 transition-colors hover:text-white"
                  to="/legal/cookies"
                >
                  {t('footer.legal.cookies', 'Cookies')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 border-gray-800 border-t pt-8">
          <div className="flex flex-col items-center justify-between gap-4 text-center text-gray-400 text-sm md:flex-row">
            <p>
              © {new Date().getFullYear()} BackpackerPortal.{' '}
              {t('footer.copyright', 'Všechna práva vyhrazena.')}
            </p>
            <p>
              {t('footer.madeWith', 'Vytvořeno s')} ❤️{' '}
              {t('footer.forTravelers', 'pro cestovatele')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
