import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Card, CardContent, Grid,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import CompanyProfileForm from '@/components/employer/CompanyProfileForm';
import CreateCompanyForm from '@/components/employer/CreateCompanyForm';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import * as companyService from '@/services/companyService';

const APNA_INK = '#190A28';
const APNA_MUTED = '#8C8594';
const APNA_GREEN = '#1F8268';

export default function CompanyProfilePage() {
  const [profile, setProfile] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const response = await companyService.getCompanyProfile();
      const data = response.data || response;
      if (!data || response.success === false) {
        setNotFound(true);
        return;
      }
      setProfile(data);
    } catch (err) {
      if (err.status === 404) setNotFound(true);
      else setError(err.message || 'Failed to load company profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSubmit = async (data) => {
    setSaving(true);
    try {
      const response = await companyService.updateCompanyProfile(data);
      setProfile(response.data || response);
    } catch {
      /* toast/error handled by service */
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <DashboardLayout><LoadingSpinner message="Loading company profile..." /></DashboardLayout>;
  }
  if (error) {
    return <DashboardLayout><ErrorState message={error} onRetry={fetchProfile} /></DashboardLayout>;
  }

  if (notFound) {
    return (
      <DashboardLayout>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5, color: APNA_INK }}>Company Profile</Typography>
          <Typography variant="body2" sx={{ color: APNA_MUTED }}>
            Create your company to start posting jobs and receiving applicants
          </Typography>
        </Box>
        <CreateCompanyForm onCreated={() => fetchProfile()} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5, color: APNA_INK }}>Company Profile</Typography>
        <Typography variant="body2" sx={{ color: APNA_MUTED }}>
          Keep your company details up to date for candidates
        </Typography>
      </Box>

      {/* Profile Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ border: '1px solid #E8E7EA' }}>
            <CardContent>
              <Typography variant="overline" sx={{ color: APNA_MUTED }}>Company Name</Typography>
              <Typography variant="h6" sx={{ color: APNA_INK, fontWeight: 600 }}>
                {profile?.name || 'Not set'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ border: '1px solid #E8E7EA' }}>
            <CardContent>
              <Typography variant="overline" sx={{ color: APNA_MUTED }}>Industry</Typography>
              <Typography variant="h6" sx={{ color: APNA_INK, fontWeight: 600 }}>
                {profile?.industry || 'Not set'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ border: '1px solid #E8E7EA' }}>
            <CardContent>
              <Typography variant="overline" sx={{ color: APNA_MUTED }}>Verification</Typography>
              <Typography variant="h6" sx={{ color: profile?.verification_status === 'verified' ? APNA_GREEN : APNA_INK, fontWeight: 600 }}>
                {profile?.verification_status || 'pending'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <CompanyProfileForm profile={profile} onSubmit={handleSubmit} loading={saving} />
    </DashboardLayout>
  );
}
