import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import PrivacySettingsCheckbox from '../privacy-settings-checkbox';
import type { PrivacySettings } from '@/types/gdpr';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock ConsentCheckbox
vi.mock('../../common/consent-checkbox', () => ({
  default: ({ id, title, description, checked, onChange, icon }: any) => (
    <div data-testid={`consent-checkbox-${id.split('-')[1]}`}>
      <div>{title}</div>
      <div>{description}</div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        data-testid={`checkbox-${id.split('-')[1]}`}
      />
      {icon && <div data-testid="icon">{icon}</div>}
    </div>
  ),
}));

describe('PrivacySettingsCheckbox', () => {
  const defaultSettings: PrivacySettings = {
    userId: 'test-user',
    allowAnalytics: false,
    allowMarketing: false,
    allowThirdParty: false,
    allowDataProcessing: false,
    allowCommunications: false,
    allowCookies: false,
    lastUpdated: new Date(),
  };

  const mockOnSettingChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all privacy setting checkboxes', () => {
    render(
      <PrivacySettingsCheckbox
        settings={defaultSettings}
        onSettingChange={mockOnSettingChange}
      />
    );

    expect(screen.getByTestId('consent-checkbox-allowAnalytics')).toBeInTheDocument();
    expect(screen.getByTestId('consent-checkbox-allowMarketing')).toBeInTheDocument();
    expect(screen.getByTestId('consent-checkbox-allowThirdParty')).toBeInTheDocument();
    expect(screen.getByTestId('consent-checkbox-allowCommunications')).toBeInTheDocument();
  });

  it('displays correct titles and descriptions', () => {
    render(
      <PrivacySettingsCheckbox
        settings={defaultSettings}
        onSettingChange={mockOnSettingChange}
      />
    );

    expect(screen.getByText('Analytics Cookies')).toBeInTheDocument();
    expect(screen.getByText('Help us understand how you use our website')).toBeInTheDocument();
    expect(screen.getByText('Marketing Cookies')).toBeInTheDocument();
    expect(screen.getByText('Third-Party Services')).toBeInTheDocument();
    expect(screen.getByText('Communications')).toBeInTheDocument();
  });

  it('reflects current settings state', () => {
    const settings: PrivacySettings = {
      userId: 'test-user',
      allowAnalytics: true,
      allowMarketing: false,
      allowThirdParty: true,
      allowDataProcessing: false,
      allowCommunications: false,
      allowCookies: false,
      lastUpdated: new Date(),
    };

    render(
      <PrivacySettingsCheckbox
        settings={settings}
        onSettingChange={mockOnSettingChange}
      />
    );

    expect(screen.getByTestId('checkbox-allowAnalytics')).toBeChecked();
    expect(screen.getByTestId('checkbox-allowMarketing')).not.toBeChecked();
    expect(screen.getByTestId('checkbox-allowThirdParty')).toBeChecked();
    expect(screen.getByTestId('checkbox-allowCommunications')).not.toBeChecked();
  });

  it('calls onSettingChange when checkbox is toggled', () => {
    render(
      <PrivacySettingsCheckbox
        settings={defaultSettings}
        onSettingChange={mockOnSettingChange}
      />
    );

    const analyticsCheckbox = screen.getByTestId('checkbox-allowAnalytics');
    fireEvent.click(analyticsCheckbox);

    expect(mockOnSettingChange).toHaveBeenCalledWith('allowAnalytics', true);
  });

  it('calls onSettingChange with correct parameters for each setting', () => {
    render(
      <PrivacySettingsCheckbox
        settings={defaultSettings}
        onSettingChange={mockOnSettingChange}
      />
    );

    const marketingCheckbox = screen.getByTestId('checkbox-allowMarketing');
    fireEvent.click(marketingCheckbox);

    expect(mockOnSettingChange).toHaveBeenCalledWith('allowMarketing', true);

    const thirdPartyCheckbox = screen.getByTestId('checkbox-allowThirdParty');
    fireEvent.click(thirdPartyCheckbox);

    expect(mockOnSettingChange).toHaveBeenCalledWith('allowThirdParty', true);

    const communicationsCheckbox = screen.getByTestId('checkbox-allowCommunications');
    fireEvent.click(communicationsCheckbox);

    expect(mockOnSettingChange).toHaveBeenCalledWith('allowCommunications', true);
  });

  it('renders icons for each setting', () => {
    render(
      <PrivacySettingsCheckbox
        settings={defaultSettings}
        onSettingChange={mockOnSettingChange}
      />
    );

    const icons = screen.getAllByTestId('icon');
    expect(icons).toHaveLength(4); // One for each setting
  });
});
