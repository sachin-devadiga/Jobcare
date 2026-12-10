'use client';
import { useState } from 'react';
import {
  Box, TextField, Button, Grid, Typography, Paper, MenuItem, CircularProgress,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { createCompany } from '@/services/companyService';

const INDUSTRIES = [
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

const SIZES = [
  { value: '1-10', label: '1-10 employees' },
  { value: '11-50', label: '11-50 employees' },
  { value: '51-200', label: '51-200 employees' },
  { value: '201-1000', label: '201-1000 employees' },
  { value: '1000+', label: '1000+ employees' },
];

const createSchema = yup.object().shape({
  name: yup.string().required('Company name is required').min(2),
  description: yup.string(),
  headquarters: yup.string(),
});

/** POST /companies/ — creates the employer's company (backend enforces role). */
export default function CreateCompanyForm({ onCreated }) {
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(createSchema),
    defaultValues: { name: '', description: '', headquarters: '', industry: '', company_size: '' },
  });

  const submit = async (data) => {
    setLoading(true);
    setServerError('');
    try {
      const payload = {
        name: data.name,
        description: data.description || '',
        headquarters: data.headquarters || '',
      };
      if (data.industry) payload.industry = data.industry;
      if (data.company_size) payload.company_size = data.company_size;
      const res = await createCompany(payload);
      onCreated?.(res.data || res);
    } catch (err) {
      const errs = err.data?.errors || {};
      const first = Object.values(errs)[0];
      setServerError(Array.isArray(first) ? first[0] : (err.message || 'Could not create company'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit(submit)} noValidate>
      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2.5 }}>Create your company profile</Typography>
        {serverError && <Box sx={{ mb: 2 }}><Typography variant="body2" color="error">{serverError}</Typography></Box>}
        <Grid container spacing={2.5}>
          <Grid item xs={12}>
            <TextField fullWidth label="Company name *" {...register('name')} error={!!errors.name} helperText={errors.name?.message} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth select label="Industry" {...register('industry')} defaultValue="">
              <MenuItem value="">Select industry</MenuItem>
              {INDUSTRIES.map((i) => <MenuItem key={i.value} value={i.value}>{i.label}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth select label="Company size" {...register('company_size')} defaultValue="">
              <MenuItem value="">Select size</MenuItem>
              {SIZES.map((s) => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12}>
            <TextField fullWidth label="Head office" placeholder="e.g. Bengaluru, Karnataka" {...register('headquarters')} />
          </Grid>
          <Grid item xs={12}>
            <TextField fullWidth multiline rows={3} label="What does your company do?" {...register('description')} />
          </Grid>
        </Grid>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
          <Button variant="contained" type="submit" disabled={loading} sx={{ minWidth: 180, borderRadius: 3 }}>
            {loading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : 'Create Company'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
