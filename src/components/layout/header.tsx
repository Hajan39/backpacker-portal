import { useAuth } from '@contexts/auth/auth-context';
import { useMessages } from '@contexts/messages/messages-context';
import EmailVerificationBanner from '@forms/auth/email-verification-banner';
import ForgotPasswordForm from '@forms/auth/forgot-password-form';
import LoginForm from '@forms/auth/login-form';
import RegisterForm from '@forms/auth/register-form';
import { Link } from '@tanstack/react-router';
import { Button } from '@ui/button';
import { Menu, X } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  canAccessCommunity,
  canAccessMessenger,
  canSubmitFeedback,
} from '@/utils/auth-utils';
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

  return (
    <>
      <header className="border-primary-200 border-b bg-white/90 shadow-sm backdrop-blur supports-backdrop-filter:bg-white/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid h-16 grid-cols-3 items-center">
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

            {/* Mobile Menu Button */}
            <div className="flex justify-end md:hidden">
              <button
                aria-label="Toggle menu"
                className="rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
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

            {/* Right: Desktop Notifications, Messages, Auth and Language */}
            <div className="hidden items-center justify-end space-x-4 md:flex">
              {currentUser && <NotificationsBell />}
              {currentUser && canAccessMessenger(currentUser) && (
                <Link
                  className="relative inline-flex items-center"
                  to="/user/messages"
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
              <div>
                <label className="sr-only" htmlFor="language-select">
                  {t('common.language', 'Language')}
                </label>
                <select
                  aria-label="Language selector"
                  className="rounded-md border border-primary-300 bg-white px-3 py-1 text-sm hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  id="language-select"
                  onChange={(e) => changeLanguage(e.target.value)}
                  value={i18n.language}
                >
                  <option value="en">
                    {t('languages.english', 'English')}
                  </option>
                  <option value="cs">{t('languages.czech', 'Čeština')}</option>
                </select>
              </div>

              {/* Auth Section */}
              {currentUser ? (
                <div className="relative" ref={userMenuRef}>
                  <button
                    className="flex items-center space-x-2 rounded-full p-2 text-sm hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    type="button"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-200 ring-1 ring-primary-300">
                      <span className="font-medium text-primary-800 text-xs">
                        {currentUser.email?.charAt(0).toUpperCase()}
                      </span>
                    </div>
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
                    <div className="absolute top-full right-0 z-50 mt-2 w-56 rounded-md bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5">
                      <div className="border-gray-100 border-b px-4 py-3">
                        <p className="font-medium text-gray-900 text-sm">
                          {currentUser.displayName || t('user.profile')}
                        </p>
                        <p className="truncate text-gray-500 text-sm">
                          {currentUser.email}
                        </p>
                      </div>

                      <Link
                        className="block px-4 py-2 text-gray-700 text-sm hover:bg-gray-100"
                        onClick={() => setShowUserMenu(false)}
                        to="/user/profile"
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
                        to="/marketplace/jobs/my"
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
                        to="/marketplace/vehicles/my"
                      >
                        <div className="flex items-center space-x-2">
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <title>My vehicles</title>
                            <path
                              d="M3 13l2-5h14l2 5M5 13h14M7 16h10M7 16l-2 3M17 16l2 3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                            />
                          </svg>
                          <span>
                            {t('navigation.myVehicles', 'My vehicles')}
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
                        to="/user/settings"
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
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="border-gray-200 border-t bg-white shadow-lg md:hidden">
            <div className="space-y-4 px-4 py-4">
              {/* Navigation Links */}
              <div className="space-y-2">
                <Link
                  className="block rounded-md px-3 py-2 font-medium text-base text-gray-800 hover:bg-primary-50 hover:text-primary-700"
                  onClick={() => setIsMobileMenuOpen(false)}
                  to="/marketplace/jobs"
                >
                  {t('navigation.jobs')}
                </Link>
                <Link
                  className="block rounded-md px-3 py-2 font-medium text-base text-gray-800 hover:bg-primary-50 hover:text-primary-700"
                  onClick={() => setIsMobileMenuOpen(false)}
                  to="/marketplace/vehicles"
                >
                  {t('navigation.vehicles', 'Vehicles')}
                </Link>
                <Link
                  className="block rounded-md px-3 py-2 font-medium text-base text-gray-800 hover:bg-primary-50 hover:text-primary-700"
                  onClick={() => setIsMobileMenuOpen(false)}
                  to="/travel"
                >
                  {t('navigation.travel')}
                </Link>
                {canAccessCommunity(currentUser) && (
                  <Link
                    className="block rounded-md px-3 py-2 font-medium text-base text-gray-800 hover:bg-primary-50 hover:text-primary-700"
                    onClick={() => setIsMobileMenuOpen(false)}
                    to="/community"
                  >
                    {t('navigation.community', 'Komunita')}
                  </Link>
                )}
                {canSubmitFeedback(currentUser) && (
                  <Link
                    className="block rounded-md px-3 py-2 font-medium text-base text-gray-800 hover:bg-primary-50 hover:text-primary-700"
                    onClick={() => setIsMobileMenuOpen(false)}
                    to="/feedback"
                  >
                    {t('navigation.feedback', 'Feedback')}
                  </Link>
                )}
              </div>

              {/* Mobile Auth and User Menu */}
              <div className="border-gray-200 border-t pt-4">
                {currentUser ? (
                  <div className="space-y-2">
                    <div className="flex items-center px-3 py-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-200 ring-1 ring-primary-300">
                        <span className="font-medium text-primary-800 text-sm">
                          {currentUser.email?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-3">
                        <div className="font-medium text-gray-900 text-sm">
                          {currentUser.displayName || t('user.profile')}
                        </div>
                        <div className="text-gray-500 text-xs">
                          {currentUser.email}
                        </div>
                      </div>
                    </div>

                    <Link
                      className="block px-3 py-2 text-gray-700 text-sm hover:bg-gray-100"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setShowUserMenu(false);
                      }}
                      to="/user/profile"
                    >
                      {t('user.myProfile')}
                    </Link>
                    <Link
                      className="block px-3 py-2 text-gray-700 text-sm hover:bg-gray-100"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setShowUserMenu(false);
                      }}
                      to="/marketplace/jobs/my"
                    >
                      {t('jobs.my.menu', 'My job offers')}
                    </Link>
                    <Link
                      className="block px-3 py-2 text-gray-700 text-sm hover:bg-gray-100"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setShowUserMenu(false);
                      }}
                      to="/marketplace/vehicles/my"
                    >
                      {t('navigation.myVehicles', 'My vehicles')}
                    </Link>
                    <Link
                      className="block px-3 py-2 text-gray-700 text-sm hover:bg-gray-100"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setShowUserMenu(false);
                      }}
                      to="/user/settings"
                    >
                      {t('user.settings')}
                    </Link>

                    <button
                      className="block w-full px-3 py-2 text-left text-gray-700 text-sm hover:bg-gray-100"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        void handleLogout();
                      }}
                      type="button"
                    >
                      {t('auth.signOut')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Button
                      className="w-full"
                      data-auth="login"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        openAuthModal('login');
                      }}
                      size="sm"
                      variant="ghost"
                    >
                      {t('auth.signIn')}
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
                      {t('auth.signUp')}
                    </Button>
                  </div>
                )}

                {/* Language Switcher */}
                <div className="mt-4 border-gray-200 border-t pt-4">
                  <label
                    className="mb-2 block font-medium text-gray-700 text-sm"
                    htmlFor="mobile-language-select"
                  >
                    {t('common.language', 'Language')}
                  </label>
                  <select
                    aria-label="Language selector"
                    className="w-full rounded-md border border-primary-300 bg-white px-3 py-2 text-sm hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    id="mobile-language-select"
                    onChange={(e) => changeLanguage(e.target.value)}
                    value={i18n.language}
                  >
                    <option value="en">
                      {t('languages.english', 'English')}
                    </option>
                    <option value="cs">
                      {t('languages.czech', 'Čeština')}
                    </option>
                  </select>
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
    </>
  );
};

export default Header;
