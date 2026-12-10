'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  AppBar, Toolbar, Box, Typography, Button, IconButton, Drawer, List,
  ListItem, ListItemText, Container, useMediaQuery, useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { APP_NAME } from '@/utils/constants';

// Brand palette (official JobCare logo: navy #13294B + gold #C2932F)
const NAVY = '#13294B';
const GOLD = '#C2932F';
const MUTED = '#8C8594';
const INK = '#190A28';

export default function LandingHeader() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Jobs', href: '#jobs' },
    { label: 'How it works', href: '#how' },
    { label: 'Companies', href: '#companies' },
    { label: 'Testimonials', href: '#testimonials' },
  ];

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: '#FFFFFF',
        borderBottom: `1px solid ${scrolled ? '#E8E7EA' : 'transparent'}`,
        boxShadow: scrolled ? '0 4px 20px rgba(25,10,40,0.06)' : 'none',
        transition: 'all 0.3s ease',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 80 }, gap: 2 }}>
          {/* Logo — official JobCare brand */}
          <Link href="/" passHref>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, cursor: 'pointer', flexShrink: 0 }}>
              <Box
                component="img"
                src="/logo-mark.png"
                alt="JobCare"
                sx={{ width: 44, height: 44, objectFit: 'contain' }}
              />
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: 17, color: '#13294B', letterSpacing: '2px', lineHeight: 1.1 }}>
                  JOB CARE
                </Typography>
                <Typography sx={{ fontSize: 8.5, color: MUTED, letterSpacing: '0.5px', fontWeight: 600 }}>
                  CONNECTING TALENT. CREATING OPPORTUNITIES.
                </Typography>
              </Box>
            </Box>
          </Link>

          {/* Desktop nav */}
          {!isMobile && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, ml: 4 }}>
              {navLinks.map((l) => (
                <Link key={l.label} href={l.href} passHref>
                  <Box component="span" className="apna-nav-link" sx={{
                    fontSize: 14, fontWeight: 600, color: '#4A5568', cursor: 'pointer',
                    '&:hover': { color: NAVY },
                  }}>
                    {l.label}
                  </Box>
                </Link>
              ))}
            </Box>
          )}

          <Box sx={{ flexGrow: 1 }} />

          {!isMobile ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Button component={Link} href="/auth/login" sx={{
                color: NAVY, fontWeight: 700, fontSize: 14, textTransform: 'none',
                '&:hover': { bgcolor: '#E8F5F1' },
              }}>
                Employer Login
              </Button>
              <Button component={Link} href="/download" variant="contained" sx={{
                bgcolor: NAVY, color: '#fff', fontWeight: 700, fontSize: 14,
                textTransform: 'none', borderRadius: 2, px: 2.5, py: 1,
                boxShadow: '0 4px 14px rgba(19,41,75,0.25)',
                '&:hover': { bgcolor: '#0F2240', transform: 'translateY(-1px)' },
                transition: 'all 0.2s ease',
              }}>
                Download Employee App
              </Button>
            </Box>
          ) : (
            <IconButton onClick={() => setOpen(true)} sx={{ color: INK }}>
              <MenuIcon />
            </IconButton>
          )}
        </Toolbar>
      </Container>

      {/* Mobile drawer */}
      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 260, p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <IconButton onClick={() => setOpen(false)}><CloseIcon /></IconButton>
          </Box>
          <List>
            {navLinks.map((l) => (
              <ListItem button key={l.label} component={Link} href={l.href} onClick={() => setOpen(false)}>
                <ListItemText primary={l.label} primaryTypographyProps={{ fontWeight: 600 }} />
              </ListItem>
            ))}
            <ListItem button component={Link} href="/auth/login" onClick={() => setOpen(false)}>
              <ListItemText primary="Employer Login" primaryTypographyProps={{ color: NAVY, fontWeight: 700 }} />
            </ListItem>
            <ListItem button component={Link} href="/download" onClick={() => setOpen(false)}>
              <ListItemText primary="Download Employee App" primaryTypographyProps={{ color: NAVY, fontWeight: 700 }} />
            </ListItem>
          </List>
        </Box>
      </Drawer>
    </AppBar>
  );
}
