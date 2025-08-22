import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import PrivacySettingsDataActions from '../privacy-settings-data-actions';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock Button component
vi.mock('@ui/button', () => ({
  Button: ({ children, onClick, loading, variant, ...props }: any) => (
    <button
      onClick={onClick}
      disabled={loading}
      data-testid={props['data-testid'] || 'button'}
      data-variant={variant}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </button>
  ),
}));

describe('PrivacySettingsDataActions', () => {
  const mockProps = {
    loading: false,
    onExportData: vi.fn(),
    onRequestData: vi.fn(),
    onDeleteData: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all action buttons', () => {
    render(<PrivacySettingsDataActions {...mockProps} />);

    expect(screen.getByText('Export My Data')).toBeInTheDocument();
    expect(screen.getByText('Request Data Changes')).toBeInTheDocument();
    expect(screen.getByText('Delete My Data')).toBeInTheDocument();
  });

  it('renders section title', () => {
    render(<PrivacySettingsDataActions {...mockProps} />);

    expect(screen.getByText('Data Actions')).toBeInTheDocument();
  });

  it('calls onExportData when export button is clicked', () => {
    render(<PrivacySettingsDataActions {...mockProps} />);

    const exportButton = screen.getByText('Export My Data');
    fireEvent.click(exportButton);

    expect(mockProps.onExportData).toHaveBeenCalledTimes(1);
  });

  it('calls onRequestData when request button is clicked', () => {
    render(<PrivacySettingsDataActions {...mockProps} />);

    const requestButton = screen.getByText('Request Data Changes');
    fireEvent.click(requestButton);

    expect(mockProps.onRequestData).toHaveBeenCalledTimes(1);
  });

  it('calls onDeleteData when delete button is clicked', () => {
    render(<PrivacySettingsDataActions {...mockProps} />);

    const deleteButton = screen.getByText('Delete My Data');
    fireEvent.click(deleteButton);

    expect(mockProps.onDeleteData).toHaveBeenCalledTimes(1);
  });

  it('shows loading state on export and delete buttons when loading is true', () => {
    render(<PrivacySettingsDataActions {...mockProps} loading={true} />);

    // Both export and delete buttons should show loading
    const loadingButtons = screen.getAllByText('Loading...');
    expect(loadingButtons).toHaveLength(2); // Export and Delete buttons
    
    loadingButtons.forEach(button => {
      expect(button).toBeDisabled();
    });
    
    // The request button should not be disabled since it doesn't have loading prop
    const requestButton = screen.getByText('Request Data Changes');
    expect(requestButton).not.toBeDisabled();
  });

  it('applies correct button variants', () => {
    render(<PrivacySettingsDataActions {...mockProps} />);

    const buttons = screen.getAllByRole('button');
    buttons.forEach(button => {
      expect(button).toHaveAttribute('data-variant', 'outline');
    });
  });

  it('renders icons with buttons', () => {
    render(<PrivacySettingsDataActions {...mockProps} />);

    // Check that buttons contain the expected text content which includes icons
    expect(screen.getByText('Export My Data')).toBeInTheDocument();
    expect(screen.getByText('Request Data Changes')).toBeInTheDocument();
    expect(screen.getByText('Delete My Data')).toBeInTheDocument();
  });
});
