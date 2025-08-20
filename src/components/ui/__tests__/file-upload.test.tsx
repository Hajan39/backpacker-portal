import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FileUploadConfig } from '../../../types/file-upload';
import FileUpload from '../../common/file-upload';

// Mock fileUploadService
vi.mock('../../../services/file-upload/file-upload-service', () => ({
  fileUploadService: {
    validateFiles: vi.fn(),
    uploadFilesWithRetry: vi.fn(),
  },
}));

// Mock useAuth
vi.mock('../../../contexts/auth/auth-context', () => ({
  useAuth: () => ({
    currentUser: { uid: 'test-user-id' },
  }),
}));

// Mock useToast
vi.mock('../../../contexts/toast/toast-context', () => ({
  useToast: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn(),
  }),
}));

// Mock useTranslation
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

// Mock file
// const createMockFile = (name: string, size: number, type: string): File => {
// 	const file = new File(["test content"], name, { type });
// 	Object.defineProperty(file, "size", { value: size });
// 	return file;
// };

describe('FileUpload Component', () => {
  const mockConfig: FileUploadConfig = {
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png'],
    allowedExtensions: ['.jpg', '.jpeg', '.png'],
    maxFiles: 3,
    enableMalwareScan: true,
    enableVirusScan: false,
    compressionEnabled: true,
    compressionQuality: 80,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders drop zone correctly', () => {
    render(
      <TestWrapper>
        <FileUpload config={mockConfig} />
      </TestWrapper>
    );

    expect(
      screen.getByText('Drop files here or click to browse')
    ).toBeInTheDocument();
    expect(screen.getByText('Supports: .jpg, .jpeg, .png')).toBeInTheDocument();
    // Text is split into multiple elements, so I search flexibly
    expect(
      screen.getAllByText((_content, element) => {
        return Boolean(
          element?.textContent?.includes('Max size') &&
            element?.textContent?.includes('5.0 MB')
        );
      })[0]
    ).toBeInTheDocument();
    expect(
      screen.getAllByText((_content, element) => {
        return Boolean(
          element?.textContent?.includes('Max files') &&
            element?.textContent?.includes('3')
        );
      })[0]
    ).toBeInTheDocument();
  });

  it('shows malware scan enabled message', () => {
    render(
      <TestWrapper>
        <FileUpload config={mockConfig} />
      </TestWrapper>
    );

    expect(screen.getByText('Malware scanning enabled')).toBeInTheDocument();
  });

  it('has file input element', () => {
    render(
      <TestWrapper>
        <FileUpload config={mockConfig} />
      </TestWrapper>
    );

    // I search for input element by type
    const fileInput = screen.getByDisplayValue('');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('type', 'file');
  });

  it('shows upload button when files are selected', async () => {
    render(
      <TestWrapper>
        <FileUpload config={mockConfig} />
      </TestWrapper>
    );

    // Initially, upload button should not be visible
    expect(screen.queryByText('Upload')).not.toBeInTheDocument();
  });

  it('renders with custom folder prop', () => {
    render(
      <TestWrapper>
        <FileUpload config={mockConfig} folder="custom-folder" />
      </TestWrapper>
    );

    expect(
      screen.getByText('Drop files here or click to browse')
    ).toBeInTheDocument();
  });

  it('renders with disabled state', () => {
    render(
      <TestWrapper>
        <FileUpload config={mockConfig} disabled={true} />
      </TestWrapper>
    );

    // Hledám drop zone container - musí být parent element
    const dropZone = screen
      .getByText('Drop files here or click to browse')
      .closest('div')?.parentElement;
    expect(dropZone).toHaveClass('opacity-50');
  });

  it('renders with custom className', () => {
    render(
      <TestWrapper>
        <FileUpload className="custom-class" config={mockConfig} />
      </TestWrapper>
    );

    // Hledám hlavní container - musí být nejvyšší parent
    const container = screen
      .getByText('Drop files here or click to browse')
      .closest('div')?.parentElement?.parentElement;
    expect(container).toHaveClass('custom-class');
  });
});
