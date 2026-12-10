'use client';
import { createContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { toast } from 'react-toastify';
import * as authService from '@/services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = Cookies.get('accessToken') || localStorage.getItem('accessToken');
    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const persistSession = useCallback((userData, accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    Cookies.set('accessToken', accessToken, { expires: 7, sameSite: 'strict' });
    Cookies.set('refreshToken', refreshToken, { expires: 30, sameSite: 'strict' });
    setUser(userData);
  }, []);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authService.login(credentials);
      persistSession(response.user, response.accessToken, response.refreshToken);
      toast.success('Welcome back!');
      router.push('/employer/dashboard');
      return response.user;
    } catch (err) {
      const message = err.message || 'Login failed';
      setError(message);
      toast.error(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [router, persistSession]);

  // Step 1: request an SMS OTP for the phone number.
  const loginWithPhoneOTP = useCallback(async (phone) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authService.sendPhoneOTP(phone);
      if (!response?.success) {
        throw new Error(response?.message || 'Failed to send OTP');
      }
      localStorage.setItem('pendingPhoneOTP', phone);
      toast.success(`OTP sent to ${phone}`);
      return response;
    } catch (err) {
      const message = err.message || 'Failed to send OTP';
      setError(message);
      toast.error(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Step 2: verify the OTP and start the session.
  const verifyPhoneOTPCode = useCallback(async (otp, phoneOverride, role) => {
    setLoading(true);
    setError(null);
    const phone = phoneOverride || localStorage.getItem('pendingPhoneOTP');
    if (!phone) {
      const message = 'No pending OTP request. Please request a new code.';
      setError(message);
      toast.error(message);
      setLoading(false);
      throw new Error(message);
    }
    try {
      const response = await authService.verifyPhoneOTP(phone, otp, role);
      if (!response?.success) {
        throw new Error(response?.message || 'Invalid or expired OTP');
      }
      const payload = response.data || {};
      persistSession(payload.user, payload.access, payload.refresh);
      localStorage.removeItem('pendingPhoneOTP');
      toast.success(response.is_new_user ? 'Welcome! Your account has been created.' : 'Welcome back!');
      router.push('/employer/dashboard');
      return payload.user;
    } catch (err) {
      const message = err.message || 'OTP verification failed';
      setError(message);
      toast.error(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [router, persistSession]);

  const register = useCallback(async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authService.register(userData);
      if (response?.otpRequired || !response?.accessToken) {
        toast.info('Account created — please verify your email to sign in');
        router.push('/auth/login');
        return response?.user;
      }
      persistSession(response.user, response.accessToken, response.refreshToken);
      toast.success('Account created successfully!');
      router.push('/employer/dashboard');
      return response.user;
    } catch (err) {
      const message = err.message || 'Registration failed';
      const errors = err.data?.errors || {};
      const detail = Object.values(errors).flat().find((v) => typeof v === 'string' && v.length);
      const friendly = detail?.toLowerCase().includes('already exists')
        ? 'An account with this phone or email already exists. Please sign in instead, or use different details.'
        : detail || message;
      setError(friendly);
      toast.error(friendly);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [router, persistSession]);

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    setUser(null);
    toast.info('Logged out');
    router.push('/auth/login');
  }, [router]);

  const forgotPassword = useCallback(async (email) => {
    setLoading(true);
    try {
      const response = await authService.forgotPassword(email);
      toast.success('Password reset email sent!');
      return response;
    } catch (err) {
      toast.error(err.message || 'Failed to send reset email');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const resetPassword = useCallback(async (token, password) => {
    setLoading(true);
    try {
      const response = await authService.resetPassword(token, password);
      toast.success('Password reset successful!');
      return response;
    } catch (err) {
      toast.error(err.message || 'Failed to reset password');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateUser = useCallback((userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    login,
    loginWithPhoneOTP,
    verifyPhoneOTPCode,
    register,
    logout,
    forgotPassword,
    resetPassword,
    updateUser,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
