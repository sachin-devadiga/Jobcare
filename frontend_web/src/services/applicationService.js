import api from './api';

/**
 * Application service — wired to the real Django endpoints (Stage 04).
 *
 *   GET   /applications/employer/all/          → employer-wide applicant list
 *                                                (search/status/job/ordering/page + status_counts)
 *   GET   /applications/{id}/                  → application detail
 *   PATCH /applications/{id}/status/           → status + rejection_reason + employer_notes
 *   POST  /applications/bulk-status/           → bulk update (max 50, ownership enforced)
 *   POST  /applications/{id}/interview/        → schedule interview
 *   PATCH /applications/{id}/interview/reschedule/
 *   POST  /applications/{id}/interview/cancel/
 *   GET   /applications/employer/interviews/   → all interviews (upcoming filter)
 *   GET   /applications/job/{job_id}/          → applications for one job
 *
 * Candidate contact fields (email/phone) are intentionally absent from
 * employer list payloads — contact happens via resume links and in-app chat.
 */
export const getApplications = async (params = {}) => {
  const { data } = await api.get('/applications/employer/all', { params });
  return data;
};

export const getApplicationById = async (id) => {
  const { data } = await api.get(`/applications/${id}`);
  return data;
};

export const updateApplicationStatus = async (id, status, notes = '', extra = {}) => {
  const { data } = await api.patch(`/applications/${id}/status`, {
    status,
    ...(notes ? { employer_notes: notes } : {}),
    ...extra,
  });
  return data;
};

export const bulkUpdateStatus = async (ids, status, extra = {}) => {
  const { data } = await api.post('/applications/bulk-status', { ids, status, ...extra });
  return data;
};

export const scheduleInterview = async (id, interviewData) => {
  const { data } = await api.post(`/applications/${id}/interview`, interviewData);
  return data;
};

export const rescheduleInterview = async (id, interviewData) => {
  const { data } = await api.patch(`/applications/${id}/interview/reschedule`, interviewData);
  return data;
};

export const cancelInterview = async (id) => {
  const { data } = await api.post(`/applications/${id}/interview/cancel`);
  return data;
};

export const getInterviews = async (params = {}) => {
  const { data } = await api.get('/applications/employer/interviews', { params });
  return data;
};

export default {
  getApplications,
  getApplicationById,
  updateApplicationStatus,
  bulkUpdateStatus,
  scheduleInterview,
  rescheduleInterview,
  cancelInterview,
  getInterviews,
};
