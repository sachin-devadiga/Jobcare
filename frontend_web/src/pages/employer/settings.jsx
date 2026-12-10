import { useState } from 'react';
import {
  Box, Typography, Paper, Grid, TextField, Button, Divider, Switch,
  FormControlLabel, Stack, Chip,
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { useForm } from 'react-hook-form';
import { updateProfile, forgotPassword } from '@/services/authService';
import { toast } from 'react-toastify';
import BadgeIcon from '@mui/icons-material/Badge';
import KeyIcon from '@mui/icons-material/Key';

/**
 * Employer settings (Stage 04) — every control maps to a real behaviour:
 *   • Profile (name/phone) → PATCH /auth/profile/
 *   • Password → real /auth/forgot-password/ reset link (no fake change form)
 *   • Display preferences → stored on this device only (localStorage), clearly
 *     labelled — the backend has no user-preferences table yet.
 *   • Role badge → server-provided role (employer); admin-only links stay
 *     behind the admin area and are never rendered here.
 */
export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    },
  });

  const loadPrefs = () => {
    try {
      return JSON.parse(localStorage.getItem('employer_display_prefs') || '{}');
    } catch {
      return {};
    }
  };

  const [prefs, setPrefs] = useState({
    emailNotifications: loadPrefs().emailNotifications ?? true,
    weeklyDigest: loadPrefs().weeklyDigest ?? true,
    candidateUpdates: loadPrefs().candidateUpdates ?? true,
  });

  const handleSaveProfile = async (data) => {
    setSaving(true);
    try {
      const res = await updateProfile({ name: data.name, phone: data.phone || '' });
      const updated = res.data || {};
      updateUser({ ...user, ...updated });
      toast.success('Settings saved successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    setSendingReset(true);
    try {
      await forgotPassword(user?.email);
      toast.success(`Password reset link sent to ${user?.email}`);
    } catch (err) {
      toast.error(err.message || 'Could not send reset link');
    } finally {
      setSendingReset(false);
    }
  };

  const togglePref = (key) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem('employer_display_prefs', JSON.stringify(next));
      return next;
    });
    toast.info('Saved on this device');
  };

  return (
    <DashboardLayout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Settings</Typography>
        <Typography variant="body2" color="text.secondary">Manage your account and preferences</Typography>
      </Box>

      <Box component="form" onSubmit={handleSubmit(handleSaveProfile)}>
        <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Profile</Typography>
            <Chip
              icon={<BadgeIcon sx={{ fontSize: 16 }} />}
              label={`Signed in as ${user?.role || 'employer'}`}
              sx={{ bgcolor: 'rgba(19,41,75,0.08)', fontWeight: 700 }}
            />
          </Box>
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Name" {...register('name')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Email" {...register('email')} disabled helperText="Contact support to change your login email" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Phone" {...register('phone')} error={!!errors.phone} helperText={errors.phone?.message} />
            </Grid>
          </Grid>
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button variant="contained" type="submit" disabled={saving} sx={{ borderRadius: 3, minWidth: 160 }}>
              {saving ? 'Saving…' : 'Save Changes'}
            </Button>
          </Box>
        </Paper>
      </Box>

      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Password & security</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          We email you a secure link to set a new password — no password fields required here.
        </Typography>
        <Button
          variant="outlined" startIcon={<KeyIcon />} onClick={handleResetPassword}
          disabled={sendingReset} sx={{ borderRadius: 2 }}
        >
          {sendingReset ? 'Sending…' : 'Send password reset link'}
        </Button>
      </Paper>

      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Notifications</Typography>
          <Chip size="small" label="stored on this device" sx={{ height: 22, fontSize: '0.7rem' }} />
        </Box>
        <Divider sx={{ mb: 1 }} />
        <Stack>
          <FormControlLabel
            control={<Switch checked={prefs.emailNotifications} onChange={() => togglePref('emailNotifications')} />}
            label="Application alerts (candidates applying to your jobs)"
          />
          <FormControlLabel
            control={<Switch checked={prefs.candidateUpdates} onChange={() => togglePref('candidateUpdates')} />}
            label="Candidate status updates"
          />
          <FormControlLabel
            control={<Switch checked={prefs.weeklyDigest} onChange={() => togglePref('weeklyDigest')} />}
            label="Weekly hiring summary"
          />
        </Stack>
      </Paper>
    </DashboardLayout>
  );
}
