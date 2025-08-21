import '@testing-library/jest-dom';
import { afterEach, beforeEach, vi } from 'vitest';

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_API_KEY: 'test-api-key',
  VITE_AUTH_DOMAIN: 'test-project.firebaseapp.com',
  VITE_PROJECT_ID: 'test-project-id',
  VITE_STORAGE_BUCKET: 'test-project.appspot.com',
  VITE_MESSAGING_SENDER_ID: '123456789',
  VITE_APP_ID: '1:123456789:web:test',
  VITE_MEASUREMENT_ID: 'G-TEST',
  VITE_SENTRY_DSN: 'https://test@sentry.io/test',
  VITE_APP_ENV: 'test',
  VITE_APP_VERSION: '1.0.0',
  DEV: false,
  PROD: true,
}));

// Mock Sentry
vi.mock('@/settings/sentry', () => ({
  initSentry: vi.fn(),
  SentryUtils: {
    captureException: vi.fn(),
    captureMessage: vi.fn(),
    addBreadcrumb: vi.fn(),
    setUser: vi.fn(),
    setTag: vi.fn(),
    setExtra: vi.fn(),
  },
}));

// Global test utilities
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

global.matchMedia = vi.fn().mockImplementation((query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
}));

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock window.scrollTo
Object.defineProperty(window, 'scrollTo', {
  value: vi.fn(),
  writable: true,
});

// Mock console methods in tests
const originalConsole = { ...console };
beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {
    // Mock implementation - no logging in tests
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {
    // Mock implementation - no warnings in tests
  });
  vi.spyOn(console, 'error').mockImplementation(() => {
    // Mock implementation - no errors in tests
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  console.log = originalConsole.log;
  console.warn = originalConsole.warn;
  console.error = originalConsole.error;
});
