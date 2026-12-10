import { useEffect, useState } from 'react';
import { Box, Typography, Alert, Button, CircularProgress } from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import JobForm from '@/components/jobs/JobForm';
import { useJobs } from '@/hooks/useJobs';
import { getMyCompany } from '@/services/companyService';
import { useRouter } from 'next/router';
import BusinessIcon from '@mui/icons-material/Business';

export default function PostJobPage() {
  const router = useRouter();
  const { createJob, loading } = useJobs();
  const [company, setCompany] = useState(null);
  const [companyState, setCompanyState] = useState('loading'); // loading|ready|missing

  useEffect(() => {
    let mounted = true;
    getMyCompany()
      .then((res) => {
        if (!mounted) return;
        const c = res?.data || null;
        if (c && c.id) { setCompany(c); setCompanyState('ready'); }
        else setCompanyState('missing');
      })
      .catch(() => mounted && setCompanyState('missing'));
    return () => { mounted = false; };
  }, []);

  const handleSubmit = async (data) => {
    await createJob(data);
    router.push('/employer/jobs');
  };

  const handleSaveDraft = async (data) => {
    await createJob(data);
    router.push('/employer/jobs');
  };

  return (
    <DashboardLayout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Post a New Job</Typography>
        <Typography variant="body2" color="text.secondary">
          Reach lakhs of blue &amp; grey-collar candidates — save it as a draft first if you are not ready.
        </Typography>
      </Box>

      {companyState === 'loading' && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
      )}

      {companyState === 'missing' && (
        <Alert
          icon={<BusinessIcon />}
          severity="warning" sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => router.push('/employer/company-profile')}>
              Set up company
            </Button>
          }
        >
          Every job is posted under a verified company. Create your company profile first — it takes a minute.
        </Alert>
      )}

      {companyState === 'ready' && (
        <>
          <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
            Posting as <strong>{company.name}</strong>
            {company.verification_status === 'verified'
              ? ' · verified company badge will be shown to candidates'
              : ' · company verification is pending (admins review documents)'}
          </Alert>
          <JobForm
            companyId={company.id}
            onSubmit={handleSubmit}
            onSaveDraft={handleSaveDraft}
            loading={loading}
          />
        </>
      )}
    </DashboardLayout>
  );
}
