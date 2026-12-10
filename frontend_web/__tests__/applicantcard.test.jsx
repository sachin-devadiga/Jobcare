import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ApplicantCard from '@/components/applications/ApplicantCard';

jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/components/common/StatusBadge', () => ({ status }) => <span data-testid="status-badge">{status}</span>);

// Real EmployerApplicantSerializer shape (Stage 04) — the payload omits any
// candidate contact fields, which is exactly what this suite asserts.
describe('ApplicantCard', () => {
  const mockApplicant = {
    id: '1',
    status: 'under_review',
    ai_match_score: 85,
    applied_at: '2024-01-15T10:00:00Z',
    job_details: { id: 'j1', title: 'Delivery Driver', company_name: 'Roads Inc.', city: 'Bengaluru' },
    candidate: {
      id: 'u1',
      name: 'John Doe',
      city: 'Bengaluru',
      skills: ['Driving (LMV)', 'Bike Riding', 'Packing', 'Delivery'],
      experience_years: 3,
    },
  };

  test('renders candidate name', () => {
    render(<ApplicantCard applicant={mockApplicant} />);
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  test('renders the applied job title', () => {
    render(<ApplicantCard applicant={mockApplicant} />);
    expect(screen.getByText('Delivery Driver · Roads Inc.')).toBeInTheDocument();
  });

  test('renders candidate city and experience', () => {
    render(<ApplicantCard applicant={mockApplicant} />);
    expect(screen.getByText('Bengaluru · 3 yr exp')).toBeInTheDocument();
  });

  test('renders status badge', () => {
    render(<ApplicantCard applicant={mockApplicant} />);
    expect(screen.getByTestId('status-badge')).toHaveTextContent('under_review');
  });

  test('renders AI match score', () => {
    render(<ApplicantCard applicant={mockApplicant} />);
    expect(screen.getByText('85%')).toBeInTheDocument();
  });

  test('renders skills chips', () => {
    render(<ApplicantCard applicant={mockApplicant} />);
    expect(screen.getByText('Driving (LMV)')).toBeInTheDocument();
    expect(screen.getByText('Bike Riding')).toBeInTheDocument();
    expect(screen.getByText('Packing')).toBeInTheDocument();
  });

  test('shows +N for extra skills', () => {
    render(<ApplicantCard applicant={mockApplicant} />);
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  test('handles missing match score', () => {
    const applicant = { ...mockApplicant, ai_match_score: 0 };
    render(<ApplicantCard applicant={applicant} />);
    expect(screen.queryByText('85%')).not.toBeInTheDocument();
  });

  test('handles missing city', () => {
    const applicant = { ...mockApplicant, candidate: { ...mockApplicant.candidate, city: null } };
    render(<ApplicantCard applicant={applicant} />);
    expect(screen.queryByText('Bengaluru · 3 yr exp')).not.toBeInTheDocument();
  });

  test('handles missing skills', () => {
    const applicant = { ...mockApplicant, candidate: { ...mockApplicant.candidate, skills: [] } };
    render(<ApplicantCard applicant={applicant} />);
    expect(screen.queryByText('Driving (LMV)')).not.toBeInTheDocument();
  });

  test('handles unknown name', () => {
    const applicant = { ...mockApplicant, candidate: { ...mockApplicant.candidate, name: null } };
    render(<ApplicantCard applicant={applicant} />);
    expect(screen.getByText('Candidate')).toBeInTheDocument();
  });

  test('never displays contact details (privacy by design)', () => {
    const applicant = {
      ...mockApplicant,
      candidate: { ...mockApplicant.candidate, phone: '+919999999999', email: 'leak@example.com' },
    };
    const { container } = render(<ApplicantCard applicant={applicant} />);
    expect(container.textContent).not.toContain('+919999999999');
    expect(container.textContent).not.toContain('leak@example.com');
  });
});
