'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Box, Container, Typography, Button, Card, CardContent, Grid, Chip,
  Stack, Divider, CircularProgress, Alert, AlertTitle,
} from '@mui/material';
import Link from 'next/link';
import DownloadIcon from '@mui/icons-material/Download';
import AndroidIcon from '@mui/icons-material/Android';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SecurityIcon from '@mui/icons-material/Security';
import SpeedIcon from '@mui/icons-material/Speed';
import MicIcon from '@mui/icons-material/Mic';
import VerifiedIcon from '@mui/icons-material/Verified';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import RefreshIcon from '@mui/icons-material/Refresh';

import {
  fetchReleaseManifest,
  formatReleaseDate,
} from '@/lib/releaseManifest';

const GREEN = '#1F8268';
const NAVY = '#13294B';
const INK = '#190A28';
const MUTED = '#8C8594';

const features = [
  { icon: <MicIcon />, title: 'Voice job search', desc: 'Speak in Hindi, Kannada, Tamil, Telugu, Marathi, Bengali or English' },
  { icon: <SpeedIcon />, title: 'Instant job alerts', desc: 'Get notified the moment a matching job is posted near you' },
  { icon: <VerifiedIcon />, title: 'Verified employers', desc: 'Every job is checked — apply with confidence' },
  { icon: <SecurityIcon />, title: 'Your data, protected', desc: 'Secure login with SMS OTP — no passwords to remember' },
];

const buttonSx = {
  bgcolor: GREEN, color: '#fff', fontWeight: 800, fontSize: 16,
  textTransform: 'none', borderRadius: 2, py: 1.5,
  boxShadow: '0 8px 20px rgba(31,130,104,0.25)',
  '&:hover': { bgcolor: '#1a6b56', transform: 'translateY(-2px)' },
  transition: 'all 0.2s ease',
};

export default function DownloadHero() {
  const [app, setApp] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchReleaseManifest()
      .then((release) => {
        if (!cancelled) setApp(release);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load release details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return (
    <Box className="apna-hero-mesh" sx={{ position: 'relative', overflow: 'hidden', pt: { xs: 5, md: 7 }, pb: { xs: 6, md: 9 } }}>
      <Container maxWidth="lg">
        <Button component={Link} href="/" startIcon={<ArrowBackIcon />} sx={{ color: MUTED, textTransform: 'none', mb: 3 }}>
          Back to home
        </Button>

        <Grid container spacing={5} alignItems="center">
          {/* Left: copy + download */}
          <Grid item xs={12} md={7}>
            <Box className="apna-fade-down">
              <Chip
                icon={<AndroidIcon sx={{ fontSize: '16px !important' }} />}
                label="EMPLOYEE APP — ANDROID"
                sx={{ bgcolor: '#E8F5F1', color: GREEN, fontWeight: 800, mb: 2, borderRadius: 2 }}
              />
            </Box>

            <Typography
              className="apna-fade-up apna-delay-1"
              variant="h3"
              sx={{ fontWeight: 900, color: NAVY, fontSize: { xs: 32, md: 48 }, lineHeight: 1.15, letterSpacing: '-1.5px', mb: 2 }}
            >
              Download the <Box component="span" sx={{ color: GREEN }}>Employee App</Box>
            </Typography>

            <Typography className="apna-fade-up apna-delay-2" sx={{ fontSize: { xs: 16, md: 19 }, color: '#4A5568', mb: 3, maxWidth: 520 }}>
              Find your next job by speaking — no typing, no forms. Built for India&apos;s workforce, in 7 Indian languages.
            </Typography>

            {/* Download card — all values come from the production release manifest */}
            <Card className="apna-fade-up apna-delay-3 apna-card-hover" sx={{ maxWidth: 540, borderRadius: 4, border: '1px solid #E8E7EA', boxShadow: '0 12px 40px rgba(19,41,75,0.10)' }}>
              <CardContent sx={{ p: 3 }}>
                {loading && (
                  <Stack direction="row" spacing={2} alignItems="center" sx={{ py: 3 }}>
                    <CircularProgress size={24} sx={{ color: GREEN }} />
                    <Typography sx={{ color: MUTED, fontSize: 14 }}>Loading the latest release…</Typography>
                  </Stack>
                )}

                {!loading && error && (
                  <Alert
                    severity="error"
                    action={
                      <Button color="inherit" size="small" onClick={retry} startIcon={<RefreshIcon />}>
                        Retry
                      </Button>
                    }
                  >
                    <AlertTitle>Release details unavailable</AlertTitle>
                    {error}
                  </Alert>
                )}

                {!loading && !error && app && (
                  <>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Box sx={{ width: 56, height: 56, borderRadius: 3, bgcolor: '#E8F5F1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Box component="img" src="/logo-mark.png" alt="JobCare" sx={{ width: 44, height: 44, objectFit: 'contain' }} />
                      </Box>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography sx={{ fontWeight: 800, fontSize: 18, color: INK }}>{app.name}</Typography>
                        <Typography sx={{ fontSize: 13, color: MUTED }}>
                          Version {app.version} (build {app.versionCode}) · {app.minimumAndroidVersion} · {app.fileSizeMb.toFixed(1)} MB
                        </Typography>
                      </Box>
                      <Chip label="FREE" sx={{ bgcolor: '#E8F5F1', color: GREEN, fontWeight: 800 }} />
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Typography sx={{ fontSize: 12, color: MUTED, mb: 0.5 }}>
                      Released {formatReleaseDate(app.updatedAt)} · {app.packageName}
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: '#4A5568', lineHeight: 1.6, mb: 2 }}>
                      {app.releaseNotes}
                    </Typography>

                    <Stack direction="row" spacing={1.5} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
                      <Chip icon={<CheckCircleIcon sx={{ fontSize: '16px !important' }} />} label="Voice search" variant="outlined" sx={{ borderRadius: 2 }} />
                      <Chip icon={<CheckCircleIcon sx={{ fontSize: '16px !important' }} />} label="Job alerts" variant="outlined" sx={{ borderRadius: 2 }} />
                      <Chip icon={<CheckCircleIcon sx={{ fontSize: '16px !important' }} />} label="Apply in 1 tap" variant="outlined" sx={{ borderRadius: 2 }} />
                    </Stack>

                    <Button
                      fullWidth variant="contained"
                      component="a"
                      href={app.apkUrl}
                      download="JobCare-Employee.apk"
                      startIcon={<DownloadIcon />}
                      sx={buttonSx}
                    >
                      Download APK ({app.fileSizeMb.toFixed(1)} MB)
                    </Button>

                    <Typography sx={{ fontSize: 11, color: MUTED, textAlign: 'center', mt: 1.5 }}>
                      Official JobCare APK · HTTPS download from jobcare.co.in · SHA-256 {app.sha256.slice(0, 12)}…
                    </Typography>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Install instructions */}
            <Box className="apna-fade-up apna-delay-4" sx={{ mt: 3, maxWidth: 540 }}>
              <Typography sx={{ fontWeight: 800, color: INK, mb: 1 }}>How to install</Typography>
              <Typography sx={{ fontSize: 14, color: MUTED, lineHeight: 1.8 }}>
                1. Open jobcare.co.in on your Android phone and choose the Employee App<br />
                2. Tap the download button above to save the APK<br />
                3. Open the downloaded <Box component="strong">JobCare-Employee.apk</Box> file<br />
                4. Allow &quot;Install from unknown sources&quot; if Android asks — this is your choice and Android stays in control<br />
                5. Tap Install, open the app, and sign in with SMS OTP
              </Typography>
              <Typography sx={{ fontSize: 12, color: MUTED, mt: 1.5 }}>
                Direct APK installation is for Android devices only. It does not provide an iOS installation.
              </Typography>
              <noscript>
                <Typography sx={{ fontSize: 13, color: MUTED, mt: 2 }}>
                  JavaScript is required to load the latest release details. You can download the official APK directly from
                  {' '}<a href="https://jobcare.co.in/downloads/jobcare-employee.apk">jobcare.co.in/downloads/jobcare-employee.apk</a>.
                </Typography>
              </noscript>
            </Box>
          </Grid>

          {/* Right: features + QR */}
          <Grid item xs={12} md={5} className="apna-slide-left apna-delay-2">
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
              <Box className="apna-float" sx={{
                width: '100%', maxWidth: 360, bgcolor: '#fff', borderRadius: 4,
                border: '1px solid #E8E7EA', p: 4, textAlign: 'center',
                boxShadow: '0 12px 40px rgba(19,41,75,0.08)',
              }}>
                <QrCode2Icon sx={{ fontSize: 120, color: NAVY }} />
                <Typography sx={{ fontWeight: 800, color: INK, mt: 1 }}>Scan &amp; open on phone</Typography>
                <Typography sx={{ fontSize: 12, color: MUTED }}>Visit jobcare.co.in/download</Typography>
              </Box>

              <Box sx={{ width: '100%', maxWidth: 360 }}>
                {features.map((f, i) => (
                  <Box key={f.title} className="apna-fade-up" style={{ animationDelay: `${0.3 + i * 0.1}s` }} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', mb: 2 }}>
                    <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: '#E8F5F1', color: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, '& svg': { fontSize: 20 } }}>
                      {f.icon}
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 800, color: INK, fontSize: 14 }}>{f.title}</Typography>
                      <Typography sx={{ color: MUTED, fontSize: 12.5, lineHeight: 1.5 }}>{f.desc}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
