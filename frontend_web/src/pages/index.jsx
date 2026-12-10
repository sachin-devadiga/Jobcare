import { Box } from '@mui/material';
import { useRouter } from 'next/router';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingHero from '@/components/landing/LandingHero';
import {
  HowItWorks, Stats, Categories, Testimonials,
  AppDownload, EmployerCTA, LandingFooter,
} from '@/components/landing/LandingSections';

export default function LandingPage() {
  const router = useRouter();

  const handleCategory = (name) => {
    const q = name.replace(/[^a-zA-Z0-9 ]/g, '').trim();
    router.push(`/jobs-search?q=${encodeURIComponent(q)}`);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#fff' }}>
      <LandingHeader />
      <LandingHero />
      <Stats />
      <HowItWorks />
      <Categories onSelect={handleCategory} />
      <Testimonials />
      <AppDownload />
      <EmployerCTA />
      <LandingFooter />
    </Box>
  );
}
