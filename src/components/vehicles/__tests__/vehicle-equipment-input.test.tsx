import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import VehicleEquipmentInput from '../vehicle-equipment-input';

// Mock dependencies
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      // Return Czech translations for tests
      const translations: Record<string, string> = {
        'vehicles.form.equipment': 'Vybavení (potvrďte Enterem)',
        'vehicles.form.equipmentPlaceholder': 'např. klimatizace, markýza, solární panel',
        'vehicles.form.photos': 'Fotky vozidla (max 5)',
        'vehicles.form.selectMainPhoto': 'Vyberte hlavní fotku:',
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

describe('VehicleEquipmentInput', () => {
  const mockOnEquipmentChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly with empty equipment', () => {
    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={[]}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Vybavení (potvrďte Enterem)')).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('např. klimatizace, markýza, solární panel')
    ).toBeInTheDocument();

    const input = screen.getByRole('textbox');
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('renders correctly with existing equipment', () => {
    const equipment = ['klimatizace', 'markýza', 'solární panel'];

    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={equipment}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    expect(screen.getByText('klimatizace')).toBeInTheDocument();
    expect(screen.getByText('markýza')).toBeInTheDocument();
    expect(screen.getByText('solární panel')).toBeInTheDocument();

    // Check that remove buttons are present
    const removeButtons = screen.getAllByText('×');
    expect(removeButtons).toHaveLength(3);
  });

  it('adds new equipment item on Enter key press', async () => {
    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={[]}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    const input = screen.getByRole('textbox');

    // Type new equipment
    fireEvent.change(input, { target: { value: 'GPS navigace' } });
    expect(input).toHaveValue('GPS navigace');

    // Press Enter
    fireEvent.keyPress(input, { key: 'Enter', code: 'Enter', charCode: 13 });

    await waitFor(() => {
      expect(mockOnEquipmentChange).toHaveBeenCalledWith(['GPS navigace']);
    });

    // Input should be cleared
    expect(input).toHaveValue('');
  });

  it('does not add empty equipment item', async () => {
    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={[]}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    const input = screen.getByRole('textbox');

    // Press Enter with empty input
    fireEvent.keyPress(input, { key: 'Enter', code: 'Enter', charCode: 13 });

    await waitFor(() => {
      expect(mockOnEquipmentChange).not.toHaveBeenCalled();
    });
  });

  it('does not add duplicate equipment item', async () => {
    const equipment = ['klimatizace'];

    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={equipment}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    const input = screen.getByRole('textbox');

    // Try to add existing equipment
    fireEvent.change(input, { target: { value: 'klimatizace' } });
    fireEvent.keyPress(input, { key: 'Enter', code: 'Enter', charCode: 13 });

    await waitFor(() => {
      expect(mockOnEquipmentChange).not.toHaveBeenCalled();
    });
  });

  it('trims whitespace when adding equipment', async () => {
    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={[]}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    const input = screen.getByRole('textbox');

    // Type equipment with whitespace
    fireEvent.change(input, { target: { value: '  GPS navigace  ' } });
    fireEvent.keyPress(input, { key: 'Enter', code: 'Enter', charCode: 13 });

    await waitFor(() => {
      expect(mockOnEquipmentChange).toHaveBeenCalledWith(['GPS navigace']);
    });
  });

  it('removes equipment item when remove button is clicked', async () => {
    const equipment = ['klimatizace', 'markýza', 'GPS'];

    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={equipment}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    // Find and click remove button for "markýza"
    const removeButtons = screen.getAllByText('×');
    fireEvent.click(removeButtons[1]); // Second item (markýza)

    await waitFor(() => {
      expect(mockOnEquipmentChange).toHaveBeenCalledWith([
        'klimatizace',
        'GPS',
      ]);
    });
  });

  it('adds equipment to existing list', async () => {
    const equipment = ['klimatizace'];

    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={equipment}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'markýza' } });
    fireEvent.keyPress(input, { key: 'Enter', code: 'Enter', charCode: 13 });

    await waitFor(() => {
      expect(mockOnEquipmentChange).toHaveBeenCalledWith([
        'klimatizace',
        'markýza',
      ]);
    });
  });

  it('handles other key presses without adding equipment', async () => {
    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={[]}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'GPS navigace' } });

    // Press different keys
    fireEvent.keyDown(input, { key: 'Space', code: 'Space' });
    fireEvent.keyDown(input, { key: 'Escape', code: 'Escape' });
    fireEvent.keyDown(input, { key: 'Tab', code: 'Tab' });

    await waitFor(() => {
      expect(mockOnEquipmentChange).not.toHaveBeenCalled();
    });

    // Input value should remain
    expect(input).toHaveValue('GPS navigace');
  });

  it('displays equipment items with correct styling', () => {
    const equipment = ['klimatizace', 'markýza'];

    render(
      <TestWrapper>
        <VehicleEquipmentInput
          equipment={equipment}
          onEquipmentChange={mockOnEquipmentChange}
        />
      </TestWrapper>
    );

    const equipmentTags = screen.getAllByText(/klimatizace|markýza/);
    equipmentTags.forEach((tag) => {
      const parentSpan = tag.closest('span');
      expect(parentSpan).toHaveClass(
        'inline-flex',
        'items-center',
        'gap-1',
        'rounded-full',
        'bg-primary-100',
        'px-2',
        'py-1',
        'text-primary-800',
        'text-xs'
      );
    });

    const removeButtons = screen.getAllByText('×');
    removeButtons.forEach((button) => {
      expect(button).toHaveClass(
        'ml-1',
        'inline-flex',
        'h-4',
        'w-4',
        'items-center',
        'justify-center',
        'rounded-full',
        'bg-primary-200',
        'text-primary-800',
        'hover:bg-primary-300'
      );
    });
  });
});
