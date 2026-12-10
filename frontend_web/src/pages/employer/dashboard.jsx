import { useState, useCallback } from 'react';
import {
  Box, Grid, Typography, Button, Card, CardContent, Chip, Skeleton,
  Stack, Avatar, LinearProgress, Alert,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useAuth } from '@/hooks/useAuth';
import WorkIcon from '@mui/icons-material/Work';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import ChatIcon from '@mui/icons-material/Chat';
import AddIcon from '@mui/icons-material/Add';
import { useRouter } from 'next/router';

const APNA_GREEN = '#1F8268';
const APNA_INK = '#190A28';
const APNA_MUTED = '#8C8594';
const APNA_BORDER = '#E8E7EA';

const STAT_CARDS = [
  { key: 'activeJobs', label: 'Active Jobs', icon: WorkIcon, color: '#1F8268', bg: '#E6F7F4' },
  { key: 'totalApplicants', label: 'Total Applicants', icon: PeopleIcon, color: '#5A82C8', bg: '#EEF3FB' },
  { key: 'interviewsToday', label: 'Interviews', icon: EventIcon, color: '#D9A441', bg: '#FDF6E7' },
  { key: 'newMessages', label: 'Messages', icon: ChatIcon, color: '#8B5CF6', bg: '#F3EFFF' },
];

export default function DashboardPage() {
  const router = useRouter();
  const { dashboardStats, loading, error, refresh } = useAnalytics();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setTimeout(() => setRefreshing(false), 600);
    }
  }, [refresh]);

  const employerName = user?.companyName || user?.name || user?.email || 'Employer';

  if (loading && !dashboardStats) {
    return (
      <DashboardLayout>
        <Box sx={{ mb: 3 }}>
          <Skeleton variant="text" width={200} height={40} />
          <Skeleton variant="text" width={300} height={20} />
        </Box>
        <Grid container spacing={3} sx={{ mb: 3 }}>
          {[1, 2, 3, 4].map((i) => (
            <Grid item xs={12} sm={6} lg={3} key={i}>
              <Card><CardContent><Skeleton variant="text" height={60} /></CardContent></Card>
            </Grid>
          ))}
        </Grid>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5, color: APNA_INK }}>
            Dashboard
          </Typography>
          <Typography variant="body2" sx={{ color: APNA_MUTED }}>
            Welcome back, {employerName}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => router.push('/employer/post-job')}
          sx={{ bgcolor: APNA_GREEN, '&:hover': { bgcolor: '#1a6b56' } }}
        >
          Post a Job
        </Button>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={<Button color="inherit" size="small" onClick={handleRefresh}>Retry</Button>}
        >
          {typeof error === 'string' ? error : 'Failed to load dashboard data'}
        </Alert>
      )}

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {STAT_CARDS.map((stat) => (
          <Grid item xs={12} sm={6} lg={3} key={stat.key}>
            <Card sx={{ border: `1px solid ${APNA_BORDER}`, boxShadow: '0 1px 3px rgba(25,10,40,0.04)' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="caption" sx={{ color: APNA_MUTED, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {stat.label}
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 700, mt: 1, color: APNA_INK }}>
                      {dashboardStats?.[stat.key] ?? 0}
                    </Typography>
                  </Box>
                  <Avatar sx={{ bgcolor: stat.bg, color: stat.color, width: 48, height: 48 }}>
                    <stat.icon />
                  </Avatar>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Content Area */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card sx={{ border: `1px solid ${APNA_BORDER}`, boxShadow: '0 1px 3px rgba(25,10,40,0.04)' }}>
            <CardContent>
              <Typography variant="h6" sx={{ color: APNA_INK, mb: 2, fontWeight: 600 }}>
                Your Jobs
              </Typography>
              <Box sx={{ py: 4, textAlign: 'center' }}>
                <LinearProgress
              variant="determinate"
              value={dashboardStats?.totalApplicants ? 100 : 0}
              sx={{ mb: 2, borderRadius: 1, bgcolor: '#E8E7EA', '& .MuiLinearProgress-bar': { bgcolor: APNA_GREEN } }}
            />
            <Typography variant="body2" sx={{ color: APNA_MUTED, mb: 2 }}>
                  Post a job to start receiving applications
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => router.push('/employer/post-job')}
                  sx={{ borderColor: APNA_GREEN, color: APNA_GREEN, '&:hover': { borderColor: '#1a6b56', bgcolor: 'rgba(31,130,104,0.04)' } }}
                >
                  Post a Job
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ border: `1px solid ${APNA_BORDER}`, boxShadow: '0 1px 3px rgba(25,10,40,0.04)', mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ color: APNA_INK, mb: 2, fontWeight: 600 }}>
                Quick Filters
              </Typography>
              <Typography variant="overline" sx={{ color: APNA_MUTED }}>Job Type</Typography>
              <Box sx={{ mb: 2 }}>
                <Chip label="Full Time" size="small" sx={{ mr: 1, mt: 1 }} />
                <Chip label="Part Time" size="small" sx={{ mt: 1 }} />
              </Box>
              <Typography variant="overline" sx={{ color: APNA_MUTED }}>Urgency</Typography>
              <Box>
                <Chip label="High" size="small" sx={{ mr: 1, mt: 1, bgcolor: '#FDECEA', color: '#C93A3F' }} />
                <Chip label="Medium" size="small" sx={{ mt: 1, bgcolor: '#FDF6E7', color: '#B8892E' }} />
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ border: `1px solid ${APNA_BORDER}`, boxShadow: '0 1px 3px rgba(25,10,40,0.04)' }}>
            <CardContent>
              <Typography variant="h6" sx={{ color: APNA_INK, mb: 2, fontWeight: 600 }}>
                Recent Applications
              </Typography>
              <Stack spacing={1.5}>
                {(dashboardStats?.recentApplications || []).length === 0 ? (
                  <Typography variant="body2" sx={{ color: APNA_MUTED, py: 2 }}>
                    No recent applications yet
                  </Typography>
                ) : (
                  dashboardStats.recentApplications.slice(0, 5).map((app) => (
                    <Box key={app.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Typography variant="body2" sx={{ color: APNA_INK, fontWeight: 600 }}>
                        {app.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: APNA_MUTED }}>
                        {app.jobTitle}
                      </Typography>
                    </Box>
                  ))
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}
