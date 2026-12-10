import api from './api';

export const login = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  const payload = data?.data || {};
  // Backend envelope: {success, data: {user, access, refresh}}
  return {
    accessToken: payload.access,
    refreshToken: payload.refresh,
    user: payload.user,
    success: data?.success,
  };
};

export const register = async (userData) => {
  const { data } = await api.post('/auth/register', {
    name: userData.name || userData.companyName || '',
    email: userData.email,
    phone: userData.phone || undefined,
    password: userData.password,
    confirm_password: userData.confirmPassword || userData.confirm_password,
    role: userData.role || 'employer',
  });
  // Backend sends an OTP to the email — no tokens until verification.
  return { success: data?.success, user: data?.data, otpRequired: true };
};

export const refreshToken = async (refreshToken) => {
  const { data } = await api.post('/auth/refresh', { refresh: refreshToken });
  return data;
};

export const sendPhoneOTP = async (phone) => {
  const { data } = await api.post('/auth/phone/send-otp/', { phone });
  return data;
};

export const verifyPhoneOTP = async (phone, otp, role) => {
  const payload = { phone, otp };
  if (role) payload.role = role;
  const { data } = await api.post('/auth/phone/verify/', payload);
  return data;
};

export const forgotPassword = async (email) => {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
};

export const resetPassword = async (token, password) => {
  const { data } = await api.post('/auth/reset-password', { token, password });
  return data;
};

export const verifyEmail = async (token) => {
  const { data } = await api.post('/auth/verify-email', { token });
  return data;
};

export const getProfile = async () => {
  const { data } = await api.get('/auth/profile');
  return data;
};

export const updateProfile = async (profileData) => {
  const { data } = await api.patch('/auth/profile', profileData);
  return data;
};

export const changePassword = async (currentPassword, newPassword) => {
  const { data } = await api.put('/auth/change-password', { currentPassword, newPassword });
  return data;
};

export const loginWithGoogle = async (idToken) => {
  const { data } = await api.post('/auth/google', { idToken });
  return data;
};

export const loginWithLinkedIn = async (code) => {
  const { data } = await api.post('/auth/linkedin', { code });
  return data;
};

export default {
  login,
  register,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  getProfile,
  updateProfile,
  changePassword,
  loginWithGoogle,
  loginWithLinkedIn,
};
