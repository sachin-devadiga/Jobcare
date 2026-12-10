'use client';
import { useState } from 'react';
import {
  Box, TextField, Button, Grid, Typography, Paper, MenuItem, IconButton,
  Avatar, InputAdornment, CircularProgress, Chip, Alert,
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import VerifiedIcon from '@mui/icons-material/Verified';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { companyProfileSchema } from '@/utils/validators';

// Matches companies.Company.Industry/Size choices
const industries = [
  { value: 'technology', label: 'Technology' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'finance', label: 'Finance' },
  { value: 'education', label: 'Education' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'retail', label: 'Retail' },
  { value: 'construction', label: 'Construction' },
  { value: 'hospitality', label: 'Hospitality' },
  { value: 'transportation', label: 'Transportation' },
  { value: 'media', label: 'Media' },
  { value: 'agriculture', label: 'Agriculture' },
  { value: 'energy', label: 'Energy' },
  { value: 'other', label: 'Other' },
];

const companySizes = [
  { value: '1-10', label: '1-10 employees' },
  { value: '11-50', label: '11-50 employees' },
  { value: '51-200', label: '51-200 employees' },
  { value: '201-1000', label: '201-1000 employees' },
  { value: '1000+', label: '1000+ employees' },
];

/**
 * Company branding form — PATCH /companies/mine/ with multipart support for
 * logo and banner. Verification status is read-only (set by administrators).
 */
export default function CompanyProfileForm({ profile, onSubmit, loading = false }) {
  const [logoFile, setLogoFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(profile?.logo || '');
  const [bannerPreview, setBannerPreview] = useState(profile?.banner_image || '');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(companyProfileSchema),
    defaultValues: {
      companyName: profile?.name || '',
      companyEmail: profile?.contact_email || '',
      phone: profile?.contact_phone || '',
      website: profile?.website || '',
      industry: profile?.industry || '',
      companySize: profile?.company_size || '',
      foundedYear: profile?.founded_year || '',
      description: profile?.description || '',
      headquarters: profile?.headquarters || '',
    },
  });

  const onLogoPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const onBannerPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const submit = (data) => {
    const fd = new FormData();
    fd.append('name', data.companyName || '');
    if (data.companyEmail) fd.append('contact_email', data.companyEmail);
    if (data.phone) fd.append('contact_phone', data.phone);
    if (data.website) fd.append('website', data.website);
    if (data.industry) fd.append('industry', data.industry);
    if (data.companySize) fd.append('company_size', data.companySize);
    if (data.foundedYear) fd.append('founded_year', String(data.foundedYear));
    if (data.description) fd.append('description', data.description);
    if (data.headquarters) fd.append('headquarters', data.headquarters);
    if (logoFile) fd.append('logo', logoFile);
    if (bannerFile) fd.append('banner_image', bannerFile);
    onSubmit(fd);
  };

  const verified = profile?.verification_status === 'verified';

  return (
    <Box component="form" onSubmit={handleSubmit(submit)} noValidate>
      {/* Banner */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', mb: 3 }}>
        <Box sx={{ position: 'relative', height: 160, bgcolor: '#13294B' }}>
          {bannerPreview && (
            <Box
              component="img" src={bannerPreview} alt="banner"
              sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}
          <IconButton
            component="label"
            sx={{
              position: 'absolute', bottom: 12, right: 12, bgcolor: 'rgba(255,255,255,0.92)',
              '&:hover': { bgcolor: '#fff' },
            }}
          >
            <PhotoCameraIcon fontSize="small" />
            <input type="file" hidden accept="image/*" onChange={onBannerPick} />
          </IconButton>
        </Box>
        <Box sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Box sx={{ position: 'relative', mt: -6 }}>
            <Avatar
              src={logoPreview || undefined}
              sx={{ width: 88, height: 88, bgcolor: '#D4A944', fontSize: '1.6rem', fontWeight: 800, border: '4px solid #fff' }}
            >
              {(profile?.name || 'C').slice(0, 1).toUpperCase()}
            </Avatar>
            <IconButton
              component="label"
              size="small"
              sx={{ position: 'absolute', right: -6, bottom: -6, bgcolor: '#13294B', color: '#fff', '&:hover': { bgcolor: '#1E3A6E' } }}
            >
              <PhotoCameraIcon sx={{ fontSize: 15 }} />
              <input type="file" hidden accept="image/*" onChange={onLogoPick} />
            </IconButton>
          </Box>
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>{profile?.name || 'Your company'}</Typography>
              {verified ? (
                <Chip size="small" icon={<VerifiedIcon sx={{ fontSize: '15px !important', color: '#1E7A46' }} />} label="Verified" sx={{ bgcolor: '#ECFDF5', color: '#1E7A46', fontWeight: 700 }} />
              ) : (
                <Chip size="small" icon={<HourglassTopIcon sx={{ fontSize: '15px !important' }} />} label="Verification pending" sx={{ bgcolor: '#FEF3C7', color: '#B45309', fontWeight: 600 }} />
              )}
            </Box>
            <Typography variant="body2" color="text.secondary">
              {[profile?.industry, profile?.headquarters].filter(Boolean).join(' · ') || 'Add your industry and head office below'}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {profile?.verification_status === 'pending' && (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          Verified companies get higher candidate trust. Ensure your company details are accurate —
          an administrator reviews the verification.
        </Alert>
      )}

      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2.5 }}>Company details</Typography>
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth label="Company name *" {...register('companyName')} error={!!errors.companyName} helperText={errors.companyName?.message} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth label="Website" placeholder="https://company.in" {...register('website')} error={!!errors.website} helperText={errors.website?.message} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth label="Contact email" {...register('companyEmail')} error={!!errors.companyEmail} helperText={errors.companyEmail?.message} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth label="Contact phone" {...register('phone')} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth select label="Industry" {...register('industry')} defaultValue="">
              <MenuItem value="">Select industry</MenuItem>
              {industries.map((i) => <MenuItem key={i.value} value={i.value}>{i.label}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth select label="Company size" {...register('companySize')} defaultValue="">
              <MenuItem value="">Select size</MenuItem>
              {companySizes.map((s) => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth label="Founded year" type="number" {...register('foundedYear')} />
          </Grid>
          <Grid item xs={12}>
            <TextField fullWidth label="Head office" placeholder="e.g. Bengaluru, Karnataka" {...register('headquarters')} />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth multiline rows={4} label="About the company"
              {...register('description')} error={!!errors.description} helperText={errors.description?.message}
              placeholder="What does your company do? Why should candidates join?"
            />
          </Grid>
        </Grid>
      </Paper>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained" type="submit" disabled={loading}
          startIcon={loading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : null}
          sx={{ minWidth: 180, borderRadius: 3 }}
        >
          Save Company Profile
        </Button>
      </Box>
    </Box>
  );
}
