import { Box } from '@mui/material';
import { useRouter } from 'next/router';
import LandingHeader from '@/components/landing/LandingHeader';
import { LandingFooter } from '@/components/landing/LandingSections';
import DownloadHero from '@/components/landing/DownloadHero';

export default function DownloadPage() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#fff' }}>
      <LandingHeader />
      <DownloadHero />
      <LandingFooter />
    </Box>
  );
}
