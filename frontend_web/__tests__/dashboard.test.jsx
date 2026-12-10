import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import DashboardPage from '@/pages/employer/dashboard';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';

jest.mock('@/hooks/useAuth');
jest.mock('@/hooks/useAnalytics');
jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@/components/layout/DashboardLayout', () => ({ children }) => <div>{children}</div>);

describe('DashboardPage', () => {
  const refresh = jest.fn();
  const mockStats = {
    activeJobs: 12,
    totalApplicants: 145,
    interviewsToday: 3,
    newMessages: 8,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      user: { name: 'Test Employer', companyName: 'Test Corp', email: 'test@test.com' },
    });
    useAnalytics.mockReturnValue({
      dashboardStats: mockStats,
      loading: false,
      error: null,
      refresh,
    });
  });

  test('renders the dashboard with employer name and stat cards', () => {
    const { container } = render(<DashboardPage />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText(/Welcome back, Test Corp/)).toBeInTheDocument();
    ['Active Jobs', 'Total Applicants', 'Interviews', 'Messages'].forEach((label) => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
    expect(screen.getAllByText('12').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.MuiSkeleton-root').length).toBe(0);
  });

  test('shows skeletons while the initial stats are loading', () => {
    useAnalytics.mockReturnValue({ dashboardStats: null, loading: true, error: null, refresh });
    const { container } = render(<DashboardPage />);
    expect(container.querySelectorAll('.MuiSkeleton-root').length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  test('shows the analytics error with a working retry action', () => {
    useAnalytics.mockReturnValue({
      dashboardStats: null,
      loading: false,
      error: 'Failed to load data',
      refresh,
    });
    render(<DashboardPage />);
    expect(screen.getByText('Failed to load data')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  test('renders job and application sections with quick actions', () => {
    render(<DashboardPage />);
    expect(screen.getByText('Your Jobs')).toBeInTheDocument();
    expect(screen.getByText('Recent Applications')).toBeInTheDocument();
    expect(screen.getByText('Quick Filters')).toBeInTheDocument();
    expect(screen.getAllByText('Post a Job').length).toBeGreaterThanOrEqual(1);
  });
});
