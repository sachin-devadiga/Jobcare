import axios from 'axios';
import Cookies from 'js-cookie';
import { API_BASE_URL } from '@/utils/constants';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Endpoints that must never carry an Authorization header. Sending a stale
// token to a public endpoint makes Django reject it with 401 before the view
// runs (the "User not found" error on Signup).
const PUBLIC_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-otp',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
  '/auth/phone/send-otp',
  '/auth/phone/verify',
  '/auth/otp/resend',
  '/auth/otp/email/request',
  '/auth/otp/email/verify',
  '/auth/phone/verify-firebase',
  '/admin/login',
  '/admin/verify-otp',
];

const isPublicEndpoint = (url = '') => {
  const clean = url.split('?')[0];
  return PUBLIC_ENDPOINTS.some((endpoint) => clean === endpoint || clean === `${endpoint}/`);
};

api.interceptors.request.use(
  (config) => {
    if (!isPublicEndpoint(config.url) && !config.skipAuth) {
      const token = Cookies.get('accessToken') || localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } else if (config.headers) {
      delete config.headers.Authorization;
    }
    // Django serves routes with a trailing slash. A missing slash would make
    // GETs survive only via a 301 redirect while POST/PUT would fail outright.
    if (
      config.url &&
      !/^https?:\/\//i.test(config.url) &&
      !config.url.endsWith('/') &&
      !config.url.includes('?')
    ) {
      config.url = `${config.url}/`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Public endpoints never need token refresh (a 401 there is a real auth
    // failure, e.g. wrong credentials). Do not loop or redirect.
    if (error.response?.status === 401 && !originalRequest._retry && !isPublicEndpoint(originalRequest.url) && !originalRequest.skipAuth) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = Cookies.get('refreshToken') || localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const { data: refreshRes } = await axios.post(`${API_BASE_URL}/auth/refresh/`, {
          refresh: refreshToken,
        });
        const payload = refreshRes?.data || refreshRes;
        const accessToken = payload.access;
        const newRefreshToken = payload.refresh || refreshToken;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);
        Cookies.set('accessToken', accessToken, { expires: 7, secure: true, sameSite: 'strict' });
        Cookies.set('refreshToken', newRefreshToken, { expires: 30, secure: true, sameSite: 'strict' });

        processQueue(null, accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');

        if (typeof window !== 'undefined') {
          window.location.href = '/auth/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    const message = error.response?.data?.message || error.message || 'Something went wrong';
    const status = error.response?.status;

    return Promise.reject({
      message,
      status,
      data: error.response?.data,
    });
  }
);

export default api;
