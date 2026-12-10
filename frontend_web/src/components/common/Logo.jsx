'use client';
import { Box } from '@mui/material';

/**
 * JobCare brand logo — uses the official brand asset.
 *
 * variant:
 *  - 'mark'   — icon only (nav bars, compact spaces)
 *  - 'full'   — icon + wordmark + tagline (splash, login, empty screens)
 *  - 'wordmark' — text-only lockup for tight headers
 */
export default function Logo({ variant = 'mark', size = 40, dark = false }) {
  if (variant === 'wordmark') {
    return (
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }} aria-label="JobCare">
        <Box component="span" sx={{ fontWeight: 800, letterSpacing: 2, color: dark ? 'common.white' : '#13294B', fontSize: size * 0.5 }}>
          JOB
        </Box>
        <Box component="span" sx={{ fontWeight: 800, letterSpacing: 2, color: dark ? 'common.white' : '#C2932F', fontSize: size * 0.5 }}>
          CARE
        </Box>
      </Box>
    );
  }

  const src = variant === 'full' ? '/logo-jobcare.jpg' : '/logo-mark.png';
  const width = variant === 'full' ? size * 1.6 : size;
  const height = variant === 'full' ? size * 1.4 : size;

  return (
    <Box
      component="img"
      src={src}
      alt="JobCare"
      aria-label="JobCare"
      sx={{
        width,
        height,
        display: 'block',
        objectFit: 'contain',
      }}
    />
  );
}
