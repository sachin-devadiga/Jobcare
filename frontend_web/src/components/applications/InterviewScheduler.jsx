'use client';
import { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, MenuItem, Typography, Box, CircularProgress, Alert,
} from '@mui/material';
import { INTERVIEW_TYPES } from '@/utils/constants';

/**
 * Schedule / reschedule an interview → POST /applications/{id}/interview/ or
 * PATCH /applications/{id}/interview/reschedule/. Field names match the real
 * model: interview_date, interview_time, interview_location, interview_type.
 */
export default function InterviewScheduler({
  open, onClose, onSubmit, loading = false, initial = null, mode = 'schedule',
}) {
  const [formData, setFormData] = useState({
    interview_date: '',
    interview_time: '',
    interview_type: 'call',
    interview_location: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setFormData({
        interview_date: initial?.interview_date?.slice(0, 10) || '',
        interview_time: initial?.interview_time || '',
        interview_type: initial?.interview_type || 'call',
        interview_location: initial?.interview_location || '',
      });
      setErrors({});
    }
  }, [open, initial]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.interview_date) newErrors.interview_date = 'Date is required';
    if (!formData.interview_time) newErrors.interview_time = 'Time is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit(formData);
    onClose();
  };

  const isReschedule = mode === 'reschedule';

  return (
    <Dialog open={open} onClose={() => !loading && onClose()} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {isReschedule ? 'Reschedule Interview' : 'Schedule Interview'}
        </Typography>
      </DialogTitle>
      <DialogContent>
        {isReschedule && (
          <Alert severity="info" sx={{ mt: 1, mb: 1 }}>
            The candidate is notified automatically when the interview changes.
          </Alert>
        )}
        <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Date" type="date"
              value={formData.interview_date}
              onChange={(e) => handleChange('interview_date', e.target.value)}
              InputLabelProps={{ shrink: true }}
              error={!!errors.interview_date} helperText={errors.interview_date}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Time" type="time"
              value={formData.interview_time}
              onChange={(e) => handleChange('interview_time', e.target.value)}
              InputLabelProps={{ shrink: true }}
              error={!!errors.interview_time} helperText={errors.interview_time}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth select label="Interview type"
              value={formData.interview_type}
              onChange={(e) => handleChange('interview_type', e.target.value)}
            >
              {Object.entries(INTERVIEW_TYPES).map(([key, val]) => (
                <MenuItem key={key} value={val}>
                  {val.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          {formData.interview_type === 'in_person' && (
            <Grid item xs={12}>
              <TextField
                fullWidth label="Location"
                value={formData.interview_location}
                onChange={(e) => handleChange('interview_location', e.target.value)}
                placeholder="Office address or meeting point"
              />
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={() => onClose()} disabled={loading}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={loading}>
          {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : isReschedule ? 'Confirm New Time' : 'Schedule Interview'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
