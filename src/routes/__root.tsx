import { AuthProvider } from "@contexts/auth/auth-context";
import { MessagesProvider } from "@contexts/messages/messages-context";
import { UserProvider } from "@contexts/user/user-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { Toaster } from "sonner";
import CookieBanner from "../components/banners/cookie-banner";
import AnalyticsProvider from "../components/common/analytics-provider";
import { ErrorBoundary } from "../components/common/error-boundary";
import ScrollToTop from "../components/common/scroll-to-top";
import Footer from "../components/layout/footer";
import Header from "../components/layout/header";
import { MobileBottomNav } from "../components/layout/mobile-bottom-nav";

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error instanceof Error && error.message.includes("4")) {
          return false;
        }
        return failureCount < 3;
      },
    },
  },
});

export const Route = createRootRoute({
  component: () => (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <UserProvider>
            <MessagesProvider>
              <AnalyticsProvider>
                <ScrollToTop />
                <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50">
                  <Header />
                  <main className="pb-20 md:pb-0">
                    <Outlet />
                  </main>
                  <Footer />
                  <CookieBanner />
                  <MobileBottomNav />
                  {import.meta.env.DEV && <TanStackRouterDevtools />}
                </div>
                <Toaster position="top-right" richColors />
              </AnalyticsProvider>
            </MessagesProvider>
          </UserProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  ),
});
