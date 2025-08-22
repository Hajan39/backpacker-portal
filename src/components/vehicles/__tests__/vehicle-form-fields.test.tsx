import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UpdateVehicleData } from '../../../types/vehicles';
import VehicleFormFields from '../vehicle-form-fields';

// Mock dependencies
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      // Return Czech translations for tests
      const translations: Record<string, string> = {
        'vehicles.form.title': 'Název',
        'vehicles.form.make': 'Značka',
        'vehicles.form.model': 'Model',
        'vehicles.form.year': 'Rok',
        'vehicles.form.mileage': 'Najeto (km)',
        'vehicles.form.location': 'Lokace',
        'vehicles.form.condition': 'Technický stav',
        'vehicles.form.inspectionValidUntil': 'STK platná do',
        'vehicles.form.inspectionsNotes': 'Poznámky k prohlídkám / servisu',
        'vehicles.form.description': 'Popis',
        'vehicles.condition.excellent': 'Výborný',
        'vehicles.condition.good': 'Dobrý',
        'vehicles.condition.fair': 'Uspokojivý',
        'vehicles.condition.needsAttention': 'Vyžaduje pozornost',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

describe('VehicleFormFields', () => {
  const mockOnFieldChange = vi.fn();
  const mockForm: UpdateVehicleData = {
    title: 'Test Vehicle',
    make: 'Toyota',
    model: 'Camry',
    year: 2020,
    mileageKm: 50_000,
    location: 'Prague',
    condition: 'GOOD',
    inspectionValidUntil: '2024-12-31',
    inspectionsNotes: 'Regular maintenance',
    description: 'Great car in excellent condition',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all form fields correctly', () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    // Check text inputs
    expect(screen.getByDisplayValue('Test Vehicle')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Toyota')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Camry')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Prague')).toBeInTheDocument();

    // Check number inputs
    expect(screen.getByDisplayValue('2020')).toBeInTheDocument();
    expect(screen.getByDisplayValue('50000')).toBeInTheDocument();

    // Check select
    const conditionSelect = screen.getByLabelText('Technický stav');
    expect(conditionSelect).toHaveValue('GOOD');

    // Check date input
    expect(screen.getByDisplayValue('2024-12-31')).toBeInTheDocument();

    // Check textareas
    expect(screen.getByDisplayValue('Regular maintenance')).toBeInTheDocument();
    expect(
      screen.getByDisplayValue('Great car in excellent condition')
    ).toBeInTheDocument();
  });

  it('renders with empty form correctly', () => {
    const emptyForm: UpdateVehicleData = {};

    render(
      <TestWrapper>
        <VehicleFormFields form={emptyForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    // Check that empty values are handled
    expect(screen.getByLabelText('Název')).toHaveValue('');
    expect(screen.getByLabelText('Značka')).toHaveValue('');
    expect(screen.getByLabelText('Model')).toHaveValue('');
    expect(screen.getByLabelText('Lokace')).toHaveValue('');

    // Year should default to current year
    const currentYear = new Date().getFullYear();
    expect(
      screen.getByDisplayValue(currentYear.toString())
    ).toBeInTheDocument();

    // Mileage should default to 0
    expect(screen.getByDisplayValue('0')).toBeInTheDocument();

    // Condition should default to GOOD
    const conditionSelect = screen.getByLabelText('Technický stav');
    expect(conditionSelect).toHaveValue('GOOD');
  });

  it('calls onFieldChange when title is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const titleInput = screen.getByLabelText('Název');
    fireEvent.change(titleInput, { target: { value: 'Updated Title' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith('title', 'Updated Title');
    });
  });

  it('calls onFieldChange when make is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const makeInput = screen.getByLabelText('Značka');
    fireEvent.change(makeInput, { target: { value: 'Honda' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith('make', 'Honda');
    });
  });

  it('calls onFieldChange when model is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const modelInput = screen.getByLabelText('Model');
    fireEvent.change(modelInput, { target: { value: 'Accord' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith('model', 'Accord');
    });
  });

  it('calls onFieldChange when year is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const yearInput = screen.getByLabelText('Rok');
    fireEvent.change(yearInput, { target: { value: '2021' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith('year', 2021);
    });
  });

  it('calls onFieldChange when mileage is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const mileageInput = screen.getByLabelText('Najeto (km)');
    fireEvent.change(mileageInput, { target: { value: '60000' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith('mileageKm', 60_000);
    });
  });

  it('calls onFieldChange when location is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const locationInput = screen.getByLabelText('Lokace');
    fireEvent.change(locationInput, { target: { value: 'Brno' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith('location', 'Brno');
    });
  });

  it('calls onFieldChange when condition is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const conditionSelect = screen.getByLabelText('Technický stav');
    fireEvent.change(conditionSelect, { target: { value: 'EXCELLENT' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith('condition', 'EXCELLENT');
    });
  });

  it('calls onFieldChange when inspection date is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const inspectionInput = screen.getByLabelText('STK platná do');
    fireEvent.change(inspectionInput, { target: { value: '2025-06-30' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith(
        'inspectionValidUntil',
        '2025-06-30'
      );
    });
  });

  it('calls onFieldChange when inspection notes are changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const notesTextarea = screen.getByLabelText(
      'Poznámky k prohlídkám / servisu'
    );
    fireEvent.change(notesTextarea, { target: { value: 'Updated notes' } });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith(
        'inspectionsNotes',
        'Updated notes'
      );
    });
  });

  it('calls onFieldChange when description is changed', async () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const descriptionTextarea = screen.getByLabelText('Popis');
    fireEvent.change(descriptionTextarea, {
      target: { value: 'Updated description' },
    });

    await waitFor(() => {
      expect(mockOnFieldChange).toHaveBeenCalledWith(
        'description',
        'Updated description'
      );
    });
  });

  it('renders all condition options', () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    const conditionSelect = screen.getByLabelText('Technický stav');
    const options = conditionSelect.querySelectorAll('option');

    expect(options).toHaveLength(4);
    expect(options[0]).toHaveValue('EXCELLENT');
    expect(options[1]).toHaveValue('GOOD');
    expect(options[2]).toHaveValue('FAIR');
    expect(options[3]).toHaveValue('NEEDS_ATTENTION');
  });

  it('handles null/undefined values in form', () => {
    const partialForm: UpdateVehicleData = {
      title: 'Test',
      condition: undefined,
      inspectionValidUntil: undefined,
      inspectionsNotes: undefined,
    };

    render(
      <TestWrapper>
        <VehicleFormFields
          form={partialForm}
          onFieldChange={mockOnFieldChange}
        />
      </TestWrapper>
    );

    // Should not crash and should use defaults
    const conditionSelect = screen.getByLabelText('Technický stav');
    expect(conditionSelect).toHaveValue('GOOD'); // Default condition
    expect(screen.getByLabelText('STK platná do')).toHaveValue(''); // Empty date
    expect(
      screen.getByLabelText('Poznámky k prohlídkám / servisu')
    ).toHaveValue(''); // Empty notes
  });

  it('has correct input types and attributes', () => {
    render(
      <TestWrapper>
        <VehicleFormFields form={mockForm} onFieldChange={mockOnFieldChange} />
      </TestWrapper>
    );

    // Check required attributes
    expect(screen.getByLabelText('Název')).toHaveAttribute('required');
    expect(screen.getByLabelText('Značka')).toHaveAttribute('required');
    expect(screen.getByLabelText('Model')).toHaveAttribute('required');
    expect(screen.getByLabelText('Rok')).toHaveAttribute('required');
    expect(screen.getByLabelText('Najeto (km)')).toHaveAttribute('required');
    expect(screen.getByLabelText('Lokace')).toHaveAttribute('required');

    // Check input types
    expect(screen.getByLabelText('Rok')).toHaveAttribute('type', 'number');
    expect(screen.getByLabelText('Najeto (km)')).toHaveAttribute(
      'type',
      'number'
    );
    expect(screen.getByLabelText('STK platná do')).toHaveAttribute(
      'type',
      'date'
    );
  });
});
