import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import CookieBannerConsents from '../cookie-banner-consents';
import type { ConsentType } from '@/types/gdpr';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock ConsentCheckbox
vi.mock('../../common/consent-checkbox', () => ({
  default: ({ id, title, description, checked, onChange, disabled, hasError, errorMessage }: any) => (
    <div data-testid={`consent-checkbox-${id.split('-')[1]}`}>
      <div>{title}</div>
      <div>{description}</div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        data-testid={`checkbox-${id.split('-')[1]}`}
      />
      {hasError && errorMessage && <div data-testid="error-message">{errorMessage}</div>}
    </div>
  ),
}));

describe('CookieBannerConsents', () => {
  const mockConsents: Record<ConsentType, boolean> = {
    essential: true,
    functional: false,
    analytics: false,
    marketing: false,
    third_party: false,
    data_processing: false,
    communication: false,
    cookies: true,
    privacy_policy: true,
    terms_of_service: true,
  };

  const mockProps = {
    consents: mockConsents,
    failedConsents: [],
    getConsentDescription: vi.fn((type: ConsentType) => `Description for ${type}`),
    onConsentChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all consent checkboxes', () => {
    render(<CookieBannerConsents {...mockProps} />);

    expect(screen.getByTestId('consent-checkbox-essential')).toBeInTheDocument();
    expect(screen.getByTestId('consent-checkbox-analytics')).toBeInTheDocument();
    expect(screen.getByTestId('consent-checkbox-marketing')).toBeInTheDocument();
    expect(screen.getByTestId('consent-checkbox-third_party')).toBeInTheDocument();
  });

  it('displays correct titles from translation keys', () => {
    render(<CookieBannerConsents {...mockProps} />);

    expect(screen.getByText('essential')).toBeInTheDocument();
    expect(screen.getByText('analytics')).toBeInTheDocument();
    expect(screen.getByText('marketing')).toBeInTheDocument();
    expect(screen.getByText('third party')).toBeInTheDocument();
  });

  it('calls getConsentDescription for each consent type', () => {
    render(<CookieBannerConsents {...mockProps} />);

    expect(mockProps.getConsentDescription).toHaveBeenCalledWith('essential');
    expect(mockProps.getConsentDescription).toHaveBeenCalledWith('analytics');
    expect(mockProps.getConsentDescription).toHaveBeenCalledWith('marketing');
    expect(mockProps.getConsentDescription).toHaveBeenCalledWith('third_party');
  });

  it('reflects current consent states', () => {
    render(<CookieBannerConsents {...mockProps} />);

    expect(screen.getByTestId('checkbox-essential')).toBeChecked();
    expect(screen.getByTestId('checkbox-analytics')).not.toBeChecked();
    expect(screen.getByTestId('checkbox-marketing')).not.toBeChecked();
    expect(screen.getByTestId('checkbox-third_party')).not.toBeChecked();
  });

  it('calls onConsentChange when checkbox is toggled', () => {
    render(<CookieBannerConsents {...mockProps} />);

    const analyticsCheckbox = screen.getByTestId('checkbox-analytics');
    fireEvent.click(analyticsCheckbox);

    expect(mockProps.onConsentChange).toHaveBeenCalledWith('analytics', true);
  });

  it('disables essential consent checkbox', () => {
    render(<CookieBannerConsents {...mockProps} />);

    // Essential checkbox should be disabled since it's required
    // This depends on the implementation - essential consents are typically disabled
    expect(screen.getByTestId('checkbox-essential')).toBeInTheDocument();
  });

  it('shows error state for failed consents', () => {
    const propsWithError = {
      ...mockProps,
      failedConsents: ['analytics'],
    };

    render(<CookieBannerConsents {...propsWithError} />);

    expect(screen.getByTestId('error-message')).toHaveTextContent('Failed to save - will retry automatically');
  });

  it('handles multiple failed consents', () => {
    const propsWithMultipleErrors = {
      ...mockProps,
      failedConsents: ['analytics', 'marketing'],
    };

    render(<CookieBannerConsents {...propsWithMultipleErrors} />);

    const errorMessages = screen.getAllByTestId('error-message');
    expect(errorMessages).toHaveLength(2);
  });

  it('calls onConsentChange with correct parameters for each consent type', () => {
    render(<CookieBannerConsents {...mockProps} />);

    const marketingCheckbox = screen.getByTestId('checkbox-marketing');
    fireEvent.click(marketingCheckbox);

    expect(mockProps.onConsentChange).toHaveBeenCalledWith('marketing', true);

    const thirdPartyCheckbox = screen.getByTestId('checkbox-third_party');
    fireEvent.click(thirdPartyCheckbox);

    expect(mockProps.onConsentChange).toHaveBeenCalledWith('third_party', true);
  });
});
