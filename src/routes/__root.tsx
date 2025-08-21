import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';
import CookieBanner from '../components/banners/cookie-banner';
import { ErrorBoundary } from '../components/common/error-boundary';
import ScrollToTop from '../components/common/scroll-to-top';
import Footer from '../components/layout/footer';
import Header from '../components/layout/header';
import { AuthProvider } from '../contexts/auth/auth-context';
import { MessagesProvider } from '../contexts/messages/messages-context';
import { ToastProvider } from '../contexts/toast/toast-context';
import { UserProvider } from '../contexts/user/user-context';

export const Route = createRootRoute({
  component: () => (
    <ErrorBoundary>
      <AuthProvider>
        <UserProvider>
          <MessagesProvider>
            <ToastProvider>
              <ScrollToTop />
              <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50">
                <Header />
                <main>
                  <Outlet />
                </main>
                <Footer />
                <CookieBanner />
                {import.meta.env.DEV && <TanStackRouterDevtools />}
              </div>
            </ToastProvider>
          </MessagesProvider>
        </UserProvider>
      </AuthProvider>
    </ErrorBoundary>
  ),
});
