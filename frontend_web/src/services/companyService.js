import api from './api';

/**
 * Company service — real backend endpoints (Stage 04).
 *
 *   GET   /companies/mine/  → the employer's own company (404 if none linked)
 *   PATCH /companies/mine/  → update own company (multipart accepted for logo/banner)
 *   GET   /companies/{id}/  → public company detail
 *   POST  /companies/       → create a company (employer only)
 *
 * Verification status is set by admins (POST /companies/{id}/verify/) and is
 * read-only for employers.
 */
export const getMyCompany = async () => {
  const { data } = await api.get('/companies/mine');
  return data;
};

export const updateMyCompany = async (profileData) => {
  const isForm = typeof FormData !== 'undefined' && profileData instanceof FormData;
  const { data } = await api.patch('/companies/mine', profileData, isForm
    ? { headers: { 'Content-Type': 'multipart/form-data' } }
    : undefined);
  return data;
};

export const createCompany = async (profileData) => {
  const { data } = await api.post('/companies', profileData);
  return data;
};

export const getCompanyById = async (id) => {
  const { data } = await api.get(`/companies/${id}`);
  return data;
};

// Convenience aliases kept for existing imports
export const getCompanyProfile = getMyCompany;
export const updateCompanyProfile = updateMyCompany;

export default {
  getMyCompany,
  updateMyCompany,
  createCompany,
  getCompanyById,
  getCompanyProfile,
  updateCompanyProfile,
};
