'use client';
import { useState, useEffect, useCallback } from 'react';
import * as applicationService from '@/services/applicationService';
import { toast } from 'react-toastify';

/**
 * Employer applications hook — backed by the real endpoints:
 *   /applications/employer/all/  {success, data:{results,count,page,pages,per_page,status_counts}}
 *   /applications/{id}/status/ PATCH, /applications/bulk-status/ POST,
 *   /applications/{id}/interview/ POST + reschedule/cancel.
 *
 * Applicant rows expose NO candidate contact info (backend-omitted);
 * employer notes ride on the status update payload.
 */
export function useApplications(initialParams = {}) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusCounts, setStatusCounts] = useState({});
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [params, setParams] = useState(initialParams);

  const fetchApplications = useCallback(async (queryParams = params) => {
    setLoading(true);
    setError(null);
    try {
      const response = await applicationService.getApplications(queryParams);
      const payload = response?.data || {};
      setApplications(payload.results || []);
      setStatusCounts(payload.status_counts || {});
      setPagination({
        page: payload.page || queryParams.page || 1,
        limit: payload.per_page || queryParams.per_page || 10,
        total: payload.count || 0,
        totalPages: payload.pages || 0,
      });
    } catch (err) {
      setError(err.message || 'Failed to fetch applications');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const _applyUpdated = (updated) => {
    setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const updateStatus = useCallback(async (id, status, notes = '', extra = {}) => {
    try {
      const response = await applicationService.updateApplicationStatus(id, status, notes, extra);
      const updated = response.data || response;
      _applyUpdated(updated);
      toast.success(`Application status updated to ${status.replace(/_/g, ' ')}`);
      return updated;
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
      throw err;
    }
  }, []);

  const scheduleInterview = useCallback(async (id, interviewData) => {
    try {
      const response = await applicationService.scheduleInterview(id, interviewData);
      const updated = response.data || response;
      _applyUpdated(updated);
      toast.success('Interview scheduled successfully!');
      return updated;
    } catch (err) {
      toast.error(err.message || 'Failed to schedule interview');
      throw err;
    }
  }, []);

  const rescheduleInterview = useCallback(async (id, interviewData) => {
    try {
      const response = await applicationService.rescheduleInterview(id, interviewData);
      const updated = response.data || response;
      _applyUpdated(updated);
      toast.success('Interview rescheduled!');
      return updated;
    } catch (err) {
      toast.error(err.message || 'Failed to reschedule interview');
      throw err;
    }
  }, []);

  const cancelInterview = useCallback(async (id) => {
    try {
      const response = await applicationService.cancelInterview(id);
      const updated = response.data || response;
      _applyUpdated(updated);
      toast.success('Interview cancelled — candidate stays shortlisted');
      return updated;
    } catch (err) {
      toast.error(err.message || 'Failed to cancel interview');
      throw err;
    }
  }, []);

  const bulkUpdateStatus = useCallback(async (ids, status, extra = {}) => {
    try {
      const response = await applicationService.bulkUpdateStatus(ids, status, extra);
      toast.success(response.message || `Moved ${ids.length} application(s) to ${status.replace(/_/g, ' ')}`);
      await fetchApplications(params);
      return response;
    } catch (err) {
      toast.error(err.message || 'Bulk update failed');
      throw err;
    }
  }, [fetchApplications, params]);

  // NOTE: employer notes are saved together with a status change through
  // updateStatus(id, status, note) — the backend has no standalone notes API.

  const setPage = useCallback((page) => setParams((prev) => ({ ...prev, page })), []);
  const setFilters = useCallback((filters) => setParams((prev) => ({ ...prev, ...filters, page: 1 })), []);

  return {
    applications,
    loading,
    error,
    statusCounts,
    pagination,
    params,
    updateStatus,
    scheduleInterview,
    rescheduleInterview,
    cancelInterview,
    bulkUpdateStatus,
    setPage,
    setFilters,
    refresh: fetchApplications,
  };
}

export default useApplications;
