'use client';
import { useState } from 'react';
import {
  Box, TextField, Button, Typography, Paper, InputAdornment,
  CircularProgress, Alert, Link, Divider, IconButton,
} from '@mui/material';
import PhoneIcon from '@mui/icons-material/Phone';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '@/hooks/useAuth';

const APNA_BG = '#FFFFFF';
const APNA_GREEN = '#1F8268';
const APNA_GREEN_DARK = '#1a6b56';
const APNA_INK = '#190A28';
const APNA_MUTED = '#8C8594';
const APNA_BORDER = '#E8E7EA';

/**
 * Employer login — apna.co style.
 * Flow: phone number -> DiOTP SMS OTP -> verify -> dashboard.
 */
export default function LoginPage() {
  const { loginWithPhoneOTP, verifyPhoneOTPCode, loading } = useAuth();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [formError, setFormError] = useState('');

  const normalizePhone = (raw) => {
    let value = (raw || '').replace(/[\s\-()]/g, '');
    if (value.startsWith('+')) return value;
    if (value.startsWith('91') && value.length === 12) return `+${value}`;
    if (value.length === 10) return `+91${value}`;
    return value;
  };

  const handleSendOTP = async () => {
    setFormError('');
    const normalized = normalizePhone(phone);
    if (!/^\+[0-9]{9,15}$/.test(normalized)) {
      setFormError('Enter a valid phone number, e.g. 9019808476');
      return;
    }
    setSending(true);
    try {
      await loginWithPhoneOTP(normalized);
      setOtpSent(true);
    } catch (err) {
      setFormError(err.message || 'Could not send OTP. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleVerifyOTP = async () => {
    setFormError('');
    if (!/^[0-9]{4,6}$/.test(otp.trim())) {
      setFormError('Enter the OTP sent to your phone');
      return;
    }
    setVerifying(true);
    try {
      await verifyPhoneOTPCode(otp.trim(), normalizePhone(phone), 'employer');
    } catch (err) {
      setFormError(err.message || 'Invalid or expired OTP');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: APNA_BG,
        position: 'relative',
        overflow: 'hidden',
        px: 2,
        py: 6,
      }}
    >
      {/* Background decorations - subtle, like apna.co */}
      <Box sx={{
        position: 'absolute', width: 420, height: 420, borderRadius: '50%',
        background: 'rgba(31,130,104,0.05)', top: -140, right: -120,
      }} />
      <Box sx={{
        position: 'absolute', width: 320, height: 320, borderRadius: '50%',
        background: 'rgba(131,189,228,0.08)', bottom: -120, left: -100,
      }} />

      {/* Brand — official JobCare logo */}
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, mb: 4, zIndex: 1 }}>
        <Box component="img" src="/logo-jobcare.jpg" alt="JobCare" sx={{ width: 120, height: 106, objectFit: 'contain' }} />
      </Box>

      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 400,
          p: { xs: 3, sm: 4 },
          borderRadius: 3,
          background: '#FFFFFF',
          border: `1px solid ${APNA_BORDER}`,
          boxShadow: '0 8px 32px rgba(25,10,40,0.08)',
          zIndex: 1,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 700, color: APNA_INK, mb: 0.5 }}>
          {otpSent ? 'Verify your number' : 'Employer Login'}
        </Typography>
        <Typography variant="body2" sx={{ color: APNA_MUTED, mb: 3 }}>
          {otpSent
            ? `Enter the OTP sent to ${normalizePhone(phone)}`
            : 'Sign in with your phone number to manage jobs and applicants'}
        </Typography>

        {formError && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{formError}</Alert>
        )}

        {!otpSent ? (
          <>
            <TextField
              fullWidth
              label="Phone Number"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9019808476"
              autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendOTP(); }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIcon sx={{ color: APNA_GREEN, fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2.5 }}
            />
            <Button
              fullWidth
              variant="contained"
              aria-label="Send OTP"
              disabled={sending || loading}
              onClick={handleSendOTP}
              sx={{
                py: 1.4, borderRadius: 2, fontWeight: 700, fontSize: '0.95rem',
                bgcolor: APNA_GREEN, '&:hover': { bgcolor: APNA_GREEN_DARK },
              }}
            >
              {sending || loading
                ? <CircularProgress size={22} sx={{ color: '#FFFFFF' }} />
                : 'Send OTP'}
            </Button>
          </>
        ) : (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <IconButton
                size="small"
                aria-label="Change number"
                onClick={() => { setOtpSent(false); setOtp(''); setFormError(''); }}
                sx={{ color: APNA_MUTED, mr: 1 }}
              >
                <ArrowBackIcon fontSize="small" />
              </IconButton>
              <Typography variant="caption" sx={{ color: APNA_MUTED }}>
                Change number
              </Typography>
            </Box>
            <TextField
              fullWidth
              label="Enter OTP"
              type="tel"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="6-digit code"
              autoFocus
              inputProps={{ maxLength: 6, inputMode: 'numeric' }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleVerifyOTP(); }}
              sx={{ mb: 2.5 }}
            />
            <Button
              fullWidth
              variant="contained"
              disabled={verifying || loading}
              onClick={handleVerifyOTP}
              sx={{
                py: 1.4, borderRadius: 2, fontWeight: 700, fontSize: '0.95rem',
                bgcolor: APNA_GREEN, '&:hover': { bgcolor: APNA_GREEN_DARK },
              }}
            >
              {verifying || loading
                ? <CircularProgress size={22} sx={{ color: '#FFFFFF' }} />
                : 'Verify & Sign In'}
            </Button>
            <Button
              fullWidth
              variant="text"
              disabled={sending}
              onClick={handleSendOTP}
              sx={{ mt: 1, color: APNA_GREEN, fontWeight: 600 }}
            >
              Resend OTP
            </Button>
          </>
        )}

        <Divider sx={{ my: 3, borderColor: 'rgba(15,23,42,0.08)' }} />

        <Typography variant="body2" sx={{ color: '#64748B', textAlign: 'center' }}>
          Don&apos;t have an account?{' '}
          <Link href="/auth/signup" sx={{ fontWeight: 700, color: APNA_GREEN, textDecoration: 'none' }}>
            Create Account
          </Link>
        </Typography>
      </Paper>

      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', mt: 3, zIndex: 1 }}>
        Secure login powered by JobCare Voice
      </Typography>
    </Box>
  );
}
