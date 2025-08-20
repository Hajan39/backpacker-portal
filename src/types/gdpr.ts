export interface GDPRConsent {
  id: string;
  userId: string;
  consentType: ConsentType;
  consentVersion: string;
  granted: boolean;
  grantedAt?: Date;
  revokedAt?: Date;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

export type ConsentType =
  | 'essential' // Essential cookies (always required)
  | 'functional' // Functional cookies
  | 'analytics' // Analytics cookies
  | 'marketing' // Marketing cookies
  | 'third_party' // Third-party services
  | 'data_processing' // Data processing consent
  | 'communication' // Marketing communications
  | 'cookies' // General cookie consent
  | 'privacy_policy' // Privacy policy acceptance
  | 'terms_of_service'; // Terms of service acceptance

export interface PrivacySettings {
  userId: string;
  allowAnalytics: boolean;
  allowMarketing: boolean;
  allowThirdParty: boolean;
  allowDataProcessing: boolean;
  allowCommunications: boolean;
  allowCookies: boolean;
  lastUpdated: Date;
}

export interface DataRequest {
  id: string;
  userId: string;
  requestType: DataRequestType;
  status: DataRequestStatus;
  requestedAt: Date;
  completedAt?: Date;
  description?: string;
  metadata?: Record<string, any>;
}

export type DataRequestType =
  | 'data_export' // Export user data
  | 'data_deletion' // Delete user data
  | 'data_correction' // Correct user data
  | 'consent_withdrawal' // Withdraw consent
  | 'data_portability'; // Data portability

export type DataRequestStatus =
  | 'pending' // Request received
  | 'processing' // Request being processed
  | 'completed' // Request completed
  | 'rejected' // Request rejected
  | 'cancelled'; // Request cancelled

export interface CookiePolicy {
  essential: CookieCategory;
  functional: CookieCategory;
  analytics: CookieCategory;
  marketing: CookieCategory;
  thirdParty: CookieCategory;
}

export interface CookieCategory {
  name: string;
  description: string;
  cookies: Cookie[];
  required: boolean;
  expiry: string;
}

export interface Cookie {
  name: string;
  description: string;
  expiry: string;
  domain: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: 'Strict' | 'Lax' | 'None';
}

export interface PrivacyPolicy {
  version: string;
  effectiveDate: Date;
  lastUpdated: Date;
  sections: PrivacyPolicySection[];
}

export interface PrivacyPolicySection {
  id: string;
  title: string;
  content: string;
  order: number;
}

export interface GDPRComplianceConfig {
  enableCookieBanner: boolean;
  enablePrivacySettings: boolean;
  enableDataRequests: boolean;
  enableConsentManagement: boolean;
  requireExplicitConsent: boolean;
  enableAnalytics: boolean;
  enableMarketing: boolean;
  cookieExpiryDays: number;
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
  contactEmail: string;
  dataProtectionOfficer?: string;
}
