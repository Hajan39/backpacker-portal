import { describe, expect, it } from 'vitest';
import { getSafeNextPath } from '@/utils/auth-guards';
import { getAuthErrorMessage } from '../auth-error-messages';

const t = (key: string) => key;

describe('getAuthErrorMessage', () => {
  it.each([
    [{ code: 'invalid_credentials' }, 'auth.errors.invalidCredentials'],
    [{ message: 'Invalid login credentials' }, 'auth.errors.invalidCredentials'],
    [{ message: 'Email not confirmed' }, 'auth.errors.emailNotConfirmed'],
    [{ message: 'User already registered' }, 'auth.errors.userAlreadyRegistered'],
    [{ code: 'over_email_send_rate_limit' }, 'auth.errors.rateLimit'],
    [{ code: 'weak_password' }, 'auth.errors.weakPassword'],
    [{ message: 'something else' }, 'fallback'],
    [undefined, 'fallback'],
  ])('maps %o to %s', (error, expected) => {
    expect(getAuthErrorMessage(error, t, 'fallback')).toBe(expected);
  });
});

describe('getSafeNextPath', () => {
  it.each(['/me/settings', '/me/listings?tab=offers'])('accepts %s', (path) => {
    expect(getSafeNextPath(path)).toBe(path);
  });

  it.each([
    '//evil.example',
    '/\\evil.example',
    'https://evil.example',
    'me/settings',
    '/\t/evil.example',
    '',
    null,
  ])('rejects %s', (path) => {
    expect(getSafeNextPath(path)).toBeNull();
  });
});
