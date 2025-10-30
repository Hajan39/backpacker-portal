import { AuthProvider } from '@contexts/auth/auth-context';
import { MessagesProvider } from '@contexts/messages/messages-context';
import { ToastProvider } from '@contexts/toast/toast-context';
import { UserProvider } from '@contexts/user/user-context';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import AnalyticsProvider from '../components/common/analytics-provider';
import CookieBanner from '../components/banners/cookie-banner';
import { ErrorBoundary } from '../components/common/error-boundary';
import ScrollToTop from '../components/common/scroll-to-top';
import Footer from '../components/layout/footer';
import Header from '../components/layout/header';
import { MobileBottomNav } from '../components/layout/mobile-bottom-nav';

export const Route = createRootRoute({
  component: () => (
    <ErrorBoundary>
      <AuthProvider>
        <UserProvider>
          <MessagesProvider>
            <AnalyticsProvider>
              <ToastProvider>
                <ScrollToTop />
                <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50">
                  <Header />
                  <main className="md:pb-0 pb-20">
                    <Outlet />
                  </main>
                  <Footer />
                  <CookieBanner />
                  <MobileBottomNav />
                  {import.meta.env.DEV && <TanStackRouterDevtools />}
                </div>
              </ToastProvider>
            </AnalyticsProvider>
          </MessagesProvider>
        </UserProvider>
      </AuthProvider>
    </ErrorBoundary>
  ),
});
