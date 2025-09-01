import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import CreateVehicleForm from '../create-vehicle-form';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue: string) => {
      const translations: Record<string, string> = {
        'vehicles.create.title': 'Přidat vozidlo',
        'vehicles.form.title': 'Název',
        'vehicles.form.make': 'Značka',
        'vehicles.form.model': 'Model',
        'vehicles.form.year': 'Rok',
        'vehicles.form.mileage': 'Kilometry',
        'vehicles.form.location': 'Lokace',
        'vehicles.form.condition': 'Technický stav',
        'vehicles.form.inspectionValidUntil': 'STK platná do',
        'vehicles.form.photos': 'Fotky vozidla (max 5)',
        'vehicles.form.equipment': 'Vybavení (potvrďte Enterem)',
        'vehicles.form.inspectionsNotes': 'Poznámky k prohlídkám / servisu',
        'vehicles.form.description': 'Popis',
        'vehicles.condition.excellent': 'Výborný',
        'vehicles.condition.good': 'Dobrý',
        'vehicles.condition.fair': 'Uspokojivý',
        'vehicles.condition.needsAttention': 'Vyžaduje pozornost',
        'common.cancel': 'Zrušit',
        'common.save': 'Uložit',
        'common.saving': 'Ukládám...',
      };
      return translations[key] || defaultValue;
    },
  }),
}));

// Mock useAuth hook
vi.mock('@contexts/auth/auth-context', () => ({
  useAuth: () => ({
    currentUser: {
      uid: 'test-user-id',
    },
  }),
}));

// Mock VehiclesService
vi.mock('@services/vehicles/vehicles-service', () => ({
  VehiclesService: {
    createVehicle: vi.fn(),
  },
}));

// Mock Firebase storage
vi.mock('firebase/storage', () => ({
  getDownloadURL: vi.fn(),
  ref: vi.fn(),
  uploadBytes: vi.fn(),
  getStorage: vi.fn(),
}));

// Mock Firebase settings
vi.mock('@/settings/firebase', () => ({
  storage: {},
}));

// Mock toast context
vi.mock('@contexts/toast/toast-context', () => ({
  useToast: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn(),
  }),
}));

describe('CreateVehicleForm', () => {
  const mockOnSuccess = vi.fn();
  const mockOnCancel = vi.fn();

  const defaultProps = {
    onSuccess: mockOnSuccess,
    onCancel: mockOnCancel,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders create vehicle form structure', () => {
    const { container } = render(<CreateVehicleForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toBeInTheDocument();
    expect(form?.tagName).toBe('FORM');
  });

  it('renders form title', () => {
    render(<CreateVehicleForm {...defaultProps} />);

    expect(screen.getByRole('heading', { name: 'Přidat vozidlo' })).toBeInTheDocument();
  });

  it('renders all form fields', () => {
    render(<CreateVehicleForm {...defaultProps} />);

    expect(screen.getByLabelText('Název')).toBeInTheDocument();
    expect(screen.getByLabelText('Značka')).toBeInTheDocument();
    expect(screen.getByLabelText('Model')).toBeInTheDocument();
    expect(screen.getByLabelText('Rok')).toBeInTheDocument();
    expect(screen.getByLabelText('Kilometry')).toBeInTheDocument();
    expect(screen.getByLabelText('Lokace')).toBeInTheDocument();
    expect(screen.getByLabelText('Technický stav')).toBeInTheDocument();
    expect(screen.getByLabelText('STK platná do')).toBeInTheDocument();
    expect(screen.getByLabelText('Poznámky k prohlídkám / servisu')).toBeInTheDocument();
    expect(screen.getByLabelText('Popis')).toBeInTheDocument();
  });

  it('renders submit and cancel buttons', () => {
    render(<CreateVehicleForm {...defaultProps} />);

    const submitButton = screen.getByRole('button', { name: 'Uložit' });
    const cancelButton = screen.getByRole('button', { name: 'Zrušit' });

    expect(submitButton).toBeInTheDocument();
    expect(submitButton).toHaveAttribute('type', 'submit');
    expect(cancelButton).toBeInTheDocument();
    expect(cancelButton).toHaveAttribute('type', 'button');
  });

  it('renders photo upload input', () => {
    render(<CreateVehicleForm {...defaultProps} />);

    // Look for the file input by id since it's hidden
    const photoInput = document.getElementById('vehicle-photos') as HTMLInputElement;
    expect(photoInput).toBeInTheDocument();
    expect(photoInput).toHaveAttribute('type', 'file');
    expect(photoInput).toHaveAttribute('multiple');
    expect(photoInput).toHaveAttribute('accept', 'image/*');
  });

  it('renders equipment input', () => {
    render(<CreateVehicleForm {...defaultProps} />);

    const equipmentInput = screen.getByLabelText('Vybavení (potvrďte Enterem)');
    expect(equipmentInput).toBeInTheDocument();
    expect(equipmentInput).toHaveAttribute('type', 'text');
  });

  it('applies correct CSS classes', () => {
    const { container } = render(<CreateVehicleForm {...defaultProps} />);

    const form = container.querySelector('form');
    expect(form).toHaveClass('space-y-4', 'rounded-lg', 'border', 'border-gray-100', 'bg-white', 'p-6', 'shadow-sm');
  });

  it('renders form fields with correct types', () => {
    render(<CreateVehicleForm {...defaultProps} />);

    const yearField = screen.getByLabelText('Rok');
    const mileageField = screen.getByLabelText('Kilometry');
    const stkField = screen.getByLabelText('STK platná do');

    expect(yearField).toHaveAttribute('type', 'number');
    expect(mileageField).toHaveAttribute('type', 'number');
    expect(stkField).toHaveAttribute('type', 'date');
  });

  it('renders required fields', () => {
    render(<CreateVehicleForm {...defaultProps} />);

    const titleField = screen.getByLabelText('Název');
    const makeField = screen.getByLabelText('Značka');
    const modelField = screen.getByLabelText('Model');
    const yearField = screen.getByLabelText('Rok');
    const mileageField = screen.getByLabelText('Kilometry');
    const locationField = screen.getByLabelText('Lokace');

    expect(titleField).toHaveAttribute('required');
    expect(makeField).toHaveAttribute('required');
    expect(modelField).toHaveAttribute('required');
    expect(yearField).toHaveAttribute('required');
    expect(mileageField).toHaveAttribute('required');
    expect(locationField).toHaveAttribute('required');
  });
});
