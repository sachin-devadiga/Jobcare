import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  Box, Typography, Button, Grid, Chip, Tabs, Tab, Paper,
  Stack, Alert, Card, CardContent,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import StatusBadge from '@/components/common/StatusBadge';
import JobStats from '@/components/jobs/JobStats';
import JobForm from '@/components/jobs/JobForm';
import ApplicantCard from '@/components/applications/ApplicantCard';
import StatusUpdateModal from '@/components/applications/StatusUpdateModal';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import * as jobService from '@/services/jobService';
import * as applicationService from '@/services/applicationService';
import { formatSalaryRange, formatRelativeTime, formatNumber } from '@/utils/formatters';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import PublishIcon from '@mui/icons-material/Publish';
import PauseCircleIcon from '@mui/icons-material/PauseCircle';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { toast } from 'react-toastify';

const STATUS_ACTIONS = {
  draft: [{ label: 'Publish', status: 'active', icon: <PublishIcon />, color: 'primary' }],
  paused: [{ label: 'Resume', status: 'active', icon: <PublishIcon />, color: 'primary' }, { label: 'Close', status: 'closed', icon: <CloseIcon />, color: 'error' }],
  active: [{ label: 'Pause', status: 'paused', icon: <PauseCircleIcon />, color: 'warning' }, { label: 'Close', status: 'closed', icon: <CloseIcon />, color: 'error' }],
  closed: [],
  filled: [],
};

/**
 * Job detail & management (Stage 04) — real endpoints:
 *   GET  /jobs/{id}/, GET /analytics/jobs/{id}/, GET /applications/job/{id}/
 *   PATCH /jobs/{id}/, POST /jobs/{id}/status-action/, POST /jobs/{id}/duplicate/
 */
export default function JobDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const [job, setJob] = useState(null);
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(0); // 0 applicants, 1 performance, 2 edit
  const [saving, setSaving] = useState(false);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [statusModal, setStatusModal] = useState(null); // status string to move to

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [jobRes, statsRes, appsRes] = await Promise.all([
        jobService.getJobById(id),
        jobService.getJobStats(id).catch(() => null),
        jobService.getJobApplications(id).catch(() => null),
      ]);
      setJob(jobRes.data || jobRes);
      setStats(statsRes?.data || null);
      setApplications(appsRes?.data?.results || []);
    } catch (err) {
      setError(err.message || 'Failed to load job details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const runStatusAction = async (status) => {
    setStatusModal(null);
    try {
      const action = { active: jobService.publishJob, paused: jobService.pauseJob, closed: jobService.closeJob }[status];
      const response = await action(id);
      setJob(response.data || response);
      toast.success(`Job ${status === 'active' ? 'published' : status === 'paused' ? 'paused' : 'closed'}`);
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  const handleDuplicate = async () => {
    setConfirmDuplicate(false);
    try {
      const res = await jobService.duplicateJob(id);
      toast.success('Job duplicated as a draft');
      router.push(`/employer/jobs/${(res.data || res).id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to duplicate');
    }
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      // Status changes go exclusively through /status-action/ transitions.
      await jobService.updateJob(id, { ...payload, status: undefined });
      toast.success('Job updated');
      setEditing(false);
      await fetchData();
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardLayout><LoadingSpinner message="Loading job details..." /></DashboardLayout>;
  if (error) return <DashboardLayout><ErrorState message={error} onRetry={fetchData} /></DashboardLayout>;
  if (!job) return null;

  const actions = STATUS_ACTIONS[job.status] || [];
  const jobApplicants = applications;

  return (
    <DashboardLayout>
      <Box sx={{ mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/employer/jobs')} variant="text" sx={{ mb: 1 }}>
          Back to Jobs
        </Button>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5, flexWrap: 'wrap' }}>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>{job.title}</Typography>
              <StatusBadge status={job.status} />
              {Boolean(job.is_urgent) && <Chip size="small" label="Urgent" sx={{ bgcolor: '#FEE2E2', color: '#B91C1C', fontWeight: 700 }} />}
              {Boolean(job.is_remote) && <Chip size="small" label="WFH" sx={{ bgcolor: '#E0F2FE', color: '#0369A1', fontWeight: 700 }} />}
            </Box>
            <Typography variant="body2" color="text.secondary">
              {[job.location, job.city, job.state].filter(Boolean).join(', ')} · {job.job_type?.replace(/_/g, ' ')} · {job.shift_timing} shift
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            {actions.map((a) => (
              <Button
                key={a.status} variant="outlined" startIcon={a.icon} color={a.color}
                onClick={() => setStatusModal(a.status)} sx={{ borderRadius: 2 }}
              >
                {a.label}
              </Button>
            ))}
            <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={() => setConfirmDuplicate(true)} sx={{ borderRadius: 2 }}>
              Duplicate
            </Button>
            <Button variant="contained" startIcon={<EditIcon />} onClick={() => setTab(2)} sx={{ borderRadius: 2 }}>
              Edit
            </Button>
          </Stack>
        </Box>
      </Box>

      {job.status === 'draft' && (
        <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
          This job is a <strong>draft</strong> — candidates cannot see it. Publish it to start receiving applications.
        </Alert>
      )}
      {job.status === 'closed' && (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          This job is closed. Duplicate it to post a similar opening without retyping the details.
        </Alert>
      )}

      <JobStats
        stats={{
          views: job.views_count,
          applications: job.application_count,
          saves: job.save_count,
          openings: job.openings,
        }}
      />

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        {(job.salary_min || job.salary_max) && (
          <Chip label={formatSalaryRange(job.salary_min, job.salary_max, 'INR', job.salary_type)} variant="outlined" />
        )}
        <Chip label={`${formatNumber(job.application_count)} applicants`} variant="outlined" />
        <Chip label={`${job.openings} opening${job.openings === 1 ? '' : 's'}`} variant="outlined" />
        {(job.education_required || []).map((e) => <Chip key={e} label={e} variant="outlined" />)}
        <Chip label={`Created ${formatRelativeTime(job.created_at)}`} variant="outlined" />
      </Box>

      <Box sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label={`Applicants (${jobApplicants.length})`} />
          <Tab label="Performance" />
          <Tab label={editing ? 'Edit Job' : 'Details'} />
        </Tabs>
      </Box>

      {tab === 0 && (
        jobApplicants.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography color="text.secondary">No applicants yet — share the job with candidates near you.</Typography>
          </Box>
        ) : (
          <Grid container spacing={2.5}>
            {jobApplicants.map((app) => (
              <Grid item xs={12} sm={6} lg={4} key={app.id}>
                <ApplicantCard applicant={{ ...app, job_details: { ...(app.job_details || {}), title: job.title, company_name: job.company_name } }} />
              </Grid>
            ))}
          </Grid>
        )
      )}

      {tab === 1 && (
        <Paper sx={{ p: 3, borderRadius: 3 }}>
          {stats ? (
            <>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Application breakdown</Typography>
              <Grid container spacing={2} sx={{ mb: 3 }}>
                {(stats.application_breakdown || []).map((row) => (
                  <Grid item xs={6} sm={3} key={row.status}>
                    <Card variant="outlined" sx={{ borderRadius: 2, textAlign: 'center', py: 2 }}>
                      <CardContent sx={{ py: '0 !important' }}>
                        <Typography variant="h4" sx={{ fontWeight: 800 }}>{row.count}</Typography>
                        <Typography variant="caption" color="text.secondary">{(row.status || '').replace(/_/g, ' ')}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Applications per day (last 30 days)</Typography>
              {(stats.daily_applications || []).length === 0 ? (
                <Typography variant="body2" color="text.secondary">No application activity yet.</Typography>
              ) : (
                <Stack spacing={1}>
                  {stats.daily_applications.slice(-14).map((d) => (
                    <Box key={d.date} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="caption" sx={{ width: 90, color: 'text.secondary' }}>{d.date}</Typography>
                      <Box sx={{ flex: 1, bgcolor: 'grey.100', borderRadius: 2, height: 10 }}>
                        <Box sx={{
                          width: `${Math.min(100, (d.count / Math.max(1, Math.max(...stats.daily_applications.map((x) => x.count)))) * 100)}%`,
                          bgcolor: '#13294B', height: '100%', borderRadius: 2,
                        }} />
                      </Box>
                      <Typography variant="caption" sx={{ fontWeight: 700, width: 24 }}>{d.count}</Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </>
          ) : (
            <Typography color="text.secondary">Analytics will appear as candidates engage with this job.</Typography>
          )}
        </Paper>
      )}

      {tab === 2 && (
        <JobForm job={job} onSubmit={handleSave} loading={saving} />
      )}

      <ConfirmDialog
        open={confirmDuplicate}
        onClose={() => setConfirmDuplicate(false)}
        onConfirm={handleDuplicate}
        title="Duplicate Job"
        message="A draft copy of this job will be created which you can edit and publish."
        confirmText="Duplicate"
      />

      <StatusUpdateModal
        open={Boolean(statusModal)}
        onClose={() => setStatusModal(null)}
        currentStatus={job.status}
        onSubmit={() => runStatusAction(statusModal)}
        requiresReason={false}
      />
    </DashboardLayout>
  );
}
