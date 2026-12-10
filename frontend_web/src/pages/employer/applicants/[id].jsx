import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { Box, Button } from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ApplicantDetail from '@/components/applications/ApplicantDetail';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import * as applicationService from '@/services/applicationService';
import { toast } from 'react-toastify';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

/**
 * Applicant detail (Stage 04). All actions hit real endpoints:
 *   PATCH /applications/{id}/status/            (status + notes + rejection_reason)
 *   POST  /applications/{id}/interview/         (schedule)
 *   PATCH /applications/{id}/interview/reschedule/
 *   POST  /applications/{id}/interview/cancel/
 */
export default function ApplicantDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const [applicant, setApplicant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchApplicant = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const response = await applicationService.getApplicationById(id);
      setApplicant(response.data || response);
    } catch (err) {
      setError(err.message || 'Failed to load applicant');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchApplicant();
  }, [fetchApplicant]);

  const handleStatusUpdate = async (applicantId, status, notes, extra = {}) => {
    try {
      const response = await applicationService.updateApplicationStatus(applicantId, status, notes, extra);
      setApplicant(response.data || response);
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleScheduleInterview = async (applicantId, data) => {
    try {
      const response = await applicationService.scheduleInterview(applicantId, data);
      setApplicant(response.data || response);
      toast.success('Interview scheduled — the candidate has been notified');
    } catch (err) {
      toast.error(err.message || 'Failed to schedule interview');
    }
  };

  const handleRescheduleInterview = async (applicantId, data) => {
    try {
      const response = await applicationService.rescheduleInterview(applicantId, data);
      setApplicant(response.data || response);
      toast.success('Interview rescheduled — the candidate has been notified');
    } catch (err) {
      toast.error(err.message || 'Failed to reschedule interview');
    }
  };

  const handleCancelInterview = async (applicantId) => {
    try {
      const response = await applicationService.cancelInterview(applicantId);
      setApplicant(response.data || response);
      toast.success('Interview cancelled — candidate remains shortlisted');
    } catch (err) {
      toast.error(err.message || 'Failed to cancel interview');
    }
  };

  if (loading) return <DashboardLayout><LoadingSpinner message="Loading applicant details..." /></DashboardLayout>;
  if (error) return <DashboardLayout><ErrorState message={error} onRetry={fetchApplicant} /></DashboardLayout>;
  if (!applicant) return null;

  return (
    <DashboardLayout>
      <Box sx={{ mb: 2 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/employer/applicants')} variant="text">
          Back to Applicants
        </Button>
      </Box>
      <ApplicantDetail
        applicant={applicant}
        onStatusUpdate={handleStatusUpdate}
        onScheduleInterview={handleScheduleInterview}
        onRescheduleInterview={handleRescheduleInterview}
        onCancelInterview={handleCancelInterview}
      />
    </DashboardLayout>
  );
}
