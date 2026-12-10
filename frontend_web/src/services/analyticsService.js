import api from './api';

/**
 * Analytics service.
 *
 * The Django backend exposes snake_case payloads under a `{success, data}`
 * envelope. This layer calls the real endpoints and maps the responses into
 * the shapes the dashboard/analytics pages expect — using only real backend
 * data (no mock values). Endpoints without a backend counterpart return
 * `null` so the UI renders honest empty states.
 */

const num = (v) => (typeof v === 'number' ? v : (parseInt(v, 10) || 0));

export const getDashboardStats = async () => {
  const [dashRes, trendsRes, jobsRes] = await Promise.all([
    api.get('/analytics/dashboard'),
    api.get('/analytics/application-trends', { params: { days: 30 } }).catch(() => null),
    api.get('/analytics/jobs').catch(() => null),
  ]);

  const d = dashRes?.data?.data || dashRes?.data || {};
  const statusCounts = {};
  (d.application_status_breakdown || []).forEach((row) => {
    statusCounts[row.status] = num(row.count);
  });

  const totalApplications = num(d.total_applications);
  const hiredLike = (statusCounts.selected || 0) + (statusCounts.offered || 0) + (statusCounts.hired || 0);

  const trendDaily = trendsRes?.data?.data?.daily_applications || [];

  const recentJobs = (Array.isArray(jobsRes?.data?.data) ? jobsRes.data.data : []).map((job) => ({
    id: job.id,
    title: job.title,
    status: job.status,
    views: num(job.views),
    applications: num(job.applications),
    interviews: num(job.interviews),
    hires: num(job.hires),
    minSalary: job.salary_min,
    maxSalary: job.salary_max,
    salaryType: job.salary_type,
    currency: 'INR',
    createdAt: job.created_at,
  }));

  const recentApplications = (d.recent_applications || []).map((app) => ({
    id: app.id,
    name: app.employee_name || 'Unknown',
    jobTitle: app.job_title,
    status: app.status,
    matchScore: app.ai_match_score,
    appliedAt: app.applied_at,
  }));

  return {
    activeJobs: num(d.active_jobs),
    totalJobs: num(d.total_jobs),
    pausedJobs: num(d.paused_jobs),
    closedJobs: num(d.closed_jobs),
    totalApplicants: totalApplications,
    totalViews: num(d.total_views),
    interviewsToday: num(d.interviews_today),
    newMessages: num(d.unread_messages),
    hireRate: totalApplications > 0 ? Math.round((hiredLike / totalApplications) * 1000) / 10 : 0,
    avgTimeToHire: null,
    jobsSparkline: (d.monthly_job_postings || []).map((m) => num(m.count)),
    applicantsSparkline: trendDaily.map((t) => num(t.count)),
    applicationStatusBreakdown: d.application_status_breakdown || [],
    recentJobs,
    recentApplications,
    jobPerformance: recentJobs,
    recentActivity: [],
    averageAiMatchScore: d.average_ai_match_score ?? null,
  };
};

export const getJobAnalytics = async (jobId = null, params = {}) => {
  if (jobId) {
    const { data } = await api.get(`/analytics/jobs/${jobId}`, { params });
    return data;
  }
  // Employer-wide job performance overview.
  const { data } = await api.get('/analytics/jobs');
  const jobs = data?.data || [];
  return { data: { jobs } };
};

const STAGE_LABELS = {
  applied: 'Applied',
  under_review: 'Reviewed',
  shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview Scheduled',
  selected: 'Selected',
  offered: 'Offered',
  hired: 'Hired',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

export const getApplicationAnalytics = async (params = {}) => {
  const { data } = await api.get('/analytics/applications', { params });
  const d = data?.data || data || {};
  return {
    data: {
      ...d,
      funnel: (d.funnel || []).map((f) => ({
        name: STAGE_LABELS[f.stage] || f.stage,
        value: num(f.count),
      })),
      locations: (d.locations || []).map((l) => ({
        name: l.location,
        count: num(l.count),
      })),
      categories: (d.categories || []).map((c) => ({
        name: c.category,
        count: num(c.count),
      })),
    },
  };
};

export const getApplicationTrends = async (params = {}) => {
  const { data } = await api.get('/analytics/application-trends', { params: { days: 30, ...params } });
  const d = data?.data || data || {};
  return {
    data: (d.daily_applications || []).map((t) => ({
      date: t.date,
      applications: num(t.count),
    })),
  };
};

// The following metrics have no backend endpoint yet (Stage 5 backend work).
// They resolve to null so callers render real empty states instead of fake data.
export const getRevenueAnalytics = async () => null;
export const getSourceAnalytics = async () => null;
export const getDemographics = async () => null;
export const getSkillAnalytics = async () => null;
export const getLocationAnalytics = async () => null;
export const getTrendData = async () => null;
export const exportAnalytics = async () => {
  throw new Error('Analytics export is not available yet');
};

export default {
  getDashboardStats,
  getJobAnalytics,
  getApplicationAnalytics,
  getApplicationTrends,
  getRevenueAnalytics,
  getSourceAnalytics,
  getDemographics,
  getSkillAnalytics,
  getLocationAnalytics,
  getTrendData,
  exportAnalytics,
};
