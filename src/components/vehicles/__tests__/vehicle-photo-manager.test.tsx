import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import VehiclePhotoManager from '../vehicle-photo-manager';

// Mock dependencies
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      // Return Czech translations for tests
      const translations: Record<string, string> = {
        'vehicles.form.photos': 'Fotky vozidla (max 5)',
        'vehicles.form.mainPhoto': 'Hlavní fotografie',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

describe('VehiclePhotoManager', () => {
  const mockOnMainPhotoChange = vi.fn();
  const mockOnNewFilesChange = vi.fn();
  const mockPhotos = [
    'https://example.com/photo1.jpg',
    'https://example.com/photo2.jpg',
    'https://example.com/photo3.jpg',
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly with photos', () => {
    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={0}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={mockPhotos}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Fotky vozidla (max 5)')).toBeInTheDocument();
    expect(screen.getByText('Hlavní fotografie:')).toBeInTheDocument();

    // Check that all photos are rendered
    const photoButtons = screen.getAllByRole('button');
    expect(photoButtons).toHaveLength(3);

    // Check file input
    const fileInput = screen.getByLabelText('Fotky vozidla (max 5)');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('type', 'file');
    expect(fileInput).toHaveAttribute('accept', 'image/*');
    expect(fileInput).toHaveAttribute('multiple');
  });

  it('renders correctly without photos', () => {
    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={0}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={[]}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Fotky vozidla (max 5)')).toBeInTheDocument();
    expect(screen.queryByText('Hlavní fotografie:')).not.toBeInTheDocument();

    // Check file input still exists
    const fileInput = screen.getByLabelText('Fotky vozidla (max 5)');
    expect(fileInput).toBeInTheDocument();
  });

  it('highlights main photo correctly', () => {
    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={1}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={mockPhotos}
        />
      </TestWrapper>
    );

    const photoButtons = screen.getAllByRole('button');

    // First photo should not have primary ring
    expect(photoButtons[0]).toHaveClass('ring-transparent');

    // Second photo (index 1) should have primary ring
    expect(photoButtons[1]).toHaveClass('ring-primary-500');

    // Third photo should not have primary ring
    expect(photoButtons[2]).toHaveClass('ring-transparent');
  });

  it('calls onMainPhotoChange when photo is clicked', () => {
    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={0}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={mockPhotos}
        />
      </TestWrapper>
    );

    const photoButtons = screen.getAllByRole('button');

    // Click on second photo
    fireEvent.click(photoButtons[1]);

    expect(mockOnMainPhotoChange).toHaveBeenCalledWith(1);
  });

  it('calls onNewFilesChange when files are selected', async () => {
    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={0}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={mockPhotos}
        />
      </TestWrapper>
    );

    // Create mock files
    const file1 = new File(['content1'], 'photo1.jpg', { type: 'image/jpeg' });
    const file2 = new File(['content2'], 'photo2.jpg', { type: 'image/jpeg' });
    const mockFiles = [file1, file2];

    const fileInput = screen.getByLabelText('Fotky vozidla (max 5)');

    // Mock FileList
    Object.defineProperty(fileInput, 'files', {
      value: mockFiles,
      writable: false,
    });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(mockOnNewFilesChange).toHaveBeenCalledWith(mockFiles);
    });
  });

  it('handles empty file selection', async () => {
    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={0}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={mockPhotos}
        />
      </TestWrapper>
    );

    const fileInput = screen.getByLabelText('Fotky vozidla (max 5)');

    // Mock empty FileList
    Object.defineProperty(fileInput, 'files', {
      value: null,
      writable: false,
    });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(mockOnNewFilesChange).toHaveBeenCalledWith([]);
    });
  });

  it('renders photo images with correct attributes', () => {
    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={0}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={mockPhotos}
        />
      </TestWrapper>
    );

    const images = screen.getAllByRole('img');

    expect(images).toHaveLength(3);

    images.forEach((img, index) => {
      expect(img).toHaveAttribute('src', mockPhotos[index]);
      expect(img).toHaveAttribute('alt', 'Hlavní fotografie');
      expect(img).toHaveClass('h-20', 'w-28', 'rounded', 'object-cover');
    });
  });

  it('shows correct number of photos', () => {
    const singlePhoto = ['https://example.com/photo1.jpg'];

    render(
      <TestWrapper>
        <VehiclePhotoManager
          mainPhotoIdx={0}
          onMainPhotoChange={mockOnMainPhotoChange}
          onNewFilesChange={mockOnNewFilesChange}
          photos={singlePhoto}
        />
      </TestWrapper>
    );

    const photoButtons = screen.getAllByRole('button');
    expect(photoButtons).toHaveLength(1);

    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(1);
  });
});
