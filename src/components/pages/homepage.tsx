import { Link } from '@tanstack/react-router';
import {
  BookOpen,
  Briefcase,
  MapPin,
  MessageSquare,
  Search,
  Settings,
  Upload,
  Users,
  Zap,
} from 'lucide-react';
import type React from 'react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth/auth-context';
import { canAccessCommunity, canSubmitFeedback } from '../../utils/auth-utils';
import { SEOWrapper } from '../seo/seo-wrapper';
import { Button } from '../ui/button';
import Image from '../ui/image';

type HomepageProps = {
  onShowAuthModal?: (mode: 'login' | 'register') => void;
};

const Homepage: React.FC<HomepageProps> = ({ onShowAuthModal }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  const handleShowAuthModal = useCallback(
    (mode: 'login' | 'register') => {
      if (onShowAuthModal) {
        onShowAuthModal(mode);
      } else {
        // Fallback: try to find auth button and click it
        const authButton = document.querySelector(`[data-auth="${mode}"]`);
        if (authButton instanceof HTMLElement) {
          authButton.click();
        }
      }
    },
    [onShowAuthModal]
  );

  return (
    <SEOWrapper
      description="Connect with fellow travelers worldwide. Find travel jobs, buy/sell vehicles, and join our global backpacker community. Perfect for digital nomads and adventure seekers."
      keywords={[
        'backpacker portal',
        'travel jobs',
        'vehicle marketplace',
        'travel community',
        'digital nomad',
        'work abroad',
        'camper van',
        'backpacking',
      ]}
      ogImage="/images/backpacker.webp"
      ogType="website"
      title="Backpacker Portal - Travel Jobs, Vehicles & Community"
    >
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-primary-50 to-teal-100/30">
        {/* Hero Section */}
        <section className="relative px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="text-center">
              <h1 className="mb-6 font-bold text-4xl text-primary-900 md:text-6xl">
                {t('homepage.hero.title', 'Backpacker Portal')}
              </h1>
              <p className="mx-auto mb-8 max-w-3xl text-primary-700 text-xl md:text-2xl">
                {t(
                  'homepage.hero.subtitle',
                  'Platform for travelers - jobs, vehicle buying and selling, community'
                )}
              </p>

              <div className="flex flex-col justify-center gap-4 sm:flex-row">
                <Button
                  asChild
                  className="bg-primary-600 px-8 py-3 shadow-lg hover:bg-primary-700"
                >
                  <Link to="/jobs">
                    {t('homepage.hero.getStarted', 'Find Jobs')}
                  </Link>
                </Button>
                <Button
                  asChild
                  className="border-primary-600 px-8 py-3 text-primary-600 hover:bg-primary-50"
                  variant="outline"
                >
                  <Link to="/vehicles">
                    {t('homepage.hero.learnMore', 'Buy Vehicles')}
                  </Link>
                </Button>
              </div>

              {!currentUser && (
                <div className="mt-8 rounded-lg bg-white/80 p-4 shadow-lg backdrop-blur-sm">
                  <p className="mb-3 text-primary-700">
                    {t('homepage.hero.guestPrompt', 'Want more options?')}
                  </p>
                  <Button
                    className="bg-primary-600 hover:bg-primary-700"
                    onClick={() => handleShowAuthModal('register')}
                  >
                    {t('homepage.hero.guestSignUp', 'Sign up for free')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Core Features Section */}
        <section className="bg-white/70 py-16 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <h2 className="mb-4 font-bold text-3xl text-primary-900 md:text-4xl">
                {t('homepage.features.title', 'What we do')}
              </h2>
              <p className="mx-auto max-w-2xl text-primary-700 text-xl">
                {t('homepage.features.subtitle', 'Hlavní funkce platformy')}
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {/* Jobs - Available for everyone */}
              <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
                  <Briefcase className="h-8 w-8 text-primary-700" />
                </div>
                <h3 className="mb-3 font-semibold text-lg text-primary-900">
                  {t('homepage.features.jobs.title', 'Práce')}
                </h3>
                <p className="mb-4 text-primary-700 text-sm">
                  {t(
                    'homepage.features.jobs.description',
                    'Hledejte práci při cestování po celém světě'
                  )}
                </p>
                <Link to="/jobs">
                  <Button
                    className="w-full bg-primary-600 hover:bg-primary-700"
                    size="sm"
                  >
                    {t('homepage.features.jobs.cta', 'Procházet nabídky')}
                  </Button>
                </Link>
              </div>

              {/* Vehicles - Available for everyone */}
              <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
                  <BookOpen className="h-8 w-8 text-primary-700" />
                </div>
                <h3 className="mb-3 font-semibold text-lg text-primary-900">
                  {t('homepage.features.vehicles.title', 'Vozidla')}
                </h3>
                <p className="mb-4 text-primary-700 text-sm">
                  {t(
                    'homepage.features.vehicles.description',
                    'Nakupujte a prodávejte vozidla pro cestování'
                  )}
                </p>
                <Link to="/vehicles">
                  <Button
                    className="w-full bg-primary-600 hover:bg-primary-700"
                    size="sm"
                  >
                    {t('homepage.features.vehicles.cta', 'Procházet vozidla')}
                  </Button>
                </Link>
              </div>

              {/* Travel Planning - Available for everyone */}
              <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
                  <MapPin className="h-8 w-8 text-primary-700" />
                </div>
                <h3 className="mb-3 font-semibold text-lg text-primary-900">
                  {t('homepage.features.travel.title', 'Plánování cest')}
                </h3>
                <p className="mb-4 text-primary-700 text-sm">
                  {t(
                    'homepage.features.travel.description',
                    'Plánujte své cesty a sdílejte je s ostatními'
                  )}
                </p>
                <Link to="/travel">
                  <Button
                    className="w-full bg-primary-600 hover:bg-primary-700"
                    size="sm"
                  >
                    {t('homepage.features.travel.cta', 'Plánovat')}
                  </Button>
                </Link>
              </div>

              {/* Community - Only for authenticated users */}
              {canAccessCommunity(currentUser) && (
                <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
                    <Users className="h-8 w-8 text-primary-700" />
                  </div>
                  <h3 className="mb-3 font-semibold text-lg text-primary-900">
                    {t('homepage.features.community.title', 'Komunita')}
                  </h3>
                  <p className="mb-4 text-primary-700 text-sm">
                    {t(
                      'homepage.features.community.description',
                      'Spojte se s ostatními cestovateli'
                    )}
                  </p>
                  <Link to="/community">
                    <Button
                      className="w-full bg-primary-600 hover:bg-primary-700"
                      size="sm"
                    >
                      {t('homepage.features.community.cta', 'Připojit se')}
                    </Button>
                  </Link>
                </div>
              )}

              {/* Feedback - Only for authenticated users */}
              {canSubmitFeedback(currentUser) && (
                <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
                    <MessageSquare className="h-8 w-8 text-primary-700" />
                  </div>
                  <h3 className="mb-3 font-semibold text-lg text-primary-900">
                    {t('homepage.features.feedback.title', 'Feedback')}
                  </h3>
                  <p className="mb-4 text-primary-700 text-sm">
                    {t(
                      'homepage.features.feedback.description',
                      'Podělte se o své zkušenosti'
                    )}
                  </p>
                  <Link to="/feedback">
                    <Button
                      className="w-full bg-primary-600 hover:bg-primary-700"
                      size="sm"
                    >
                      {t('homepage.features.feedback.cta', 'Přidat')}
                    </Button>
                  </Link>
                </div>
              )}

              {/* Guest Features - Show what they can unlock */}
              {!currentUser && (
                <div className="rounded-lg border border-primary-100 bg-gradient-to-br from-primary-50 to-primary-100 p-6 text-center shadow-soft">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-200">
                    <Zap className="h-8 w-8 text-primary-600" />
                  </div>
                  <h3 className="mb-3 font-semibold text-lg text-primary-800">
                    {t('homepage.features.guest.title', 'Více možností')}
                  </h3>
                  <p className="mb-4 text-primary-700 text-sm">
                    {t(
                      'homepage.features.guest.description',
                      'Registrací získáte přístup ke komunitě, feedbacku a dalším funkcím'
                    )}
                  </p>
                  <Button
                    className="w-full border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                    onClick={() => handleShowAuthModal('register')}
                    size="sm"
                    variant="outline"
                  >
                    {t('homepage.features.guest.cta', 'Registrovat se')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Vehicle Marketplace Section */}
        <section className="bg-gradient-to-r from-primary-50 to-teal-50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <h2 className="mb-4 font-bold text-3xl text-primary-900 md:text-4xl">
                {t('homepage.marketplace.title', 'Trh s vozidly')}
              </h2>
              <p className="mx-auto max-w-2xl text-primary-700 text-xl">
                {t(
                  'homepage.marketplace.subtitle',
                  'Nakupujte a prodávejte vozidla pro cestování'
                )}
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {/* Buy Vehicles */}
              <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                  <Search className="h-8 w-8 text-primary-600" />
                </div>
                <h3 className="mb-3 font-semibold text-lg text-primary-900">
                  {t('homepage.marketplace.buy.title', 'Nakupujte')}
                </h3>
                <p className="mb-4 text-primary-700 text-sm">
                  {t(
                    'homepage.marketplace.buy.description',
                    'Procházejte nabídky vozidel od ostatních cestovatelů'
                  )}
                </p>
                <Link to="/vehicles">
                  <Button
                    className="w-full bg-primary-600 hover:bg-primary-700"
                    size="sm"
                  >
                    {t('homepage.marketplace.buy.cta', 'Procházet nabídky')}
                  </Button>
                </Link>
              </div>

              {/* Sell Vehicles - Only for authenticated users */}
              {currentUser ? (
                <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                    <Upload className="h-8 w-8 text-primary-600" />
                  </div>
                  <h3 className="mb-3 font-semibold text-lg text-primary-900">
                    {t('homepage.marketplace.sell.title', 'Prodávejte')}
                  </h3>
                  <p className="mb-4 text-primary-700 text-sm">
                    {t(
                      'homepage.marketplace.sell.description',
                      'Vystavte své vozidlo na prodej'
                    )}
                  </p>
                  <Link to="/vehicles/create">
                    <Button
                      className="w-full bg-primary-600 hover:bg-primary-700"
                      size="sm"
                    >
                      {t('homepage.marketplace.sell.cta', 'Vystavit vozidlo')}
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="rounded-lg border border-primary-100 bg-gradient-to-br from-primary-50 to-primary-100 p-6 text-center shadow-soft">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-200">
                    <Upload className="h-8 w-8 text-primary-600" />
                  </div>
                  <h3 className="mb-3 font-semibold text-lg text-primary-800">
                    {t('homepage.marketplace.sell.title', 'Prodávejte')}
                  </h3>
                  <p className="mb-4 text-primary-700 text-sm">
                    {t(
                      'homepage.marketplace.sell.description',
                      'Vystavte své vozidlo na prodej'
                    )}
                  </p>
                  <Button
                    className="w-full border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                    onClick={() => handleShowAuthModal('register')}
                    size="sm"
                    variant="outline"
                  >
                    {t('homepage.marketplace.sell.cta', 'Registrovat se')}
                  </Button>
                </div>
              )}

              {/* My Vehicles - Only for authenticated users */}
              {currentUser ? (
                <div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft transition-all duration-300 hover:border-primary-300 hover:shadow-medium">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                    <Settings className="h-8 w-8 text-primary-600" />
                  </div>
                  <h3 className="mb-3 font-semibold text-lg text-primary-900">
                    {t('homepage.marketplace.manage.title', 'Spravujte')}
                  </h3>
                  <p className="mb-4 text-primary-700 text-sm">
                    {t(
                      'homepage.marketplace.manage.description',
                      'Spravujte svá vozidla a inzeráty'
                    )}
                  </p>
                  <Link to="/vehicles/my">
                    <Button
                      className="w-full bg-primary-600 hover:bg-primary-700"
                      size="sm"
                    >
                      {t('homepage.marketplace.manage.cta', 'Moje vozidla')}
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="rounded-lg border border-primary-100 bg-gradient-to-br from-primary-50 to-primary-100 p-6 text-center shadow-soft">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-200">
                    <Settings className="h-8 w-8 text-primary-600" />
                  </div>
                  <h3 className="mb-3 font-semibold text-lg text-primary-800">
                    {t('homepage.marketplace.manage.title', 'Spravujte')}
                  </h3>
                  <p className="mb-4 text-primary-700 text-sm">
                    {t(
                      'homepage.marketplace.manage.description',
                      'Spravujte svá vozidla a inzeráty'
                    )}
                  </p>
                  <Button
                    className="w-full border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                    onClick={() => handleShowAuthModal('register')}
                    size="sm"
                    variant="outline"
                  >
                    {t('homepage.marketplace.manage.cta', 'Registrovat se')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Demo Section */}
        <section className="bg-white/80 py-16 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <h2 className="mb-4 font-bold text-3xl text-primary-900">
                {t('homepage.demo.title', 'Ukázka funkcí')}
              </h2>
              <p className="mx-auto max-w-2xl text-primary-700 text-xl">
                {t('homepage.demo.subtitle', 'Vyzkoušejte si, co umíme')}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {/* Jobs Demo */}
              <div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
                <Image
                  alt="Jobs demo"
                  className="h-48 w-full object-cover"
                  fallbackSrc="/assets/images/jobs.webp"
                  lazy={true}
                  src="/assets/images/jobs.webp"
                  webpSrc="/assets/images/jobs.webp"
                />
                <div className="p-4">
                  <h3 className="font-semibold text-primary-900">
                    {t('homepage.demo.jobs.title', 'Práce při cestování')}
                  </h3>
                  <p className="text-primary-700 text-sm">
                    {t(
                      'homepage.demo.jobs.description',
                      'Najděte práci po celém světě'
                    )}
                  </p>
                  <Link className="mt-2 inline-block" to="/jobs">
                    <Button
                      className="border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                      size="sm"
                      variant="outline"
                    >
                      {t('homepage.demo.jobs.cta', 'Procházet')}
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Vehicles Demo */}
              <div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
                <Image
                  alt="Vehicles demo"
                  className="h-48 w-full object-cover"
                  fallbackSrc="/assets/images/camper.webp"
                  lazy={true}
                  src="/assets/images/camper.webp"
                  webpSrc="/assets/images/camper.webp"
                />
                <div className="p-4">
                  <h3 className="font-semibold text-primary-900">
                    {t('homepage.demo.vehicles.title', 'Trh s vozidly')}
                  </h3>
                  <p className="text-primary-700 text-sm">
                    {t(
                      'homepage.demo.vehicles.description',
                      'Nakupujte a prodávejte vozidla'
                    )}
                  </p>
                  <Link className="mt-2 inline-block" to="/vehicles">
                    <Button
                      className="border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                      size="sm"
                      variant="outline"
                    >
                      {t('homepage.demo.vehicles.cta', 'Procházet')}
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Community Demo - Only for authenticated users */}
              {currentUser ? (
                <div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
                  <Image
                    alt="Community demo"
                    className="h-48 w-full object-cover"
                    fallbackSrc="/assets/images/backpacker.webp"
                    lazy={true}
                    src="/assets/images/backpacker.webp"
                    webpSrc="/assets/images/backpacker.webp"
                  />
                  <div className="p-4">
                    <h3 className="font-semibold text-primary-900">
                      {t(
                        'homepage.demo.community.title',
                        'Komunita cestovatelů'
                      )}
                    </h3>
                    <p className="text-primary-700 text-sm">
                      {t(
                        'homepage.demo.community.description',
                        'Spojte se s ostatními'
                      )}
                    </p>
                    <Link className="mt-2 inline-block" to="/community">
                      <Button
                        className="border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                        size="sm"
                        variant="outline"
                      >
                        {t('homepage.demo.community.cta', 'Připojit se')}
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
                  <Image
                    alt="Community demo"
                    className="h-48 w-full object-cover"
                    fallbackSrc="/assets/images/backpacker.webp"
                    lazy={true}
                    src="/assets/images/backpacker.webp"
                    webpSrc="/assets/images/backpacker.webp"
                  />
                  <div className="p-4">
                    <h3 className="font-semibold text-primary-900">
                      {t(
                        'homepage.demo.community.title',
                        'Komunita cestovatelů'
                      )}
                    </h3>
                    <p className="text-primary-700 text-sm">
                      {t(
                        'homepage.demo.community.description',
                        'Spojte se s ostatními'
                      )}
                    </p>
                    <Button
                      className="mt-2 border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                      onClick={() => handleShowAuthModal('register')}
                      size="sm"
                      variant="outline"
                    >
                      {t('homepage.demo.community.cta', 'Registrovat se')}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-primary-100 border-t bg-gradient-to-r from-primary-50 to-teal-50 py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="mb-4 font-bold text-3xl text-primary-900 md:text-4xl">
              {t('homepage.cta.title', 'Začněte hned')}
            </h2>
            <p className="mb-8 text-primary-700 text-xl">
              {t(
                'homepage.cta.subtitle',
                'Práce, nákup vozidel nebo připojení ke komunitě'
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/jobs">
                <Button
                  className="bg-primary-600 hover:bg-primary-700"
                  size="lg"
                >
                  {t('navigation.jobs', 'Práce')}
                </Button>
              </Link>
              <Link to="/vehicles">
                <Button
                  className="border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                  size="lg"
                  variant="outline"
                >
                  {t('navigation.vehicles', 'Vozidla')}
                </Button>
              </Link>
              <Link to="/travel">
                <Button
                  className="border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                  size="lg"
                  variant="outline"
                >
                  {t('navigation.travel', 'Cesty')}
                </Button>
              </Link>
              {canAccessCommunity(currentUser) && (
                <Link to="/community">
                  <Button
                    className="border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                    size="lg"
                    variant="outline"
                  >
                    {t('navigation.community', 'Komunita')}
                  </Button>
                </Link>
              )}
              {canSubmitFeedback(currentUser) && (
                <Link to="/feedback">
                  <Button
                    className="border-primary-300 text-primary-700 hover:border-primary-400 hover:bg-primary-50"
                    size="lg"
                    variant="outline"
                  >
                    {t('navigation.feedback', 'Feedback')}
                  </Button>
                </Link>
              )}
            </div>

            {/* Guest CTA */}
            {!currentUser && (
              <div className="mt-8 border-primary-200 border-t pt-8">
                <p className="mb-4 text-lg text-primary-600">
                  {t('homepage.cta.guestPrompt', 'Chcete více možností?')}
                </p>
                <Button
                  className="bg-primary-600 hover:bg-primary-700"
                  onClick={() => handleShowAuthModal('register')}
                  size="lg"
                >
                  {t('homepage.cta.guestSignUp', 'Registrovat se zdarma')}
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </SEOWrapper>
  );
};

export default Homepage;
