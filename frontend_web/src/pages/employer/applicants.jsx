import { useState } from 'react';
import {
  Box, Typography, Button, Grid, Chip, Stack, TextField,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ApplicantCard from '@/components/applications/ApplicantCard';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { useApplications } from '@/hooks/useApplications';
import { APPLICATION_STATUS } from '@/utils/constants';
import { useRouter } from 'next/router';

const APNA_INK = '#190A28';
const APNA_MUTED = '#8C8594';
const APNA_BORDER = '#E8E7EA';
const APNA_GREEN = '#1F8268';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  ...Object.values(APPLICATION_STATUS).map((val) => ({
    value: val,
    label: val.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
  })),
];

export default function ApplicantsPage() {
  const router = useRouter();
  const {
    applications, loading, error, pagination,
    bulkUpdateStatus, setPage, setFilters, refresh,
  } = useApplications();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const changeStatusTab = (tab) => {
    setStatusFilter(tab);
    setFilters({ status: tab });
  };

  return (
    <DashboardLayout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5, color: APNA_INK }}>Applicants</Typography>
        <Typography variant="body2" sx={{ color: APNA_MUTED }}>
          {pagination.total} applicant{pagination.total === 1 ? '' : 's'}
        </Typography>

        <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', gap: 0.5 }}>
          {STATUS_OPTIONS.map((t) => (
            <Chip
              key={t.value || 'all'}
              label={t.label}
              onClick={() => changeStatusTab(t.value)}
              sx={{
                fontWeight: 600,
                borderRadius: 2,
                bgcolor: statusFilter === t.value ? APNA_GREEN : '#FFFFFF',
                color: statusFilter === t.value ? '#FFFFFF' : APNA_INK,
                border: `1px solid ${statusFilter === t.value ? APNA_GREEN : APNA_BORDER}`,
                '&:hover': { bgcolor: statusFilter === t.value ? '#1a6b56' : '#F5F5F7' },
              }}
            />
          ))}
        </Stack>
      </Box>

      {/* Search */}
      <Box sx={{ mb: 3 }}>
        <TextField
          fullWidth
          size="small"
          label="Search applicants..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name, email, or company"
          sx={{ maxWidth: 520 }}
        />
      </Box>

      {/* Applicants Grid */}
      <Box>
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <LoadingSpinner message="Loading applicants..." fullPage={false} />
          </Box>
        ) : error && !applications.length ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : applications.length === 0 ? (
          <EmptyState
            title={search ? 'No applicants match these filters' : 'No applications yet'}
            description={search ? 'Try adjusting your filters.' : 'Applications will appear here'}
            action
            actionLabel="Post a Job"
            onAction={() => router.push('/employer/post-job')}
            sx={{ py: 4 }}
          />
        ) : (
          <Grid container spacing={2}>
            {applications.map((app) => (
              <Grid item xs={12} md={6} lg={4} key={app.id}>
                <ApplicantCard
                  application={app}
                  onStatusChange={(status) => {
                    // Status updates handled by ApplicantCard internals
                  }}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </DashboardLayout>
  );
}
