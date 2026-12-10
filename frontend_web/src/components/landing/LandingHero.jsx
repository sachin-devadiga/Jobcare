'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  Box, Container, Typography, TextField, Button, InputAdornment,
  IconButton, Grid, Chip, Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import MicIcon from '@mui/icons-material/Mic';
import StarIcon from '@mui/icons-material/Star';
import VerifiedIcon from '@mui/icons-material/Verified';

const GREEN = '#1F8268';
const NAVY = '#13294B';
const INK = '#190A28';
const MUTED = '#8C8594';

const trending = [
  'Jobs for Freshers', 'Work from home Jobs', 'Part time Jobs',
  'Jobs for Women', 'Full time Jobs', 'Delivery Jobs',
  'Driver Jobs', 'Warehouse Jobs', 'Security Jobs',
];

export default function LandingHero({ onVoiceSearch }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [listening, setListening] = useState(false);

  const doSearch = (q = query, c = city) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (c.trim()) params.set('city', c.trim());
    router.push(`/jobs-search?${params.toString()}`);
  };

  const handleVoice = () => {
    setListening((v) => !v);
    if (onVoiceSearch) onVoiceSearch();
  };

  return (
    <Box sx={{ position: 'relative', bgcolor: '#F6FBFA', overflow: 'hidden' }}>
      {/* ================= FULL-WIDTH HERO IMAGE (merged into the page) ================= */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(/hero-jobcare.png)',
          backgroundSize: { xs: 'auto 100%', md: 'cover' },
          backgroundPosition: { xs: 'right center', md: 'center' },
          backgroundRepeat: 'no-repeat',
          opacity: { xs: 0.35, md: 1 },
        }}
      />
      {/* soft left fade so text stays readable over the image */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: {
            xs: 'linear-gradient(90deg, rgba(246,251,250,0.92) 0%, rgba(246,251,250,0.75) 100%)',
            md: 'linear-gradient(90deg, rgba(246,251,250,0.97) 0%, rgba(246,251,250,0.92) 28%, rgba(246,251,250,0.45) 48%, rgba(246,251,250,0) 62%)',
          },
        }}
      />

      {/* ================= CONTENT ================= */}
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, pt: { xs: 6, md: 8 }, pb: { xs: 5, md: 6 } }}>
        <Box sx={{ maxWidth: { xs: '100%', md: 620 } }}>
          <Box className="apna-fade-down">
            <Chip
              icon={<VerifiedIcon sx={{ fontSize: '16px !important' }} />}
              label="INDIA'S #1 VOICE JOB PLATFORM"
              sx={{ bgcolor: '#E8F5F1', color: GREEN, fontWeight: 800, fontSize: 12, mb: 2, borderRadius: 2 }}
            />
          </Box>

          <Typography
            className="apna-fade-up apna-delay-1"
            variant="h1"
            sx={{
              fontWeight: 900, color: NAVY, fontSize: { xs: 38, sm: 50, md: 60 },
              lineHeight: 1.1, letterSpacing: '-2px', mb: 2,
            }}
          >
            Your job search<br />
            <Box component="span" sx={{ color: GREEN }}>ends here</Box>
          </Typography>

          <Typography className="apna-fade-up apna-delay-2" sx={{ fontSize: { xs: 16, md: 19 }, color: '#4A5568', mb: 3, maxWidth: 540 }}>
            Discover 50 lakh+ career opportunities. Speak in your own language —
            <Box component="strong" sx={{ color: INK }}> no typing needed.</Box>
          </Typography>

          {/* Search card */}
          <Box className="apna-fade-up apna-delay-3 apna-search-shine" sx={{
            bgcolor: 'rgba(255,255,255,0.96)', borderRadius: 3, p: 2,
            boxShadow: '0 12px 40px rgba(19,41,75,0.12)',
            border: '1px solid #E8E7EA', maxWidth: 620,
            backdropFilter: 'blur(8px)',
          }}>
            <Grid container spacing={1.5} alignItems="center">
              <Grid item xs={12} sm={5}>
                <TextField
                  fullWidth size="small" value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
                  placeholder="Search jobs by 'title'"
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: MUTED, fontSize: 20 }} /></InputAdornment>,
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: '#fff' } }}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth size="small" value={city}
                  onChange={(e) => setCity(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
                  placeholder="City or locality"
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><LocationOnIcon sx={{ color: MUTED, fontSize: 20 }} /></InputAdornment>,
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: '#fff' } }}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <Button
                  fullWidth variant="contained"
                  onClick={() => doSearch()}
                  sx={{
                    bgcolor: GREEN, color: '#fff', fontWeight: 800, fontSize: 15,
                    textTransform: 'none', borderRadius: 2, height: 40,
                    boxShadow: '0 4px 14px rgba(31,130,104,0.25)',
                    '&:hover': { bgcolor: '#1a6b56', transform: 'translateY(-1px)' },
                    transition: 'all 0.2s ease',
                  }}
                >
                  Search jobs
                </Button>
              </Grid>
            </Grid>

            {/* Voice search row */}
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 2, pt: 2, borderTop: '1px dashed #E8E7EA' }}>
              <IconButton
                onClick={handleVoice}
                className={listening ? 'apna-voice-ring' : ''}
                sx={{
                  width: 42, height: 42, bgcolor: listening ? '#FDECEA' : '#E8F5F1',
                  color: listening ? '#E5484D' : GREEN,
                  '&:hover': { bgcolor: listening ? '#FDECEA' : '#D4EDE5' },
                }}
              >
                <MicIcon />
              </IconButton>
              <Box sx={{ flexGrow: 1 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: INK }}>
                  {listening ? 'Listening… speak your job requirement' : 'Or just speak — “Delivery job in Bangalore 20000”'}
                </Typography>
                <Box sx={{ height: 16, display: 'flex', alignItems: 'center', mt: 0.5 }}>
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <Box key={i} className={listening ? 'apna-wave-bar' : ''} sx={{
                      width: 3, height: listening ? 14 : 3, borderRadius: 3,
                      bgcolor: GREEN, ml: 0.4, animationDelay: `${i * 0.1}s`,
                    }} />
                  ))}
                </Box>
              </Box>
              {listening && (
                <Button size="small" onClick={() => setListening(false)} sx={{ color: '#E5484D', fontWeight: 700, textTransform: 'none' }}>
                  Stop
                </Button>
              )}
            </Stack>
          </Box>

          {/* Employer / Candidate login CTAs */}
          <Stack className="apna-fade-up apna-delay-4" direction="row" spacing={1.5} sx={{ mt: 3, flexWrap: 'wrap', gap: 1.5 }}>
            <Button
              component={Link} href="/auth/login" variant="contained"
              sx={{
                bgcolor: NAVY, color: '#fff', fontWeight: 800, fontSize: 14,
                textTransform: 'none', borderRadius: 2, px: 2.5, py: 1.1,
                boxShadow: '0 6px 16px rgba(19,41,75,0.20)',
                '&:hover': { bgcolor: '#0F2240', transform: 'translateY(-2px)' },
                transition: 'all 0.2s ease',
              }}
            >
              Employer Login
            </Button>
            <Button
              component={Link} href="/download" variant="outlined"
              sx={{
                borderColor: GREEN, color: GREEN, bgcolor: 'rgba(255,255,255,0.9)',
                fontWeight: 800, fontSize: 14, textTransform: 'none',
                borderRadius: 2, px: 2.5, py: 1.1,
                '&:hover': { bgcolor: '#E8F5F1', borderColor: '#1a6b56', transform: 'translateY(-2px)' },
                transition: 'all 0.2s ease',
              }}
            >
              Download Employee App
            </Button>
          </Stack>

          <Typography className="apna-fade-up apna-delay-5" sx={{ mt: 2.5, fontSize: 13, color: MUTED, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ display: 'flex' }}>
              {[1, 2, 3, 4, 5].map((i) => <StarIcon key={i} sx={{ fontSize: 14, color: '#FFB020' }} />)}
            </Box>
            Trusted by 4 lakh+ recruiters & 5 crore+ job seekers
          </Typography>
        </Box>

        {/* Trending searches marquee */}
        <Box className="apna-fade-up apna-delay-6" sx={{ mt: { xs: 5, md: 8 }, overflow: 'hidden' }}>
          <Typography sx={{ fontSize: 13, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: 1, mb: 2, textAlign: 'center' }}>
            🔥 Trending searches
          </Typography>
          <Box sx={{ overflow: 'hidden', maskImage: 'linear-gradient(90deg, transparent, black 8%, black 92%, transparent)' }}>
            <Box className="apna-marquee-track">
              {[0, 1].map((dup) => (
                <Stack key={dup} direction="row" spacing={1.5} sx={{ pr: 1.5 }}>
                  {trending.map((t) => (
                    <Chip
                      key={`${dup}-${t}`}
                      label={t}
                      onClick={() => doSearch(t, '')}
                      sx={{
                        bgcolor: '#fff', border: '1px solid #E8E7EA', color: INK,
                        fontWeight: 700, fontSize: 13, borderRadius: 3, py: 2.5, px: 1,
                        cursor: 'pointer', '&:hover': { bgcolor: '#E8F5F1', borderColor: GREEN, color: GREEN },
                      }}
                    />
                  ))}
                </Stack>
              ))}
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
