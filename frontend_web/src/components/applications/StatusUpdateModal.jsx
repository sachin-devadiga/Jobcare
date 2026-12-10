'use client';
import { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, MenuItem, Typography, Box, CircularProgress, Alert,
} from '@mui/material';
import { APPLICATION_STATUS, TERMINAL_STATUSES } from '@/utils/constants';

const statusOptions = Object.entries(APPLICATION_STATUS).map(([key, val]) => ({
  value: val,
  label: val.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
}));

/**
 * Status update modal → PATCH /applications/{id}/status/ with
 * {status, employer_notes, rejection_reason?}. Terminal states cannot move
 * (backend enforces the same rule).
 */
export default function StatusUpdateModal({
  open, onClose, currentStatus, onSubmit, loading = false, requiresReason = true,
}) {
  const [status, setStatus] = useState(currentStatus || 'applied');
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (open) {
      setStatus(currentStatus || 'applied');
      setNotes('');
      setRejectionReason('');
    }
  }, [open, currentStatus]);

  const isTerminal = TERMINAL_STATUSES.includes(currentStatus);
  const isRejection = status === 'rejected';

  const handleSubmit = () => {
    onSubmit(status, notes, isRejection && requiresReason ? rejectionReason : undefined);
    onClose();
  };

  return (
    <Dialog open={open} onClose={() => !loading && onClose()} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>Update Application Status</Typography>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          {isTerminal && (
            <Alert severity="info" sx={{ mb: 2 }}>
              This application is <strong>{(currentStatus || '').replace(/_/g, ' ')}</strong> — a final
              state. The pipeline cannot be reopened.
            </Alert>
          )}
          <TextField
            fullWidth select disabled={isTerminal}
            label="New status" value={status}
            onChange={(e) => setStatus(e.target.value)}
            sx={{ mb: 2.5 }}
          >
            {statusOptions.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </TextField>
          {isRejection && (
            <TextField
              fullWidth multiline rows={2}
              label="Rejection reason (shared with the candidate)"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              sx={{ mb: 2.5 }}
              placeholder="e.g. Role requires a valid HMV licence"
            />
          )}
          <TextField
            fullWidth multiline rows={3}
            label="Employer notes (private, saved with the status)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Internal notes about this candidate…"
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={() => onClose()} disabled={loading}>Cancel</Button>
        <Button
          variant="contained" onClick={handleSubmit} disabled={loading || isTerminal}
          startIcon={loading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : null}
        >
          Save Status
        </Button>
      </DialogActions>
    </Dialog>
  );
}
