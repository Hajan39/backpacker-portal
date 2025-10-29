import { useAuth } from '@contexts/auth/auth-context';
import { useMessages } from '@contexts/messages/messages-context';
import EmailVerificationBanner from '@forms/auth/email-verification-banner';
import ForgotPasswordForm from '@forms/auth/forgot-password-form';
import LoginForm from '@forms/auth/login-form';
import RegisterForm from '@forms/auth/register-form';
import { Link } from '@tanstack/react-router';
import { Button } from '@ui/button';
import {
  Bell,
  Briefcase,
  Car,
  Globe,
  Home,
  Info,
  LogIn,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquare,
  Settings,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { canAccessMessenger } from '@/utils/auth-utils';
import { getUserDisplayName } from '@/utils/user-utils';
import LanguageModal from './language-modal';
import Navigation from './navigation';
import NotificationsBell from './notifications-bell';

const Header: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { currentUser, logout } = useAuth();
  const { unreadCount } = useMessages();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<
    'login' | 'register' | 'forgot-password'
  >('login');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  const openAuthModal = (mode: 'login' | 'register' | 'forgot-password') => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  const closeAuthModal = () => {
    setShowAuthModal(false);
    // Reset to login mode when closing
    setAuthMode('login');
  };

  const handleBackToLogin = () => {
    setAuthMode('login');
  };

  const handleLogout = async () => {
    try {
      await logout();
      setShowUserMenu(false);
    } catch (error) {
      console.error(error);
      // Handle logout error silently for now
    }
  };

  const isAuthenticated = !!currentUser;
  const currentLanguage = i18n.language;

  return (
    <>
      <header className="sticky top-0 z-50 border-primary-200 border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Left: Logo and Brand */}
            <div className="flex items-center">
              <Link className="flex items-center gap-2 sm:gap-3" to="/">
                <img
                  alt="BackpackerPortal logo"
                  className="h-8 w-8 rounded-md shadow-soft sm:h-9 sm:w-9"
                  height={32}
                  src="/favicon.png"
                  width={32}
                />
                <span className="font-bold text-lg text-primary-800 sm:text-xl">
                  {t('brand.name')}
                </span>
              </Link>
            </div>

            {/* Center: Navigation Menu - Desktop */}
            <div className="hidden justify-center md:flex">
              <Navigation />
            </div>

            {/* Right: Desktop Notifications, Messages, Auth and Language + Mobile Menu Button */}
            <div className="flex items-center space-x-4">
              {/* Desktop Only: Notifications, Messages, Auth and Language */}
              <div className="hidden items-center space-x-4 md:flex">
                {currentUser && <NotificationsBell />}
                {currentUser && canAccessMessenger(currentUser) && (
                  <Link
                    className="relative inline-flex items-center"
                    to="/me/messages"
                  >
                    <svg
                      className="h-6 w-6 text-gray-600 hover:text-gray-800"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <title>Messages</title>
                      <path
                        d="M8 10h8M8 14h5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                      <path
                        d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l.8-4A8.94 8.94 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    {unreadCount > 0 && (
                      <span className="-right-2 -top-1 absolute inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary-600 px-1 text-white text-xs">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                )}
                {/* Language Switcher */}
                <button
                  onClick={() => setShowLanguageModal(true)}
                  className="group relative flex items-center space-x-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm transition-all duration-200 hover:border-primary-300 hover:bg-primary-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  aria-label="Language selector"
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg transition-transform duration-200 group-hover:scale-110">
                      {i18n.language === 'en' ? '🇬🇧' :
                        i18n.language === 'cs' ? '🇨🇿' :
                          i18n.language === 'es' ? '🇪🇸' :
                            i18n.language === 'de' ? '🇩🇪' :
                              i18n.language === 'fr' ? '🇫🇷' :
                                i18n.language === 'it' ? '🇮🇹' :
                                  i18n.language === 'pt' ? '🇵🇹' :
                                    i18n.language === 'pl' ? '🇵🇱' : '🌐'}
                    </span>
                    <span className="hidden font-medium text-gray-700 sm:inline">
                      {i18n.language === 'en' ? 'EN' :
                        i18n.language === 'cs' ? 'CS' :
                          i18n.language === 'es' ? 'ES' :
                            i18n.language === 'de' ? 'DE' :
                              i18n.language === 'fr' ? 'FR' :
                                i18n.language === 'it' ? 'IT' :
                                  i18n.language === 'pt' ? 'PT' :
                                    i18n.language === 'pl' ? 'PL' : 'LANG'}
                    </span>
                    <Globe className="h-3 w-3 text-gray-400 transition-colors duration-200 group-hover:text-primary-500" />
                  </div>
                </button>

                {/* Auth Section */}
                {currentUser ? (
                  <div className="relative" ref={userMenuRef}>
                    <button
                      className="flex items-center space-x-2 rounded-full p-2 text-sm hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      type="button"
                    >
                      {/* Avatar - Google picture or initials */}
                      {currentUser.user_metadata?.avatar_url ? (
                        <img
                          alt="User avatar"
                          className="h-8 w-8 rounded-full ring-1 ring-primary-300 object-cover"
                          src={currentUser.user_metadata.avatar_url}
                        />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-200 ring-1 ring-primary-300">
                          <span className="font-medium text-primary-800 text-xs">
                            {getUserDisplayName(currentUser)?.charAt(0).toUpperCase() ||
                              currentUser.email?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                      <svg
                        className={`h-4 w-4 transition-transform ${showUserMenu ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <title>User menu</title>
                        <path
                          d="M19 9l-7 7-7-7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                        />
                      </svg>
                    </button>

                    {/* User Dropdown Menu */}
                    {showUserMenu && (
                      <div className="absolute top-full right-0 z-[100] mt-2 w-56 rounded-md bg-white py-1 shadow-xl ring-1 ring-black ring-opacity-5 border border-gray-200">
                        <div className="border-gray-100 border-b px-4 py-3">
                          <p className="font-medium text-gray-900 text-sm">
                            {getUserDisplayName(currentUser) || t('user.profile')}
                          </p>
                          <p className="truncate text-gray-500 text-sm">
                            {currentUser.email}
                          </p>
                        </div>

                        <Link
                          className="block px-4 py-2 text-gray-700 text-sm hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/profile"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>My profile</title>
                              <path
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t('user.myProfile')}</span>
                          </div>
                        </Link>
                        <Link
                          className="block px-4 py-2 text-gray-700 text-sm hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/jobs"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>My job offers</title>
                              <path
                                d="M4 7h16M4 12h16M4 17h16"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t('jobs.my.menu', 'My job offers')}</span>
                          </div>
                        </Link>

                        <Link
                          className="block px-4 py-2 text-gray-700 text-sm hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/listings"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>My listings</title>
                              <path
                                d="M3 13l2-5h14l2 5M5 13h14M7 16h10M7 16l-2 3M17 16l2 3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>
                              {t('navigation.myListings', 'My listings')}
                            </span>
                          </div>
                        </Link>

                        <Link
                          className="block px-4 py-2 text-gray-700 text-sm hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                          to="/travel/my"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>My travel plans</title>
                              <path
                                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m0 0L9 7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>
                              {t('navigation.myTravelPlans', 'My travel plans')}
                            </span>
                          </div>
                        </Link>

                        <Link
                          className="block px-4 py-2 text-gray-700 text-sm hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                          to="/me/settings"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>Settings</title>
                              <path
                                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                              <path
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t('user.settings')}</span>
                          </div>
                        </Link>

                        <button
                          className="block w-full px-4 py-2 text-left text-gray-700 text-sm hover:bg-gray-100"
                          onClick={handleLogout}
                          type="button"
                        >
                          <div className="flex items-center space-x-2">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <title>Sign out</title>
                              <path
                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                              />
                            </svg>
                            <span>{t('auth.signOut')}</span>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center space-x-3">
                    <Button
                      data-auth="login"
                      onClick={() => openAuthModal('login')}
                      size="sm"
                      variant="ghost"
                    >
                      {t('auth.signIn')}
                    </Button>
                    <Button
                      data-auth="register"
                      onClick={() => openAuthModal('register')}
                      size="sm"
                    >
                      {t('auth.signUp')}
                    </Button>
                  </div>
                )}
              </div>

              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <button
                  aria-label="Toggle menu"
                  className="relative z-10 rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  type="button"
                >
                  {isMobileMenuOpen ? (
                    <X className="h-6 w-6" />
                  ) : (
                    <Menu className="h-6 w-6" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            {/* Backdrop */}
            <button
              aria-label="Close menu"
              className="fixed inset-0 bg-black bg-opacity-50"
              onClick={() => setIsMobileMenuOpen(false)}
              type="button"
            />

            {/* Menu Panel */}
            <div className="fixed top-0 right-0 h-full w-80 max-w-[85vw] transform bg-white shadow-2xl transition-transform duration-300 ease-in-out">
              <div className="flex h-full flex-col">
                {/* Header */}
                <div className="flex items-center justify-between border-gray-200 border-b bg-gray-50 px-4 py-3">
                  <h2 className="font-semibold text-gray-900 text-lg">
                    {t('navigation.menu', 'Menu')}
                  </h2>
                  <button
                    aria-label="Close menu"
                    className="rounded-md p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                    onClick={() => setIsMobileMenuOpen(false)}
                    type="button"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Menu Content */}
                <div className="min-h-[80vh] flex-1 overflow-y-auto bg-white px-4 py-2">
                  {/* Main Navigation */}
                  <div className="mb-6">
                    <h3 className="mb-3 font-medium text-gray-500 text-sm uppercase tracking-wide">
                      {t('navigation.main', 'Hlavní navigace')}
                    </h3>
                    <div className="space-y-1">
                      <Link
                        className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => setIsMobileMenuOpen(false)}
                        to="/"
                      >
                        <Home className="mr-3 h-4 w-4" />
                        {t('navigation.home', 'Domů')}
                      </Link>
                      <Link
                        className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => setIsMobileMenuOpen(false)}
                        to="/info/about"
                      >
                        <Info className="mr-3 h-4 w-4" />
                        {t('navigation.about', 'O nás')}
                      </Link>
                    </div>
                  </div>

                  {/* Marketplace */}
                  <div className="mb-6">
                    <h3 className="mb-3 font-medium text-gray-500 text-sm uppercase tracking-wide">
                      {t('navigation.marketplace', 'Tržiště')}
                    </h3>
                    <div className="space-y-1">
                      <Link
                        className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => setIsMobileMenuOpen(false)}
                        to="/marketplace/jobs"
                      >
                        <Briefcase className="mr-3 h-4 w-4" />
                        {t('navigation.jobs', 'Práce')}
                      </Link>
                      <Link
                        className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => setIsMobileMenuOpen(false)}
                        to="/marketplace/vehicles"
                      >
                        <Car className="mr-3 h-4 w-4" />
                        {t('navigation.vehicles', 'Vozidla')}
                      </Link>
                    </div>
                  </div>

                  {/* Travel */}
                  <div className="mb-6">
                    <h3 className="mb-3 font-medium text-gray-500 text-sm uppercase tracking-wide">
                      {t('navigation.travel', 'Cestování')}
                    </h3>
                    <div className="space-y-1">
                      <Link
                        className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => setIsMobileMenuOpen(false)}
                        to="/travel/plans"
                      >
                        <MapPin className="mr-3 h-4 w-4" />
                        {t('navigation.travelPlans', 'Cestovní plány')}
                      </Link>
                    </div>
                  </div>

                  {/* Community */}
                  <div className="mb-6">
                    <h3 className="mb-3 font-medium text-gray-500 text-sm uppercase tracking-wide">
                      {t('navigation.community', 'Komunita')}
                    </h3>
                    <div className="space-y-1">
                      <Link
                        className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => setIsMobileMenuOpen(false)}
                        to="/community"
                      >
                        <Users className="mr-3 h-4 w-4" />
                        {t('navigation.community', 'Komunita')}
                      </Link>
                      <Link
                        className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => setIsMobileMenuOpen(false)}
                        to="/feedback"
                      >
                        <MessageSquare className="mr-3 h-4 w-4" />
                        {t('navigation.feedback', 'Feedback')}
                      </Link>
                    </div>
                  </div>

                  {/* User Profile Section */}
                  {isAuthenticated ? (
                    <div className="mb-6">
                      <h3 className="mb-3 font-medium text-gray-500 text-sm uppercase tracking-wide">
                        {t('navigation.myProfile', 'Můj profil')}
                      </h3>
                      <div className="space-y-1">
                        <Link
                          className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                          onClick={() => setIsMobileMenuOpen(false)}
                          to="/me/profile"
                        >
                          <User className="mr-3 h-4 w-4" />
                          {t('navigation.profile', 'Profil')}
                        </Link>
                        <Link
                          className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                          onClick={() => setIsMobileMenuOpen(false)}
                          to="/me/settings"
                        >
                          <Settings className="mr-3 h-4 w-4" />
                          {t('navigation.settings', 'Nastavení')}
                        </Link>
                        <Link
                          className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                          onClick={() => setIsMobileMenuOpen(false)}
                          to="/me/messages"
                        >
                          <MessageCircle className="mr-3 h-4 w-4" />
                          {t('navigation.messages', 'Zprávy')}
                        </Link>
                        <Link
                          className="flex items-center rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                          onClick={() => setIsMobileMenuOpen(false)}
                          to="/me/notifications"
                        >
                          <Bell className="mr-3 h-4 w-4" />
                          {t('navigation.notifications', 'Notifikace')}
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-6">
                      <h3 className="mb-3 font-medium text-gray-500 text-sm uppercase tracking-wide">
                        {t('navigation.authentication', 'Přihlášení')}
                      </h3>
                      <div className="space-y-2">
                        <Button
                          className="w-full"
                          data-auth="login"
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            openAuthModal('login');
                          }}
                          size="sm"
                          variant="outline"
                        >
                          <LogIn className="mr-2 h-4 w-4" />
                          {t('auth.login', 'Přihlásit se')}
                        </Button>
                        <Button
                          className="w-full"
                          data-auth="register"
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            openAuthModal('register');
                          }}
                          size="sm"
                        >
                          <UserPlus className="mr-2 h-4 w-4" />
                          {t('auth.register', 'Registrovat se')}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Language Switcher */}
                  <div className="mb-4 border-gray-200 border-t pt-4">
                    <h3 className="mb-3 font-medium text-gray-500 text-sm uppercase tracking-wide">
                      {t('navigation.language', 'Jazyk')}
                    </h3>
                    <button
                      onClick={() => {
                        setShowLanguageModal(true);
                        setIsMobileMenuOpen(false);
                      }}
                      className="group w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left transition-all duration-200 hover:border-primary-300 hover:bg-primary-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-xl transition-transform duration-200 group-hover:scale-110">
                          {currentLanguage === 'en' ? '🇬🇧' :
                            currentLanguage === 'cs' ? '🇨🇿' :
                              currentLanguage === 'es' ? '🇪🇸' :
                                currentLanguage === 'de' ? '🇩🇪' :
                                  currentLanguage === 'fr' ? '🇫🇷' :
                                    currentLanguage === 'it' ? '🇮🇹' :
                                      currentLanguage === 'pt' ? '🇵🇹' :
                                        currentLanguage === 'pl' ? '🇵🇱' : '🌐'}
                        </span>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">
                            {currentLanguage === 'en' ? 'English' :
                              currentLanguage === 'cs' ? 'Čeština' :
                                currentLanguage === 'es' ? 'Español' :
                                  currentLanguage === 'de' ? 'Deutsch' :
                                    currentLanguage === 'fr' ? 'Français' :
                                      currentLanguage === 'it' ? 'Italiano' :
                                        currentLanguage === 'pt' ? 'Português' :
                                          currentLanguage === 'pl' ? 'Polski' : 'Select Language'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {t('navigation.language', 'Language')}
                          </div>
                        </div>
                        <Globe className="h-4 w-4 text-gray-400 transition-colors duration-200 group-hover:text-primary-500" />
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Email Verification Banner */}
      <EmailVerificationBanner className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8" />

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-600 bg-opacity-50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <div className="mb-4 flex justify-end">
              <button
                className="text-gray-400 hover:text-gray-600"
                onClick={() => setShowAuthModal(false)}
                type="button"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Close</title>
                  <path
                    d="M6 18L18 6M6 6l12 12"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                  />
                </svg>
              </button>
            </div>

            {authMode === 'login' && (
              <LoginForm
                onForgotPassword={() => setAuthMode('forgot-password')}
                onSuccess={closeAuthModal}
                onToggleMode={() => setAuthMode('register')}
              />
            )}
            {authMode === 'register' && (
              <RegisterForm
                onSuccess={closeAuthModal}
                onToggleMode={() => setAuthMode('login')}
              />
            )}
            {authMode === 'forgot-password' && (
              <ForgotPasswordForm
                onBackToLogin={handleBackToLogin}
                onSuccess={closeAuthModal}
              />
            )}
          </div>
        </div>
      )}

      {/* Language Modal */}
      <LanguageModal
        isOpen={showLanguageModal}
        onClose={() => setShowLanguageModal(false)}
        currentLanguage={i18n.language}
        onLanguageChange={changeLanguage}
      />
    </>
  );
};

export default Header;
