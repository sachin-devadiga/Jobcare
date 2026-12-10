'use client';
import { useState, useEffect, useCallback } from 'react';
import * as jobService from '@/services/jobService';
import { toast } from 'react-toastify';

/**
 * Employer jobs hook — backed by the real endpoints:
 *   /jobs/my-listings/  {success, data:{results,count,page,pages,per_page}}
 *   /jobs/ POST, /jobs/{id}/ PATCH/DELETE, /jobs/{id}/status-action/ POST
 */
export function useJobs(initialParams = {}) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [params, setParams] = useState(initialParams);

  const fetchJobs = useCallback(async (queryParams = params) => {
    setLoading(true);
    setError(null);
    try {
      const response = await jobService.getJobs(queryParams);
      const payload = response?.data || {};
      setJobs(payload.results || []);
      setPagination({
        page: payload.page || queryParams.page || 1,
        limit: payload.per_page || queryParams.per_page || 10,
        total: payload.count || 0,
        totalPages: payload.pages || 0,
      });
    } catch (err) {
      setError(err.message || 'Failed to fetch jobs');
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const _replaceJob = (updated, fallback) => (prev) =>
    prev.map((j) => (j._id === (fallback?.id || '') || j.id === (fallback?.id || '') ? (fallback || j) : j));

  const createJob = useCallback(async (jobData) => {
    try {
      const response = await jobService.createJob(jobData);
      const created = response.data || response;
      setJobs((prev) => [created, ...prev]);
      toast.success('Job created successfully!');
      return created;
    } catch (err) {
      toast.error(err.message || 'Failed to create job');
      throw err;
    }
  }, []);

  const updateJob = useCallback(async (id, jobData) => {
    try {
      const response = await jobService.updateJob(id, jobData);
      const updated = response.data || response;
      setJobs((prev) => prev.map((j) => (j.id === id ? updated : j)));
      toast.success('Job updated successfully!');
      return updated;
    } catch (err) {
      toast.error(err.message || 'Failed to update job');
      throw err;
    }
  }, []);

  const deleteJob = useCallback(async (id) => {
    try {
      await jobService.deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      toast.success('Job deleted successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to delete job');
      throw err;
    }
  }, []);

  const changeStatus = useCallback(async (fn, id, label) => {
    try {
      const response = await fn(id);
      const updated = response.data || response;
      setJobs((prev) => prev.map((j) => (j.id === id ? updated : j)));
      toast.success(label);
      return updated;
    } catch (err) {
      toast.error(err.message || 'Action failed');
      throw err;
    }
  }, []);

  const publishJob = useCallback((id) => changeStatus(jobService.publishJob, id, 'Job published'), [changeStatus]);
  const pauseJob = useCallback((id) => changeStatus(jobService.pauseJob, id, 'Job paused'), [changeStatus]);
  const closeJob = useCallback((id) => changeStatus(jobService.closeJob, id, 'Job closed'), [changeStatus]);

  const duplicateJob = useCallback(async (id) => {
    try {
      const response = await jobService.duplicateJob(id);
      const copy = response.data || response;
      setJobs((prev) => [copy, ...prev]);
      toast.success('Job duplicated as draft');
      return copy;
    } catch (err) {
      toast.error(err.message || 'Failed to duplicate job');
      throw err;
    }
  }, []);

  const setPage = useCallback((page) => setParams((p) => ({ ...p, page })), []);
  const setFilters = useCallback((filters) => setParams((p) => ({ ...p, ...filters, page: 1 })), []);

  return {
    jobs,
    loading,
    error,
    pagination,
    params,
    fetchJobs,
    createJob,
    updateJob,
    deleteJob,
    publishJob,
    pauseJob,
    closeJob,
    duplicateJob,
    setPage,
    setFilters,
    refresh: fetchJobs,
  };
}

export default useJobs;
