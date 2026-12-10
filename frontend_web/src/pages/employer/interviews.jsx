import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Grid, Chip, Stack, TextField, Card, CardContent,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import AddIcon from '@mui/icons-material/Add';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import * as applicationService from '@/services/applicationService';

const APNA_INK = '#190A28';
const APNA_MUTED = '#8C8594';
const APNA_BORDER = '#E8E7EA';
const APNA_GREEN = '#1F8268';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function InterviewsPage() {
  const router = useRouter();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('');

  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await applicationService.getInterviews();
      const payload = response?.data?.results || response?.data || response || [];
      setInterviews(Array.isArray(payload) ? payload : []);
    } catch (err) {
      setError(err.message || 'Failed to load interviews');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  const filtered = interviews.filter((item) => {
    const matchesStatus = !statusTab || (item.status || '').toLowerCase() === statusTab;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term
      || (item.candidate_name || item.candidateName || '').toLowerCase().includes(term)
      || (item.job_title || item.jobTitle || '').toLowerCase().includes(term);
    return matchesStatus && matchesSearch;
  });

  return (
    <DashboardLayout>
      {/* Header Section */}
      <Box sx={{ px: 2, pb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, color: APNA_INK }}>Interviews</Typography>
            <Typography variant="body2" sx={{ color: APNA_MUTED }}>
              {filtered.length} interview{filtered.length === 1 ? '' : 's'}
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => router.push('/employer/applicants')}
            sx={{ borderRadius: 2, bgcolor: APNA_INK, '&:hover': { bgcolor: APNA_INK } }}
          >
            Schedule Interview
          </Button>
        </Box>

        <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', gap: 0.5 }}>
          {STATUS_TABS.map((t) => (
            <Chip
              key={t.value || 'all'}
              label={t.label}
              onClick={() => setStatusTab(t.value)}
              color={statusTab === t.value ? 'primary' : 'default'}
              variant={statusTab === t.value ? 'filled' : 'outlined'}
              sx={{ fontWeight: 600, borderRadius: 2 }}
            />
          ))}
        </Stack>
      </Box>

      {/* Search */}
      <Box sx={{ px: 2, mb: 3 }}>
        <TextField
          fullWidth
          size="small"
          label="Search interviews..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Candidate name or job title"
          sx={{ maxWidth: 480 }}
        />
      </Box>

      {/* Interviews */}
      <Box sx={{ px: 2 }}>
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <LoadingSpinner message="Loading interviews..." fullPage={false} />
          </Box>
        ) : error ? (
          <ErrorState message={error} onRetry={fetchInterviews} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={search || statusTab ? 'No interviews match these filters' : 'No interviews scheduled'}
            description={search || statusTab
              ? 'Try adjusting your search or status filter.'
              : 'Interviews you schedule with candidates will appear here.'}
          />
        ) : (
          <Grid container spacing={2}>
            {filtered.map((item) => (
              <Grid item xs={12} md={6} lg={4} key={item.id || item.application_id}>
                <Card sx={{
                  border: '1px solid rgba(19,41,75,0.08)',
                  borderRadius: 3,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="h6" sx={{ color: APNA_INK, fontWeight: 700 }}>
                        {item.candidate_name || item.candidateName || 'Candidate'}
                      </Typography>
                      <Chip
                        size="small"
                        label={item.status || 'scheduled'}
                        color={item.status === 'cancelled' ? 'error' : item.status === 'completed' ? 'success' : 'primary'}
                        sx={{ fontWeight: 600 }}
                      />
                    </Box>
                    <Typography variant="body2" sx={{ color: APNA_MUTED, mb: 1 }}>
                      {item.job_title || item.jobTitle || 'Job Position'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#8A97A8', display: 'block' }}>
                      {item.scheduled_at || item.scheduledAt
                        ? new Date(item.scheduled_at || item.scheduledAt).toLocaleString()
                        : 'Date to be confirmed'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </DashboardLayout>
  );
}
