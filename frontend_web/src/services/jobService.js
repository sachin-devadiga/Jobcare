import api from './api';

/**
 * Job service — wired to the real Django endpoints (Stage 04).
 *
 *   GET    /jobs/my-listings/        → employer's own jobs (page/per_page)
 *   GET    /jobs/{id}/               → job detail (owner or public)
 *   POST   /jobs/                    → create (employer only)
 *   PATCH  /jobs/{id}/               → update
 *   DELETE /jobs/{id}/               → delete
 *   POST   /jobs/{id}/status-action/ → publish/pause/close via validated transitions
 *   POST   /jobs/{id}/duplicate/     → duplicate as draft
 *   GET    /jobs/{id}/applicants-count/
 *   GET    /analytics/jobs/{id}/     → per-job analytics
 *
 * All responses use the {success, data} envelope; data is returned unwrapped.
 */
export const getJobs = async (params = {}) => {
  const { data } = await api.get('/jobs/my-listings', { params });
  return data;
};

export const getJobById = async (id) => {
  const { data } = await api.get(`/jobs/${id}`);
  return data;
};

export const createJob = async (jobData) => {
  const { data } = await api.post('/jobs', jobData);
  return data;
};

export const updateJob = async (id, jobData) => {
  const { data } = await api.patch(`/jobs/${id}`, jobData);
  return data;
};

export const deleteJob = async (id) => {
  const { data } = await api.delete(`/jobs/${id}`);
  return data;
};

const setStatus = async (id, status) => {
  const { data } = await api.post(`/jobs/${id}/status-action`, { status });
  return data;
};

export const publishJob = (id) => setStatus(id, 'active');
export const pauseJob = (id) => setStatus(id, 'paused');
export const closeJob = (id) => setStatus(id, 'closed');

export const duplicateJob = async (id) => {
  const { data } = await api.post(`/jobs/${id}/duplicate`);
  return data;
};

export const getJobStats = async (id) => {
  const { data } = await api.get(`/analytics/jobs/${id}`);
  return data;
};

export const getJobApplications = async (id, params = {}) => {
  const { data } = await api.get(`/applications/job/${id}`, { params });
  return data;
};

// Categories for the job form (real GET /jobs/categories/)
export const getCategories = async () => {
  const { data } = await api.get('/jobs/categories');
  return data;
};

export default {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  publishJob,
  pauseJob,
  closeJob,
  duplicateJob,
  getJobStats,
  getJobApplications,
  getCategories,
};
