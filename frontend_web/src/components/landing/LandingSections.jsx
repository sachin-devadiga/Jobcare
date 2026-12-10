'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Box, Container, Typography, Grid, Card, CardContent, Button, Chip,
  Avatar, IconButton, Stack,
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import SearchIcon from '@mui/icons-material/Search';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import VerifiedIcon from '@mui/icons-material/Verified';
import StarIcon from '@mui/icons-material/Star';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import AppleIcon from '@mui/icons-material/Apple';
import AndroidIcon from '@mui/icons-material/Android';
import QrCode2Icon from '@mui/icons-material/QrCode2';

const GREEN = '#1F8268';
const INK = '#190A28';
const MUTED = '#8C8594';

/* ---------- Reveal-on-scroll wrapper ---------- */
function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.12 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={`apna-reveal ${visible ? 'apna-visible' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/* ---------- How it works ---------- */
const steps = [
  { icon: <MicIcon />, title: 'Speak your need', desc: 'Say “Delivery job near me” in Hindi, Kannada, Tamil or English — no typing.', color: '#E8F5F1' },
  { icon: <SearchIcon />, title: 'AI finds the best jobs', desc: 'We understand your words and show real jobs that actually match.', color: '#E8F0FA' },
  { icon: <HowToRegIcon />, title: 'Apply in one tap', desc: 'Your voice resume becomes your application. HR calls you directly.', color: '#FFF4D6' },
];

function HowItWorks() {
  return (
    <Box sx={{ py: { xs: 6, md: 9 }, bgcolor: '#fff' }} id="how">
      <Container maxWidth="lg">
        <Reveal>
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <Chip label="HOW IT WORKS" sx={{ bgcolor: '#E8F5F1', color: GREEN, fontWeight: 800, mb: 2 }} />
            <Typography variant="h3" sx={{ fontWeight: 900, color: INK, fontSize: { xs: 28, md: 40 }, letterSpacing: '-1px' }}>
              Finding a job is now <Box component="span" sx={{ color: GREEN }}>a conversation</Box>
            </Typography>
            <Typography sx={{ color: MUTED, mt: 1.5, fontSize: 16 }}>
              Three simple steps from speaking to getting hired
            </Typography>
          </Box>
        </Reveal>

        <Grid container spacing={3}>
          {steps.map((s, i) => (
            <Grid item xs={12} md={4} key={s.title}>
              <Reveal delay={i * 120}>
                <Card className="apna-card-hover" sx={{ borderRadius: 4, border: '1px solid #E8E7EA', height: '100%', boxShadow: '0 2px 8px rgba(25,10,40,0.04)' }}>
                  <CardContent sx={{ p: 3.5 }}>
                    <Avatar sx={{ bgcolor: s.color, color: GREEN, width: 56, height: 56, mb: 2.5, '& svg': { fontSize: 28 } }}>
                      {s.icon}
                    </Avatar>
                    <Box sx={{
                      position: 'absolute', top: 24, right: 24, width: 28, height: 28,
                      borderRadius: '50%', bgcolor: '#F1F5F9', color: MUTED,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, fontSize: 13,
                    }}>{i + 1}</Box>
                    <Typography sx={{ fontWeight: 800, fontSize: 19, color: INK, mb: 1 }}>{s.title}</Typography>
                    <Typography sx={{ color: MUTED, fontSize: 14, lineHeight: 1.7 }}>{s.desc}</Typography>
                  </CardContent>
                </Card>
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

/* ---------- Stats ---------- */
function Stats() {
  const stats = [
    { value: '5 Cr+', label: 'Job seekers' },
    { value: '50 Lakh+', label: 'Active jobs' },
    { value: '7 Lakh+', label: 'Companies hiring' },
    { value: '160+', label: 'Job categories' },
  ];
  return (
    <Box sx={{ bgcolor: '#F6FCFA', py: { xs: 5, md: 7 }, borderTop: '1px solid #E8E7EA', borderBottom: '1px solid #E8E7EA' }}>
      <Container maxWidth="lg">
        <Grid container spacing={2}>
          {stats.map((s, i) => (
            <Grid item xs={6} md={3} key={s.label}>
              <Reveal delay={i * 100}>
                <Box className="apna-pop" sx={{ textAlign: 'center' }}>
                  <Typography sx={{ fontWeight: 900, fontSize: { xs: 26, md: 38 }, color: GREEN }}>{s.value}</Typography>
                  <Typography sx={{ color: MUTED, fontWeight: 600, fontSize: 14 }}>{s.label}</Typography>
                </Box>
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

/* ---------- Categories ---------- */
const categories = [
  { emoji: '🚚', name: 'Delivery & Logistics', count: '12.4L jobs' },
  { emoji: '🧰', name: 'Skilled Trades', count: '8.2L jobs' },
  { emoji: '🛡️', name: 'Security', count: '5.6L jobs' },
  { emoji: '🍳', name: 'Hospitality', count: '4.1L jobs' },
  { emoji: '🏥', name: 'Healthcare', count: '3.8L jobs' },
  { emoji: '🛒', name: 'Retail & Sales', count: '6.3L jobs' },
  { emoji: '🏭', name: 'Factory & Warehouse', count: '4.9L jobs' },
  { emoji: '💻', name: 'Office & IT', count: '3.2L jobs' },
];

function Categories({ onSelect }) {
  return (
    <Box sx={{ py: { xs: 6, md: 9 }, bgcolor: '#fff' }}>
      <Container maxWidth="lg">
        <Reveal>
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <Chip label="EXPLORE BY CATEGORY" sx={{ bgcolor: '#E8F5F1', color: GREEN, fontWeight: 800, mb: 2 }} />
            <Typography variant="h3" sx={{ fontWeight: 900, color: INK, fontSize: { xs: 28, md: 40 }, letterSpacing: '-1px' }}>
              160+ departments. <Box component="span" sx={{ color: GREEN }}>One app.</Box>
            </Typography>
          </Box>
        </Reveal>
        <Grid container spacing={2}>
          {categories.map((c, i) => (
            <Grid item xs={6} sm={4} md={3} key={c.name}>
              <Reveal delay={i * 60}>
                <Card
                  className="apna-card-hover"
                  onClick={() => onSelect(c.name)}
                  sx={{ borderRadius: 4, border: '1px solid #E8E7EA', cursor: 'pointer', textAlign: 'center', py: 2, boxShadow: '0 2px 8px rgba(25,10,40,0.04)' }}
                >
                  <CardContent>
                    <Box className="apna-float" sx={{ fontSize: 42, lineHeight: 1, mb: 1.5 }}>{c.emoji}</Box>
                    <Typography sx={{ fontWeight: 800, fontSize: 14, color: INK, mb: 0.5 }}>{c.name}</Typography>
                    <Typography sx={{ fontSize: 12, color: GREEN, fontWeight: 700 }}>{c.count}</Typography>
                  </CardContent>
                </Card>
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

/* ---------- Testimonials ---------- */
const testimonials = [
  { name: 'Shiwangi Singla', role: 'Placed via JobCare', text: 'I got a job without any hassle. I am a fresher and the voice search made it so easy — I just spoke and got calls!', rating: 5, emoji: '👩' },
  { name: 'Jenil Ghevariya', role: 'Placed via JobCare', text: 'Very helpful app and the team is supportive. I got an interview call within 2 days of applying.', rating: 5, emoji: '👨' },
  { name: 'Kaynat Mansuri', role: 'Placed via JobCare', text: 'Correct and true job information. I would recommend it to everyone looking for work.', rating: 5, emoji: '👩‍💼' },
  { name: 'Ravi Kumar', role: 'Delivery Executive', text: 'Bol kar naukri mil gayi. Hindi mein search kiya aur 3 din mein offer letter mil gaya!', rating: 5, emoji: '🧑‍🚀' },
];

function Testimonials() {
  const [idx, setIdx] = useState(0);
  const next = () => setIdx((i) => (i + 1) % testimonials.length);
  const prev = () => setIdx((i) => (i - 1 + testimonials.length) % testimonials.length);
  const t = testimonials[idx];

  return (
    <Box id="testimonials" sx={{ py: { xs: 6, md: 9 }, bgcolor: '#F6FCFA' }}>
      <Container maxWidth="lg">
        <Reveal>
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 800, color: GREEN, letterSpacing: 1, mb: 1 }}>REAL STORIES</Typography>
            <Typography variant="h3" sx={{ fontWeight: 900, color: INK, fontSize: { xs: 28, md: 40 }, letterSpacing: '-1px' }}>
              Join 5 crore+ satisfied <Box component="span" sx={{ color: GREEN }}>job seekers</Box>
            </Typography>
          </Box>
        </Reveal>

        <Reveal delay={150}>
          <Card sx={{ maxWidth: 760, mx: 'auto', borderRadius: 4, p: { xs: 3, md: 5 }, boxShadow: '0 12px 40px rgba(25,10,40,0.08)', border: '1px solid #E8E7EA' }}>
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              {[1, 2, 3, 4, 5].map((i) => <StarIcon key={i} sx={{ color: '#FFB020', fontSize: 22 }} />)}
            </Box>
            <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 600, color: INK, fontStyle: 'italic', lineHeight: 1.7, minHeight: 110 }}>
              “{t.text}”
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 3 }}>
              <Avatar sx={{ bgcolor: '#E8F5F1', fontSize: 28 }}>{t.emoji}</Avatar>
              <Box sx={{ flexGrow: 1 }}>
                <Typography sx={{ fontWeight: 800, color: INK }}>{t.name}</Typography>
                <Typography sx={{ fontSize: 13, color: GREEN, fontWeight: 700 }}>{t.role}</Typography>
              </Box>
              <IconButton onClick={prev} sx={{ color: GREEN, border: '1px solid #E8E7EA', mr: 1 }}><ChevronLeftIcon /></IconButton>
              <IconButton onClick={next} sx={{ color: GREEN, border: '1px solid #E8E7EA' }}><ChevronRightIcon /></IconButton>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.8, mt: 3 }}>
              {testimonials.map((_, i) => (
                <Box key={i} onClick={() => setIdx(i)} sx={{
                  width: i === idx ? 24 : 8, height: 8, borderRadius: 4,
                  bgcolor: i === idx ? GREEN : '#D1CED4', cursor: 'pointer', transition: 'all 0.3s ease',
                }} />
              ))}
            </Box>
          </Card>
        </Reveal>
      </Container>
    </Box>
  );
}

/* ---------- App download ---------- */
function AppDownload() {
  return (
    <Box sx={{ py: { xs: 6, md: 9 }, bgcolor: '#fff' }}>
      <Container maxWidth="lg">
        <Reveal>
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Chip label="DOWNLOAD THE APP" sx={{ bgcolor: '#E8F5F1', color: GREEN, fontWeight: 800, mb: 2 }} />
              <Typography variant="h3" sx={{ fontWeight: 900, color: INK, fontSize: { xs: 28, md: 40 }, letterSpacing: '-1px', mb: 2 }}>
                Get real-time job updates <Box component="span" sx={{ color: GREEN }}>on your phone</Box>
              </Typography>
              {['Unlimited job applications — free', 'HRs contact you directly', 'Track all your applications in one place', 'Voice search in 7 Indian languages'].map((f) => (
                <Box key={f} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <VerifiedIcon sx={{ color: GREEN, fontSize: 20 }} />
                  <Typography sx={{ color: '#4A5568', fontSize: 15 }}>{f}</Typography>
                </Box>
              ))}
              <Stack direction="row" spacing={1.5} sx={{ mt: 3, flexWrap: 'wrap', gap: 1.5 }}>
                <Box sx={{ bgcolor: INK, color: '#fff', textTransform: 'none', borderRadius: 2, px: 2.5, py: 1 }}>
                  Download from website
                </Box>
                <Button variant="contained" startIcon={<AndroidIcon />} sx={{ bgcolor: GREEN, color: '#fff', textTransform: 'none', borderRadius: 2, px: 2.5, '&:hover': { bgcolor: '#1a6b56' } }}>
                  Download APK
                </Button>
              </Stack>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Box className="apna-card-hover" sx={{
                  bgcolor: '#F6FCFA', border: '1px solid #E8E7EA', borderRadius: 4,
                  p: 4, textAlign: 'center', width: 260,
                }}>
                  <QrCode2Icon sx={{ fontSize: 140, color: INK }} />
                  <Typography sx={{ fontWeight: 800, color: INK, mt: 1 }}>Scan to download</Typography>
                  <Typography sx={{ fontSize: 12, color: MUTED }}>4.7 ★ · 6 Cr+ downloads</Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>
        </Reveal>
      </Container>
    </Box>
  );
}

/* ---------- Employer CTA ---------- */
function EmployerCTA() {
  return (
    <Box sx={{ bgcolor: GREEN, py: { xs: 6, md: 8 }, position: 'relative', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.06)', top: -100, right: -50 }} />
      <Container maxWidth="lg">
        <Reveal>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={8}>
              <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#B8E6D6', letterSpacing: 1, mb: 1 }}>FOR EMPLOYERS</Typography>
              <Typography variant="h3" sx={{ fontWeight: 900, color: '#fff', fontSize: { xs: 28, md: 40 }, letterSpacing: '-1px' }}>
                Find the best candidate in <Box component="span" sx={{ color: '#FFD166' }}>48 hours</Box>
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', mt: 1.5, fontSize: 16 }}>
                Post a job free and hire from 5 crore+ active job seekers
              </Typography>
            </Grid>
            <Grid item xs={12} md={4} sx={{ textAlign: { xs: 'left', md: 'right' } }}>
              <Button component={Link} href="/auth/login" variant="contained" sx={{
                bgcolor: '#fff', color: GREEN, fontWeight: 800, textTransform: 'none',
                borderRadius: 2, px: 3, py: 1.5, fontSize: 15,
                '&:hover': { bgcolor: '#F1FAF7', transform: 'translateY(-2px)' },
                transition: 'all 0.2s ease',
              }}>
                Post a Job →
              </Button>
            </Grid>
          </Grid>
        </Reveal>
      </Container>
    </Box>
  );
}

/* ---------- Footer ---------- */
const footerCols = [
  { title: 'Find Jobs', links: ['Jobs in Bengaluru', 'Jobs in Delhi NCR', 'Jobs in Mumbai', 'Jobs in Hyderabad', 'Jobs in Chennai', 'Jobs in Pune'] },
  { title: 'Popular Jobs', links: ['Delivery Person Jobs', 'Driver Jobs', 'Warehouse Jobs', 'Security Guard Jobs', 'Cook Jobs', 'Housekeeping Jobs'] },
  { title: 'Job Categories', links: ['Admin / Back Office', 'Construction', 'Healthcare', 'Hospitality', 'Retail & Sales', 'IT & Software'] },
  { title: 'Company', links: ['About us', 'Careers', 'Contact us', 'Privacy Policy', 'Terms & Conditions', 'Help & Support'] },
];

function LandingFooter() {
  return (
    <Box component="footer" sx={{ bgcolor: '#0F1C16', color: '#fff', pt: 7, pb: 3 }}>
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 2 }}>
              <Box component="img" src="/logo-mark.png" alt="JobCare" sx={{ width: 48, height: 48, objectFit: 'contain' }} />
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: 16, letterSpacing: '2px' }}>JOB CARE</Typography>
                <Typography sx={{ fontSize: 8, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.4px' }}>CONNECTING TALENT. CREATING OPPORTUNITIES.</Typography>
              </Box>
            </Box>
            <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, lineHeight: 1.8, maxWidth: 300 }}>
              India&apos;s voice-first job platform. Speak in your language and find real jobs near you — free, forever.
            </Typography>
          </Grid>
          {footerCols.map((col) => (
            <Grid item xs={6} md={2} key={col.title}>
              <Typography sx={{ fontWeight: 800, fontSize: 14, mb: 2 }}>{col.title}</Typography>
              {col.links.map((l) => (
                <Box key={l} component={Link} href="/jobs-search" sx={{
                  display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: 13, mb: 1,
                  textDecoration: 'none', '&:hover': { color: '#7DD3B4' },
                }}>{l}</Box>
              ))}
            </Grid>
          ))}
        </Grid>
        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.1)', mt: 5, pt: 3, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>© {new Date().getFullYear()} JobCare Voice. All rights reserved.</Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>Made in India 🇮🇳 for India&apos;s workforce</Typography>
        </Box>
      </Container>
    </Box>
  );
}

export { Reveal, HowItWorks, Stats, Categories, Testimonials, AppDownload, EmployerCTA, LandingFooter };
