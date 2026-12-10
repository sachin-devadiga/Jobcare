import { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Button, MenuItem, TextField, FormControl, InputLabel, Select, LinearProgress } from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import KanbanBoard from '@/components/employer/KanbanBoard';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import InfoIcon from '@mui/icons-material/Info';
import { useApplications } from '@/hooks/useApplications';
import { useJobs } from '@/hooks/useJobs';
import { toast } from 'react-toastify';

/**
 * Recruitment pipeline (Stage 04) — Kanban view over
 * GET /applications/employer/all/ with drag & drop status moves through
 * PATCH /applications/{id}/status/. The backend rejects invalid transitions
 * (e.g. out of terminal states) and the board refreshes to stay truthful.
 */
const ALLOWED_TRANSITIONS = {
  applied: ['under_review', 'shortlisted', 'rejected'],
  under_review: ['shortlisted', 'interview_scheduled', 'rejected'],
  shortlisted: ['interview_scheduled', 'selected', 'rejected'],
  interview_scheduled: ['selected', 'rejected', 'shortlisted'],
  selected: ['offered', 'hired', 'rejected'],
  offered: ['hired', 'rejected'],
};

const NEXT_DEFAULT = {
  applied: 'under_review',
  under_review: 'shortlisted',
  shortlisted: 'interview_scheduled',
  interview_scheduled: 'selected',
  selected: 'offered',
  offered: 'hired',
};

export default function PipelinePage() {
  const { applications, loading, error, refresh, updateStatus } = useApplications({ per_page: 200 });
  const { jobs } = useJobs({ per_page: 50 });
  const [jobFilter, setJobFilter] = useState('');

  const visible = jobFilter ? applications.filter((a) => a.job === jobFilter || a.job_details?.id === jobFilter) : applications;

  const handleMove = useCallback(async (id, newStatus) => {
    const app = applications.find((a) => a.id === id);
    if (!app) return;
    const allowed = ALLOWED_TRANSITIONS[app.status] || [];
    if (!allowed.includes(newStatus)) {
      toast.error(`Cannot move from "${(app.status || '').replace(/_/g, ' ')}" to "${newStatus.replace(/_/g, ' ')}" — use the applicant page for special actions.`);
      return;
    }
    try {
      await updateStatus(id, newStatus);
    } catch {
      await refresh();
    }
  }, [applications, updateStatus, refresh]);

  return (
    <DashboardLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Hiring Pipeline</Typography>
          <Typography variant="body2" color="text.secondary">
            Drag candidates between stages — every move is recorded and the candidate is notified.
          </Typography>
        </Box>
        <FormControl size="small" sx={{ minWidth: 220, bgcolor: 'background.paper' }}>
          <InputLabel>Filter by job</InputLabel>
          <Select label="Filter by job" value={jobFilter} onChange={(e) => setJobFilter(e.target.value)}>
            <MenuItem value="">All jobs</MenuItem>
            {(jobs || []).map((j) => <MenuItem key={j.id} value={j.id}>{j.title}</MenuItem>)}
          </Select>
        </FormControl>
      </Box>

      {loading ? (
        <LoadingSpinner message="Loading pipeline…" fullPage={false} />
      ) : error && !applications.length ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <>
          <KanbanBoard applications={visible} onMove={handleMove} />
          <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
            <InfoIcon sx={{ fontSize: 16 }} />
            <Typography variant="caption">
              Rejected and withdrawn applications are final states shown at the end of the board.
            </Typography>
          </Box>
        </>
      )}
    </DashboardLayout>
  );
}
