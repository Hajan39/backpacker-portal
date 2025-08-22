import '@testing-library/jest-dom';
import { afterEach, beforeEach, vi } from 'vitest';

// Mock Firebase modules
vi.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  sendEmailVerification: vi.fn(),
  updateProfile: vi.fn(),
  onAuthStateChanged: vi.fn(),
  getAuth: vi.fn(() => ({
    currentUser: null,
    onAuthStateChanged: vi.fn(),
  })),
  User: vi.fn().mockImplementation(() => ({
    uid: 'test-user-id',
    email: 'test@example.com',
    displayName: 'Test User',
    photoURL: 'https://example.com/photo.jpg',
  })),
  GoogleAuthProvider: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(),
  updatePassword: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  EmailAuthProvider: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(),
  doc: vi.fn(),
  collection: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  startAfter: vi.fn(),
  endBefore: vi.fn(),
  onSnapshot: vi.fn(),
  serverTimestamp: vi.fn(() => new Date()),
  arrayUnion: vi.fn(),
  arrayRemove: vi.fn(),
  increment: vi.fn(),
  writeBatch: vi.fn(),
  runTransaction: vi.fn(),
}));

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

// Mock react-helmet-async
vi.mock('react-helmet-async', () => ({
  Helmet: ({ children }: { children: unknown }) => {
    const div = document.createElement('div');
    div.setAttribute('data-testid', 'helmet');
    if (children) {
      div.appendChild(children as Node);
    }
    return div;
  },
  HelmetProvider: ({ children }: { children: unknown }) => children,
}));

// Mock Sentry
vi.mock('@settings/sentry', () => ({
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
  vi.clearAllMocks(); // Clear mock call history but keep mocks
  console.log = originalConsole.log;
  console.warn = originalConsole.warn;
  console.error = originalConsole.error;
});
