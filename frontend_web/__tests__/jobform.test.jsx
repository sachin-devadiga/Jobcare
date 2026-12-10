import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import JobForm from '@/components/jobs/JobForm';

jest.mock('react-hook-form', () => ({
  useForm: jest.fn(({ defaultValues = {} } = {}) => ({
    register: jest.fn((name) => ({
      name,
      value: defaultValues[name] ?? '',
      onChange: jest.fn(),
      onBlur: jest.fn(),
      ref: jest.fn(),
    })),
    handleSubmit: jest.fn((fn) => (e) => { e?.preventDefault?.(); fn({ ...defaultValues }); }),
    control: {},
    formState: { errors: {} },
    setValue: jest.fn(),
    getValues: jest.fn((name) => (name ? defaultValues[name] : defaultValues)),
    watch: jest.fn((name) => (name ? defaultValues[name] : '')),
  })),
  Controller: ({ render }) => render({ field: { value: [], onChange: jest.fn() } }),
}));

jest.mock('@hookform/resolvers/yup', () => ({
  yupResolver: jest.fn(() => () => ({})),
}));

jest.mock('@/utils/validators', () => ({
  jobSchema: {},
}));

jest.mock('@/services/jobService', () => ({
  getCategories: jest.fn().mockResolvedValue({
    data: { results: [{ id: 'c1', name: 'Driver' }, { id: 'c2', name: 'Electrician' }] },
  }),
}));

describe('JobForm (Stage 04 — real backend fields)', () => {
  const mockOnSubmit = jest.fn();

  test('renders all form sections', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getByText('Job Basics')).toBeInTheDocument();
    expect(screen.getByText('Salary (₹, monthly unless changed)')).toBeInTheDocument();
    expect(screen.getByText('Location & Requirements')).toBeInTheDocument();
    expect(screen.getByText('Role Details')).toBeInTheDocument();
  });

  test('renders Indian blue/grey-collar fields', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getByLabelText('Job Title *')).toBeInTheDocument();
    expect(screen.getByLabelText('Job Type *')).toBeInTheDocument();
    expect(screen.getByLabelText('Shift')).toBeInTheDocument();
    expect(screen.getByLabelText('Minimum')).toBeInTheDocument();
    expect(screen.getByLabelText('Maximum')).toBeInTheDocument();
    expect(screen.getByText('Per Month')).toBeInTheDocument();
    expect(screen.getByLabelText('Job Description *')).toBeInTheDocument();
  });

  test('shows publish button for new job', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getByText('Publish Job')).toBeInTheDocument();
  });

  test('shows update button for existing job', () => {
    render(<JobForm job={{ id: '1', title: 'Test' }} onSubmit={mockOnSubmit} />);
    expect(screen.getByText('Save Changes')).toBeInTheDocument();
  });

  test('shows save as draft for new job', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getByText('Save as Draft')).toBeInTheDocument();
  });

  test('hides draft button for editing', () => {
    render(<JobForm job={{ id: '1', title: 'Test' }} onSubmit={mockOnSubmit} />);
    expect(screen.queryByText('Save as Draft')).not.toBeInTheDocument();
  });

  test('renders skills autocomplete', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getAllByText('Skills *').length).toBeGreaterThan(0);
  });

  test('renders experience range fields', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getByLabelText('Minimum experience (years)')).toBeInTheDocument();
    expect(screen.getByLabelText('Maximum experience (years)')).toBeInTheDocument();
  });

  test('offers urgent and WFH toggles', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getByText('Urgently hiring (shows an Urgent badge to candidates)')).toBeInTheDocument();
    expect(screen.getByText('Work from home available')).toBeInTheDocument();
  });

  test('defaults to monthly salary with INR fields', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    // The closed MUI select shows the selected period; ₹ adornments are on
    // the min/max salary fields.
    expect(screen.getByText('Per Month')).toBeInTheDocument();
    expect(screen.getAllByText('Paid').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹').length).toBe(2);
  });

  test('loads real job categories from the backend', async () => {
    const { getCategories } = require('@/services/jobService');
    render(<JobForm onSubmit={mockOnSubmit} companyId="company-1" />);
    await require('@testing-library/react').waitFor(() => {
      expect(getCategories).toHaveBeenCalled();
    });
  });

  test('renders benefit option chips', () => {
    render(<JobForm onSubmit={mockOnSubmit} />);
    expect(screen.getAllByText('Key Responsibilities (one per line)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Requirements (one per line)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Benefits & perks').length).toBeGreaterThan(0);
  });
});
