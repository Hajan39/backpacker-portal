import { type RenderOptions, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { vi } from 'vitest';

// Test wrapper for React components
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return <>{children}</>;
};

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options });

// Firebase mock utilities
export const createMockFirebaseDoc = (data: unknown, id = 'test-id') => ({
  id,
  data: () => data,
  exists: () => true,
  metadata: {
    fromCache: false,
    hasPendingWrites: false,
  },
});

export const createMockFirebaseQuerySnapshot = (docs: unknown[]) => ({
  docs: docs.map((doc, index) => createMockFirebaseDoc(doc, `doc-${index}`)),
  empty: docs.length === 0,
  size: docs.length,
  forEach: (callback: (doc: unknown) => void) => docs.forEach(callback),
});

// Mock data factories
export const createMockUser = (overrides = {}) => ({
  id: 'test-user-id',
  email: 'test@example.com',
  displayName: 'Test User',
  photoURL: 'https://example.com/photo.jpg',
  email_confirmed_at: null,
  isAnonymous: false,
  metadata: {
    creationTime: '2023-01-01T00:00:00.000Z',
    lastSignInTime: '2023-01-01T00:00:00.000Z',
  },
  providerData: [],
  refreshToken: 'test-refresh-token',
  tenantId: null,
  delete: vi.fn(),
  getIdToken: vi.fn(),
  getIdTokenResult: vi.fn(),
  reload: vi.fn(),
  toJSON: vi.fn(),
  phoneNumber: null,
  providerId: 'firebase',
  ...overrides,
});

export const createMockJob = (overrides = {}) => ({
  id: 'test-job-id',
  title: 'Test Job',
  description: 'Test job description',
  location: 'Test Location',
  category: 'test-category',
  salary: '1000-2000',
  isActive: true,
  userId: 'test-user-id',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

export const createMockVehicle = (overrides = {}) => ({
  id: 'test-vehicle-id',
  title: 'Test Vehicle',
  description: 'Test vehicle description',
  make: 'Test Make',
  model: 'Test Model',
  year: 2020,
  price: 5000,
  location: 'Test Location',
  isActive: true,
  userId: 'test-user-id',
  photos: ['https://example.com/photo1.jpg'],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

export const createMockUserProfile = (overrides = {}) => ({
  id: 'test-profile-id',
  displayName: 'Test User',
  first_name: 'Test',
  last_name: 'User',
  bio: 'Test bio',
  location: 'Test Location',
  nationality: 'Test Nationality',
  dateOfBirth: '1990-01-01',
  profilePicture: 'https://example.com/photo.jpg',
  languages: ['English', 'Czech'],
  interests: ['Travel', 'Adventure'],
  travelExperience: 'beginner',
  isPublic: true,
  role: 'USER',
  createdAt: new Date(),
  updatedAt: new Date(),
  lastLogin: new Date(),
  ...overrides,
});

export const createMockConversation = (overrides = {}) => ({
  id: 'test-conversation-id',
  type: 'JOB' as const,
  participantIds: ['user1', 'user2'],
  topicRef: {
    type: 'JOB',
    id: 'test-job-id',
  },
  lastMessageAt: new Date(),
  createdAt: new Date(),
  ...overrides,
});

export const createMockMessage = (overrides = {}) => ({
  id: 'test-message-id',
  conversationId: 'test-conversation-id',
  senderId: 'test-user-id',
  text: 'Test message',
  createdAt: new Date(),
  ...overrides,
});

// Test helpers
export const waitFor = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const mockFirebaseError = (code: string, message: string) => ({
  code,
  message,
  name: 'FirebaseError',
});

// Re-export everything from testing library
export { customRender as render };
