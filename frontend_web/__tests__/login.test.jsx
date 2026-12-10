import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LoginPage from '@/pages/auth/login';
import { useAuth } from '@/hooks/useAuth';

jest.mock('@/hooks/useAuth');

describe('LoginPage', () => {
  const loginWithPhoneOTP = jest.fn();
  const verifyPhoneOTPCode = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    loginWithPhoneOTP.mockResolvedValue({});
    verifyPhoneOTPCode.mockResolvedValue({});
    useAuth.mockReturnValue({
      loginWithPhoneOTP,
      verifyPhoneOTPCode,
      loading: false,
    });
  });

  test('renders employer phone-login form', () => {
    render(<LoginPage />);
    expect(screen.getByText('Employer Login')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone Number')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send OTP' })).toBeInTheDocument();
    expect(screen.getByText('Create Account')).toBeInTheDocument();
  });

  test('validates phone number before requesting an OTP', async () => {
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));

    expect(await screen.findByText(/Enter a valid phone number/)).toBeInTheDocument();
    expect(loginWithPhoneOTP).not.toHaveBeenCalled();
  });

  test('normalizes the phone number and advances to the OTP step', async () => {
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '9019808476' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));

    await waitFor(() => {
      expect(loginWithPhoneOTP).toHaveBeenCalledWith('+919019808476');
    });
    expect(await screen.findByText('Verify your number')).toBeInTheDocument();
    expect(screen.getByLabelText('Enter OTP')).toBeInTheDocument();
  });

  test('verifies the OTP with the employer role', async () => {
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '9019808476' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));
    await screen.findByText('Verify your number');

    fireEvent.change(screen.getByLabelText('Enter OTP'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify & Sign In' }));

    await waitFor(() => {
      expect(verifyPhoneOTPCode).toHaveBeenCalledWith('123456', '+919019808476', 'employer');
    });
  });

  test('can go back to the phone step from the OTP step', async () => {
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '9019808476' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));
    await screen.findByText('Verify your number');

    fireEvent.click(screen.getByRole('button', { name: 'Change number' }));
    expect(screen.getByText('Employer Login')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone Number')).toBeInTheDocument();
  });

  test('disables the send button while loading', () => {
    useAuth.mockReturnValue({
      loginWithPhoneOTP,
      verifyPhoneOTPCode,
      loading: true,
    });
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: 'Send OTP' })).toBeDisabled();
  });
});
