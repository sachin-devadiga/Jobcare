import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Grid, TextField, MenuItem, Chip, Avatar, Card, CardContent,
  Button, InputAdornment, LinearProgress, Stack, Pagination, Alert, Tooltip, IconButton,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import PaidIcon from '@mui/icons-material/Paid';
import ShieldIcon from '@mui/icons-material/Shield';
import BookmarkAddIcon from '@mui/icons-material/BookmarkAdd';
import { searchCandidates } from '@/services/candidateService';
import { getInitials, getAvatarColor } from '@/utils/helpers';
import { formatSalaryRange } from '@/utils/formatters';
import { DISCOVERY_AVAILABILITY_LABELS } from '@/utils/constants';
import { toast } from 'react-toastify';
import { useRouter } from 'next/router';

/**
 * Candidate discovery (Stage 04) — consent-gated search via
 * GET /users/candidates/search/.
 *
 * PRIVACY CONTRACT (enforced in the backend serializer):
 *   • Only candidates with discovery_consent = true appear here.
 *   • Phone / email / address / resume files are NEVER returned.
 *   • Employers connect via jobs and in-app chat only — there is no UI
 *     affordance to contact outside JobCare.
 */
export default function DiscoverPage() {
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [skills, setSkills] = useState('');
  const [experienceMin, setExperienceMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [availability, setAvailability] = useState('');

  const fetchRows = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        q: q || undefined,
        city: city || undefined,
        skills: skills || undefined,
        experience_min: experienceMin || undefined,
        salary_max: salaryMax || undefined,
        availability: availability || undefined,
        page: targetPage,
        per_page: 12,
      };
      Object.keys(params).forEach((k) => { if (params[k] === undefined) delete params[k]; });
      const res = await searchCandidates(params);
      setRows(res?.data?.results || []);
      setCount(res?.data?.count || 0);
    } catch (err) {
      setError(err.message || 'Failed to search candidates');
    } finally {
      setLoading(false);
    }
  }, [q, city, skills, experienceMin, salaryMax, availability, page]);

  useEffect(() => {
    const t = setTimeout(() => fetchRows(1), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, city, skills, experienceMin, salaryMax, availability]);

  return (
    <DashboardLayout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Discover Candidates</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Search candidates who opted in to be discovered by employers.
        </Typography>
        <Alert icon={<ShieldIcon fontSize="small" />} severity="info" sx={{ borderRadius: 2 }}>
          Privacy by design: you see skills and experience — <strong>not phone numbers or emails</strong>.
          Candidates reach you by applying to your jobs or chatting in the app.
        </Alert>
      </Box>

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField
          size="small" placeholder="Search name or skill…" value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ minWidth: 260, bgcolor: 'background.paper' }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
        />
        <TextField size="small" label="City" value={city} onChange={(e) => setCity(e.target.value)} sx={{ minWidth: 150, bgcolor: 'background.paper' }} />
        <TextField size="small" label="Skills (comma separated)" value={skills} onChange={(e) => setSkills(e.target.value)} sx={{ minWidth: 220, bgcolor: 'background.paper' }} />
        <TextField
          size="small" label="Min experience" type="number" value={experienceMin}
          onChange={(e) => setExperienceMin(e.target.value)}
          InputProps={{ inputProps: { min: 0 } }}
          sx={{ width: 150, bgcolor: 'background.paper' }}
        />
        <TextField
          size="small" label="Max expected ₹" type="number" value={salaryMax}
          onChange={(e) => setSalaryMax(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment>, inputProps: { min: 0 } }}
          sx={{ width: 170, bgcolor: 'background.paper' }}
        />
        <TextField
          size="small" select label="Availability" value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          sx={{ minWidth: 190, bgcolor: 'background.paper' }}
        >
          <MenuItem value="">Any</MenuItem>
          <MenuItem value="immediate">Available immediately</MenuItem>
          <MenuItem value="notice_period">On notice period</MenuItem>
          <MenuItem value="not_available">Not available</MenuItem>
        </TextField>
      </Box>

      {loading ? (
        <LoadingSpinner message="Searching candidates…" fullPage={false} />
      ) : error && !rows.length ? (
        <ErrorState message={error} onRetry={() => fetchRows()} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No candidates found"
          description="Try widening the filters — or post a job so candidates can find you."
          action
          actionLabel="Post a Job"
          onAction={() => router.push('/employer/post-job')}
        />
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            {count} candidate{count === 1 ? '' : 's'} opted in and matching
          </Typography>
          <Grid container spacing={2.5}>
            {rows.map((c) => (
              <Grid item xs={12} sm={6} lg={4} key={c.id}>
                <Card sx={{ borderRadius: 3, height: '100%', transition: 'all 0.2s ease', '&:hover': { boxShadow: 6, transform: 'translateY(-2px)' } }}>
                  <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 1.5 }}>
                      <Avatar sx={{ width: 48, height: 48, bgcolor: getAvatarColor(c.full_name || ''), fontWeight: 700 }}>
                        {getInitials(c.full_name || '')}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>{c.full_name}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <LocationOnIcon sx={{ fontSize: 14 }} />{[c.city, c.state].filter(Boolean).join(', ') || 'Location not set'}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 2, mb: 1.5, flexWrap: 'wrap' }}>
                      <Typography variant="caption" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                        <WorkOutlineIcon sx={{ fontSize: 15 }} /> {Number(c.experience_years || 0)} yr experience
                      </Typography>
                      {c.expected_salary && (
                        <Typography variant="caption" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                          <PaidIcon sx={{ fontSize: 15 }} /> {formatSalaryRange(c.expected_salary, null, 'INR', 'monthly')}
                        </Typography>
                      )}
                    </Box>

                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: c.availability ? 1 : 2 }}>
                      {(c.skills || []).slice(0, 4).map((skill) => (
                        <Chip key={skill} label={skill} size="small" variant="outlined" sx={{ borderRadius: 1.5, fontSize: '0.72rem' }} />
                      ))}
                      {(c.skills || []).length > 4 && (
                        <Chip label={`+${c.skills.length - 4}`} size="small" sx={{ borderRadius: 1.5, fontSize: '0.72rem' }} />
                      )}
                    </Box>

                    {c.availability && (
                      <Chip
                        size="small"
                        label={DISCOVERY_AVAILABILITY_LABELS[c.availability] || c.availability}
                        sx={{ borderRadius: 2, bgcolor: '#ECFDF5', color: '#059669', fontWeight: 600, mb: 2 }}
                      />
                    )}

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 'auto' }}>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25 }}>
                          <Typography variant="caption" color="text.secondary">Profile completeness</Typography>
                          <Typography variant="caption" sx={{ fontWeight: 700 }}>{Math.round(Number(c.profile_completion_score || 0))}%</Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate" value={Math.min(Number(c.profile_completion_score || 0), 100)}
                          sx={{ height: 5, borderRadius: 3, bgcolor: 'grey.200' }}
                        />
                      </Box>
                      <Tooltip title="Candidates must apply to your jobs — direct contact data is not shared.">
                        <IconButton size="small" onClick={() => toast.info('Post a job — interested candidates apply directly from it.')}>
                          <BookmarkAddIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
          {count > 12 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination
                count={Math.ceil(count / 12)} page={page}
                onChange={(_, p) => { setPage(p); fetchRows(p); }}
                color="primary" shape="rounded"
              />
            </Box>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
