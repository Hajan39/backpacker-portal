import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import PrivacySettingsDataRequestModal from '../privacy-settings-data-request-modal';

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Mock Button component
vi.mock('@ui/button', () => ({
  Button: ({ children, onClick, loading, variant, disabled, ...props }: any) => (
    <button
      onClick={onClick}
      disabled={loading || disabled}
      data-testid={props['data-testid'] || 'button'}
      data-variant={variant}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </button>
  ),
}));

// Mock Modal component
vi.mock('@ui/modal', () => ({
  default: ({ children, open, onClose, title }: any) =>
    open ? (
      <div data-testid="modal">
        <div data-testid="modal-title">{title}</div>
        <div>{children}</div>
        <button onClick={onClose} data-testid="close-modal">
          Close
        </button>
      </div>
    ) : null,
}));

describe('PrivacySettingsDataRequestModal', () => {
  const mockProps = {
    isOpen: true,
    onClose: vi.fn(),
    dataRequestType: 'data_correction',
    dataRequestDescription: 'Test description',
    loading: false,
    onDataRequestTypeChange: vi.fn(),
    onDataRequestDescriptionChange: vi.fn(),
    onSubmit: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders modal when open', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    expect(screen.getByTestId('modal')).toBeInTheDocument();
    expect(screen.getByTestId('modal-title')).toHaveTextContent('Data Request');
  });

  it('does not render modal when closed', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} isOpen={false} />);

    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });

  it('renders form fields', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    expect(screen.getByLabelText('Request Type')).toBeInTheDocument();
    expect(screen.getByLabelText('Description')).toBeInTheDocument();
  });

  it('renders action buttons', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Submit Request')).toBeInTheDocument();
  });

  it('calls onClose when cancel button is clicked', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    expect(mockProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onSubmit when submit button is clicked', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    const submitButton = screen.getByText('Submit Request');
    fireEvent.click(submitButton);

    expect(mockProps.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('calls onDataRequestTypeChange when select value changes', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    const select = screen.getByLabelText('Request Type');
    fireEvent.change(select, { target: { value: 'data_portability' } });

    expect(mockProps.onDataRequestTypeChange).toHaveBeenCalledWith('data_portability');
  });

  it('calls onDataRequestDescriptionChange when textarea value changes', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    const textarea = screen.getByLabelText('Description');
    fireEvent.change(textarea, { target: { value: 'New description' } });

    expect(mockProps.onDataRequestDescriptionChange).toHaveBeenCalledWith('New description');
  });

  it('displays current values in form fields', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    const select = screen.getByLabelText('Request Type') as HTMLSelectElement;
    const textarea = screen.getByLabelText('Description') as HTMLTextAreaElement;

    expect(select.value).toBe('data_correction');
    expect(textarea.value).toBe('Test description');
  });

  it('shows loading state on submit button when loading', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} loading={true} />);

    const submitButton = screen.getByText('Loading...');
    expect(submitButton).toBeDisabled();
  });

  it('renders all request type options', () => {
    render(<PrivacySettingsDataRequestModal {...mockProps} />);

    const select = screen.getByLabelText('Request Type');
    const options = select.querySelectorAll('option');

    expect(options).toHaveLength(4); // empty, data_correction, consent_withdrawal, data_portability
    expect(options[0]).toHaveValue('');
    expect(options[1]).toHaveValue('data_correction');
    expect(options[2]).toHaveValue('consent_withdrawal');
    expect(options[3]).toHaveValue('data_portability');
  });
});
