import React from 'react';

type StaticAppShellProps = {
  children: React.ReactNode;
};

// SSR-safe static shell (no hooks, no contexts)
export default function StaticAppShell({ children }: StaticAppShellProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50">
      <header className="border-b border-primary-200 bg-white/90 shadow-sm backdrop-blur supports-backdrop-filter:bg-white/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid h-16 grid-cols-3 items-center">
            <div className="flex items-center">
              <a className="flex items-center gap-2 sm:gap-3" href="/">
                <img
                  alt="BackpackerPortal logo"
                  className="h-8 w-8 rounded-md shadow-soft sm:h-9 sm:w-9"
                  height={32}
                  width={32}
                  src="/favicon.png"
                />
                <span className="font-bold text-lg text-primary-800 sm:text-xl">Backpacker Portal</span>
              </a>
            </div>
            <div className="hidden justify-center md:flex">
              <nav className="flex items-center gap-2 ">
                <a href="/marketplace/jobs" className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700">Job Offers</a>
                <a href="/marketplace/vehicles" className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700">Vehicles</a>
                <a href="/travel" className="rounded-md px-3 py-2 font-medium text-gray-800 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700">Travel</a>
              </nav>
            </div>
            <div className="flex justify-end md:hidden">
              <button aria-label="Toggle menu" className="rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary-500" type="button">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-menu h-6 w-6" aria-hidden="true"><path d="M4 12h16"/><path d="M4 18h16"/><path d="M4 6h16"/></svg>
              </button>
            </div>
            <div className="hidden items-center justify-end space-x-4 md:flex">
              <div className="flex items-center space-x-3">
                <a className="rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100" href="/auth/login">Sign In</a>
                <a className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground hover:bg-primary/90" href="/auth/register">Sign Up</a>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="bg-gray-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-white">BackpackerPortal</h3>
              <p className="text-gray-300 text-sm">Your gateway to jobs, vehicles, and community of travelers around the world.</p>
              <div className="flex space-x-4">
                <a className="text-gray-400 transition-colors hover:text-white" href="https://instagram.com/backpackerportal" rel="noopener noreferrer" target="_blank" aria-label="Instagram">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-instagram"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                </a>
                <a className="text-gray-400 transition-colors hover:text-white" href="https://facebook.com/backpackerportal" rel="noopener noreferrer" target="_blank" aria-label="Facebook">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-facebook"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                </a>
                <a className="text-gray-400 transition-colors hover:text-white" href="https://linkedin.com/company/backpackerportal" rel="noopener noreferrer" target="_blank" aria-label="LinkedIn">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-linkedin"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
                </a>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-white">Quick Links</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="/marketplace/jobs" className="transition-colors hover:text-white">Job Offers</a></li>
                <li><a href="/marketplace/vehicles" className="transition-colors hover:text-white">Vehicles</a></li>
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-white">About Us</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="/info/about" className="text-gray-300 transition-colors hover:text-white">About Us</a></li>
                <li><a href="/info/contact" className="text-gray-300 transition-colors hover:text-white">Contact</a></li>
                <li><a href="/info/help" className="text-gray-300 transition-colors hover:text-white">Help</a></li>
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-white">Legal Information</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="/legal/privacy-policy" className="text-gray-300 transition-colors hover:text-white">Privacy Policy</a></li>
                <li><a href="/legal/terms-of-service" className="text-gray-300 transition-colors hover:text-white">Terms of Service</a></li>
                <li><a href="/legal/cookies" className="text-gray-300 transition-colors hover:text-white">Cookies</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-gray-800 pt-8">
            <div className="flex flex-col items-center justify-between gap-4 text-center text-gray-400 text-sm md:flex-row">
              <p>© 2025 BackpackerPortal. All rights reserved.</p>
              <p>Made with ❤️ for travelers</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}


