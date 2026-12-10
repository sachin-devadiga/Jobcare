import { useState } from 'react';
import {
  Box, Typography, Button, Grid, Chip, Stack,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import JobCard from '@/components/jobs/JobCard';
import JobFilters from '@/components/jobs/JobFilters';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { useJobs } from '@/hooks/useJobs';
import AddIcon from '@mui/icons-material/Add';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';

const APNA_GREEN = '#1F8268';
const APNA_INK = '#190A28';
const APNA_MUTED = '#8C8594';
const APNA_BORDER = '#E8E7EA';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Drafts' },
  { value: 'paused', label: 'Paused' },
  { value: 'closed', label: 'Closed' },
];

/**
 * Employer job listings — GET /jobs/my-listings/ with client-side filters.
 * Card actions map to /status-action/ (publish/pause/close), /duplicate/ and delete.
 */
export default function JobsPage() {
  const router = useRouter();
  const {
    jobs, loading, error, pagination,
    deleteJob, publishJob, pauseJob, closeJob, duplicateJob,
    setPage, setFilters, refresh,
  } = useJobs({ per_page: 12 });
  const [search, setSearch] = useState('');
  const [filters, setLocalFilters] = useState({});
  const [statusTab, setStatusTab] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const handleFilterChange = (newFilters) => {
    setLocalFilters(newFilters);
    setFilters(newFilters);
  };

  const handleSearch = (term) => {
    setSearch(term);
    setFilters({ ...filters, search: term });
  };

  const changeStatusTab = (tab) => {
    setStatusTab(tab);
    setFilters({ ...filters, status: tab });
  };

  const confirmDeleteJob = async () => {
    if (confirmDelete) {
      try {
        await deleteJob(confirmDelete.value);
      } catch { /* toast shown by hook */ }
      setConfirmDelete(null);
    }
  };

  const handleStatusAction = async (fn, id, label) => {
    try {
      await fn(id);
    } catch (err) {
      toast.error(err.message || `Could not ${label.toLowerCase()} job`);
    }
  };

  return (
    <DashboardLayout>
      {/* Header Section */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5, color: APNA_INK }}>My Jobs</Typography>
            <Typography variant="body2" sx={{ color: APNA_MUTED }}>
              {pagination.total} job posting{pagination.total === 1 ? '' : 's'}
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => router.push('/employer/post-job')}
            sx={{ bgcolor: APNA_GREEN, '&:hover': { bgcolor: '#1a6b56' }, borderRadius: 2 }}
          >
            Post New Job
          </Button>
        </Box>

        {/* Status Filter Tabs */}
        <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', gap: 0.5 }}>
          {STATUS_TABS.map((t) => (
            <Chip
              key={t.value || 'all'}
              label={t.label}
              onClick={() => changeStatusTab(t.value)}
              sx={{
                fontWeight: 600,
                borderRadius: 2,
                px: 1,
                bgcolor: statusTab === t.value ? APNA_GREEN : '#FFFFFF',
                color: statusTab === t.value ? '#FFFFFF' : APNA_INK,
                border: `1px solid ${statusTab === t.value ? APNA_GREEN : APNA_BORDER}`,
                '&:hover': { bgcolor: statusTab === t.value ? '#1a6b56' : '#F5F5F7' },
              }}
            />
          ))}
        </Stack>
      </Box>

      {/* Filters and Search */}
      <Box sx={{ mb: 3 }}>
        <JobFilters
          filters={{ ...filters, search }}
          onFilterChange={handleFilterChange}
          onSearch={handleSearch}
        />
      </Box>

      {/* Jobs Grid */}
      <Box>
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <LoadingSpinner message="Loading jobs..." fullPage={false} />
          </Box>
        ) : error && !jobs.length ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : jobs.length === 0 ? (
          <EmptyState
            title={search || Object.keys(filters).length > 0 ? 'No jobs match these filters' : 'No job yet'}
            description={search || Object.keys(filters).length > 0 ? 'Try adjusting your filters.' : 'Post your first job — it takes about 2 minutes.'}
            action
            actionLabel="Post a Job"
            onAction={() => router.push('/employer/post-job')}
            sx={{ py: 4 }}
          />
        ) : (
          <Grid container spacing={2}>
            {jobs.map((job) => (
              <Grid item xs={12} md={6} lg={4} key={job.id}>
                <JobCard
                  job={job}
                  onEdit={(id) => router.push(`/employer/jobs/${id}`)}
                  onDelete={(id) => setConfirmDelete({ id, title: job.title })}
                  onPublish={(id) => handleStatusAction(publishJob, id, 'Publish')}
                  onPause={(id) => handleStatusAction(pauseJob, id, 'Pause')}
                  onClose={(id) => handleStatusAction(closeJob, id, 'Close')}
                  onDuplicate={async (id) => {
                    try {
                      const res = await duplicateJob(id);
                      router.push(`/employer/jobs/${res.id}`);
                    } catch { /* toast shown by hook */ }
                  }}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Chip
            size="small"
            label={pagination.page}
            sx={{ py: 2, px: 2, borderRadius: 10, bgcolor: APNA_GREEN, color: '#FFFFFF' }}
          />
        </Box>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={confirmDeleteJob}
        title="Delete Job"
        message={confirmDelete ? `Delete "${confirmDelete.title}"? This action cannot be undone.` : ''}
        severity="error"
        confirmText="Delete"
      />
    </DashboardLayout>
  );
}
