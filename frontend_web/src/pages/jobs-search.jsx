'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Box, Container, Typography, TextField, Button, Chip, Card, CardContent,
  Grid, Avatar, CircularProgress, InputAdornment, Stack, Divider, IconButton,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FilterListIcon from '@mui/icons-material/FilterList';
import MicIcon from '@mui/icons-material/Mic';
import LandingHeader from '@/components/landing/LandingHeader';
import { LandingFooter } from '@/components/landing/LandingSections';
import api from '@/services/api';

const GREEN = '#1F8268';
const INK = '#190A28';
const MUTED = '#8C8594';

const salaryText = (job) => {
  const min = job.salary_min;
  const max = job.salary_max;
  if (!min && !max) return 'Salary not disclosed';
  const fmt = (v) => v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`;
  return min && max ? `${fmt(min)} – ${fmt(max)}/mo` : fmt(min || max);
};

const timeAgo = (date) => {
  if (!date) return '';
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d}d ago`;
};

export default function JobsSearchPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [searched, setSearched] = useState('');

  useEffect(() => {
    if (!router.isReady) return;
    const query = router.query.q || '';
    const c = router.query.city || '';
    setQ(query);
    setCity(c);
    setSearched(query);
    fetchJobs(query, c);
  }, [router.isReady, router.query.q, router.query.city]);

  const fetchJobs = async (query = '', c = '') => {
    setLoading(true);
    try {
      const params = {};
      if (query.trim()) params.search = query.trim();
      if (c.trim()) params.city = c.trim();
      const { data } = await api.get('/jobs', { params });
      const results = data?.data?.results || (Array.isArray(data?.data) ? data.data : []);
      setJobs(results.filter((j) => j.status === 'active' || !j.status));
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const doSearch = (e) => {
    e?.preventDefault();
    setSearched(q);
    router.push(`/jobs-search?q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`);
    fetchJobs(q, city);
  };

  const initial = (name) => (name || 'J').trim()[0].toUpperCase();

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#FAFCFB' }}>
      <LandingHeader />

      {/* Search bar */}
      <Box sx={{ bgcolor: '#fff', borderBottom: '1px solid #E8E7EA', py: 3 }}>
        <Container maxWidth="lg">
          <Box component="form" onSubmit={doSearch} sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <TextField
              size="small" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Job title, skill or company"
              InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: MUTED }} /></InputAdornment> }}
              sx={{ flex: 1, minWidth: 200, bgcolor: '#FAFCFB', '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
            <TextField
              size="small" value={city} onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              InputProps={{ startAdornment: <InputAdornment position="start"><LocationOnIcon sx={{ color: MUTED }} /></InputAdornment> }}
              sx={{ flex: 1, minWidth: 160, maxWidth: 260, bgcolor: '#FAFCFB', '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
            <Button type="submit" variant="contained" sx={{ bgcolor: GREEN, color: '#fff', fontWeight: 800, textTransform: 'none', borderRadius: 2, px: 3, '&:hover': { bgcolor: '#1a6b56' } }}>
              Search jobs
            </Button>
            <IconButton onClick={() => router.push('/#voice')} sx={{ bgcolor: '#E8F5F1', color: GREEN }} aria-label="Voice search">
              <MicIcon />
            </IconButton>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/')} sx={{ color: MUTED, textTransform: 'none' }}>
            Home
          </Button>
          <Typography variant="h5" sx={{ fontWeight: 800, color: INK }}>
            {searched ? `Jobs for “${searched}”` : 'Latest jobs near you'}
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          <Chip icon={<FilterListIcon />} label={`${jobs.length} jobs found`} sx={{ bgcolor: '#E8F5F1', color: GREEN, fontWeight: 700 }} />
        </Box>

        {loading ? (
          <Box sx={{ textAlign: 'center', py: 8 }}><CircularProgress sx={{ color: GREEN }} /></Box>
        ) : jobs.length === 0 ? (
          <Card sx={{ borderRadius: 4, p: 6, textAlign: 'center', border: '1px solid #E8E7EA' }}>
            <Box sx={{ fontSize: 60, mb: 2 }}>🔍</Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: INK, mb: 1 }}>No jobs found</Typography>
            <Typography sx={{ color: MUTED, mb: 3 }}>Try a different search term or check back later — new jobs are added every day.</Typography>
            <Button variant="contained" onClick={() => router.push('/')} sx={{ bgcolor: GREEN, textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
              Back to home
            </Button>
          </Card>
        ) : (
          <Grid container spacing={2.5}>
            {jobs.map((job) => (
              <Grid item xs={12} md={6} key={job.id}>
                <Card className="apna-card-hover" sx={{ borderRadius: 3, border: '1px solid #E8E7EA', height: '100%', boxShadow: '0 2px 8px rgba(25,10,40,0.04)' }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                      <Avatar sx={{ bgcolor: '#E8F5F1', color: GREEN, width: 48, height: 48 }}>
                        {initial(job.company?.name || job.title)}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 800, fontSize: 17, color: INK }}>{job.title}</Typography>
                        <Typography sx={{ fontSize: 13, color: MUTED }}>{job.company?.name || 'Verified Employer'}</Typography>
                      </Box>
                      {(job.is_urgent || job.urgency === 'high') && (
                        <Chip size="small" label="Urgent" sx={{ bgcolor: '#FDECEA', color: '#C93A3F', fontWeight: 800, fontSize: 11 }} />
                      )}
                    </Box>

                    <Stack direction="row" spacing={2} sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
                      <Typography sx={{ fontSize: 13, color: MUTED, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CurrencyRupeeIcon sx={{ fontSize: 16, color: GREEN }} />{salaryText(job)}
                      </Typography>
                      <Typography sx={{ fontSize: 13, color: MUTED, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <LocationOnIcon sx={{ fontSize: 16, color: GREEN }} />{[job.city, job.location].filter(Boolean).join(', ') || 'India'}
                      </Typography>
                      <Typography sx={{ fontSize: 13, color: MUTED, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <WorkOutlineIcon sx={{ fontSize: 16, color: GREEN }} />{job.job_type?.replace(/_/g, ' ') || 'Full time'}
                      </Typography>
                      <Typography sx={{ fontSize: 13, color: MUTED, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <AccessTimeIcon sx={{ fontSize: 16, color: GREEN }} />{timeAgo(job.created_at)}
                      </Typography>
                    </Stack>

                    {job.skills_required?.length > 0 && (
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 2 }}>
                        {job.skills_required.slice(0, 4).map((s) => (
                          <Chip key={s} label={s} size="small" sx={{ bgcolor: '#F1F5F9', color: '#4A5568', fontSize: 11, fontWeight: 600 }} />
                        ))}
                      </Box>
                    )}

                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontSize: 12, color: MUTED }}>
                        {job.applicants_count || job.application_count || 0} applicants · {job.openings || 1} openings
                      </Typography>
                      <Button variant="outlined" onClick={() => router.push('/auth/login')} sx={{
                        borderColor: GREEN, color: GREEN, fontWeight: 800, textTransform: 'none',
                        borderRadius: 2, '&:hover': { bgcolor: '#E8F5F1', borderColor: GREEN },
                      }}>
                        View & Apply →
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
      <LandingFooter />
    </Box>
  );
}
