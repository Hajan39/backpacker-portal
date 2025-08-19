import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/router-devtools';
import { ErrorBoundary } from '../components/common';
import Header from '../components/layout/header';
import { AuthProvider } from '../contexts/auth/auth-context';
import { MessagesProvider } from '../contexts/messages/messages-context';
import { UserProvider } from '../contexts/user/user-context';

export const Route = createRootRoute({
  component: () => (
    <ErrorBoundary>
      <AuthProvider>
        <UserProvider>
          <MessagesProvider>
            <div className="min-h-screen bg-gray-50">
              <Header />
              <main>
                <Outlet />
              </main>
              {import.meta.env.DEV && <TanStackRouterDevtools />}
            </div>
          </MessagesProvider>
        </UserProvider>
      </AuthProvider>
    </ErrorBoundary>
  ),
});
