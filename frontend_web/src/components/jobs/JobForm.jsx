'use client';
import { useState, useEffect } from 'react';
import {
  Box, TextField, Button, Grid, Typography, Paper, MenuItem, Chip,
  Autocomplete, FormControlLabel, Switch, CircularProgress, Divider, InputAdornment, Alert,
} from '@mui/material';
import WorkIcon from '@mui/icons-material/Work';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { jobSchema } from '@/utils/validators';
import { JOB_TYPES, SHIFTS, URGENCY } from '@/utils/constants';
import * as jobService from '@/services/jobService';

// Skills that match India's blue/grey-collar reality (Stage 04)
const commonSkills = [
  'Electrician', 'Plumbing', 'Welding', 'Carpentry', 'Painting',
  'Mason', 'Fitter', 'Machine Operator', 'CNC Operator', 'Wiring',
  'Delivery', 'Driving (LMV)', 'Driving (HMV)', 'Bike Riding',
  'Cook', 'Housekeeping', 'Security Guard', 'Waiter', 'Baker',
  'Packing', 'Loading/Unloading', 'Warehouse', 'Forklift',
  'Data Entry', 'BPO', 'Telecaller', 'Sales', 'Field Sales',
  'Retail Sales', 'Cashier', 'Billing', 'Beauty & Wellness',
  'Tailoring', 'Mechanic', 'AC Repair', 'Mobile Repair', 'Computer Repair',
  'Nursing', 'Patient Care', 'Pharmacy', 'Lab Assistant',
  'Office Assistant', 'Reception', 'Accounting (Tally)', 'MS Excel', 'Tally ERP',
];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu',
  'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const EDUCATION_OPTIONS = [
  'Any', '10th Pass', '12th Pass', 'ITI / Diploma', 'Graduate', 'Post Graduate',
];

const BENEFIT_CHIPS = [
  'PF / ESI', 'Free Food', 'Accommodation', 'Overtime Pay', 'Bonus',
  'Transport', 'Health Insurance', 'Paid Leave', 'Uniform', 'Incentives',
];

export default function JobForm({ job, onSubmit, loading = false, onSaveDraft, companyId }) {
  const [skills, setSkills] = useState(job?.skills_required || []);
  const [benefits, setBenefits] = useState(job?.benefits || []);
  const [categories, setCategories] = useState([]);
  const isEditing = !!job;

  useEffect(() => {
    let mounted = true;
    jobService.getCategories().then((res) => {
      if (mounted) setCategories(res?.data?.results || res?.data || []);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    setValue,
    watch,
    getValues,
  } = useForm({
    resolver: yupResolver(jobSchema),
    defaultValues: {
      company: job?.company || companyId || '',
      title: job?.title || '',
      category: job?.category || '',
      description: job?.description || '',
      responsibilities: (job?.responsibilities || []).join('\n'),
      requirements: (job?.requirements || []).join('\n'),
      benefits: (job?.benefits || []).join(', '),
      skills_required: job?.skills_required || [],
      experience_min: job?.experience_min ?? 0,
      experience_max: job?.experience_max ?? 0,
      salary_min: job?.salary_min ?? '',
      salary_max: job?.salary_max ?? '',
      salary_type: job?.salary_type || 'monthly',
      location: job?.location || '',
      city: job?.city || '',
      state: job?.state || '',
      job_type: job?.job_type || 'full_time',
      shift_timing: job?.shift_timing || 'day',
      education_required: (Array.isArray(job?.education_required) ? job.education_required.join(', ') : job?.education_required) || '',
      openings: job?.openings || 1,
      urgency: job?.urgency || 'medium',
      is_urgent: job?.is_urgent || false,
      is_remote: job?.is_remote || false,
      status: job?.status || 'active',
    },
  });

  useEffect(() => {
    if (companyId && !getValues('company')) setValue('company', companyId);
  }, [companyId, getValues, setValue]);

  const toPayload = () => {
    const v = getValues();
    return {
      company: v.company,
      title: v.title,
      category: v.category || null,
      description: v.description,
      responsibilities: String(v.responsibilities || '').split('\n').map((s) => s.trim()).filter(Boolean),
      requirements: String(v.requirements || '').split('\n').map((s) => s.trim()).filter(Boolean),
      benefits: benefits,
      skills_required: skills,
      experience_min: Number(v.experience_min) || 0,
      experience_max: Number(v.experience_max) || 0,
      salary_min: v.salary_min === '' ? null : Number(v.salary_min),
      salary_max: v.salary_max === '' ? null : Number(v.salary_max),
      salary_type: v.salary_type,
      location: v.location,
      city: v.city,
      state: v.state,
      job_type: v.job_type,
      shift_timing: v.shift_timing,
      education_required: String(v.education_required || '').split(',').map((s) => s.trim()).filter(Boolean),
      openings: Number(v.openings) || 1,
      urgency: v.urgency,
      is_urgent: v.is_urgent,
      is_remote: v.is_remote,
    };
  };

  const handleFormSubmit = () => {
    if (onSubmit) onSubmit({ ...toPayload(), status: 'active' });
  };

  const handleSaveAsDraft = () => {
    if (onSaveDraft) onSaveDraft({ ...toPayload(), status: 'draft' });
  };

  const sectionTitle = { mb: 2.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 };

  return (
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit)} noValidate>
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={sectionTitle}>Job Basics</Typography>
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={8}>
            <TextField
              fullWidth label="Job Title *"
              placeholder="e.g. Delivery Driver, Electrician, Retail Sales Executive"
              {...register('title')}
              error={!!errors.title} helperText={errors.title?.message}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth select label="Category *"
              {...register('category')}
              error={!!errors.category} helperText={errors.category?.message}
            >
              <MenuItem value="">Select category</MenuItem>
              {categories.map((cat) => (
                <MenuItem key={cat.id} value={cat.id}>{cat.name}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth select label="Job Type *" {...register('job_type')}>
              {Object.entries(JOB_TYPES).map(([key, val]) => (
                <MenuItem key={key} value={val}>{val.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth select label="Shift" {...register('shift_timing')}>
              {Object.entries(SHIFTS).map(([key, val]) => (
                <MenuItem key={key} value={val}>{val.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth select label="Urgency" {...register('urgency')}>
              {Object.entries(URGENCY).map(([key, val]) => (
                <MenuItem key={key} value={val}>{val.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth multiline rows={5} label="Job Description *"
              {...register('description')}
              error={!!errors.description} helperText={errors.description?.message}
              placeholder="Describe the day-to-day work, whom the candidate will report to, and what a good day looks like…"
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={sectionTitle}>Salary (₹, monthly unless changed)</Typography>
        <Grid container spacing={2.5} alignItems="flex-start">
          <Grid item xs={6} sm={3}>
            <TextField
              fullWidth label="Minimum" type="number"
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
              {...register('salary_min')} error={!!errors.salary_min} helperText={errors.salary_min?.message}
            />
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField
              fullWidth label="Maximum" type="number"
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
              {...register('salary_max')} error={!!errors.salary_max} helperText={errors.salary_max?.message}
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <TextField fullWidth select label="Paid" {...register('salary_type')}>
              <MenuItem value="monthly">Per Month</MenuItem>
              <MenuItem value="yearly">Per Year</MenuItem>
              <MenuItem value="hourly">Per Hour</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={3}>
            <TextField
              fullWidth label="Openings" type="number"
              {...register('openings')} error={!!errors.openings} helperText={errors.openings?.message}
              inputProps={{ min: 1 }}
            />
          </Grid>
          <Grid item xs={12}>
            <Divider />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={<Switch checked={!!watch('is_urgent')} {...register('is_urgent')} />}
              label="Urgently hiring (shows an Urgent badge to candidates)"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={<Switch checked={!!watch('is_remote')} {...register('is_remote')} />}
              label="Work from home available"
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={sectionTitle}>Location & Requirements</Typography>
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth label="Locality / Area"
              placeholder="e.g. Whitefield, Andheri East"
              {...register('location')}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth label="City *" placeholder="e.g. Bengaluru" {...register('city')} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth select label="State" {...register('state')} defaultValue="">
              <MenuItem value="">Select state</MenuItem>
              {INDIAN_STATES.map((st) => <MenuItem key={st} value={st}>{st}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField label="Minimum experience (years)" type="number" fullWidth {...register('experience_min')} error={!!errors.experience_min} helperText={errors.experience_min?.message} inputProps={{ min: 0 }} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField label="Maximum experience (years)" type="number" fullWidth {...register('experience_max')} error={!!errors.experience_max} helperText={errors.experience_max?.message} inputProps={{ min: 0 }} />
          </Grid>
          <Grid item xs={12}>
            <Controller
              name="education_required"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  multiple freeSolo
                  options={EDUCATION_OPTIONS}
                  value={String(field.value || '').split(',').map((s) => s.trim()).filter(Boolean)}
                  onChange={(_, newVal) => field.onChange(newVal.join(', '))}
                  renderTags={(value, tagProps) => value.map((opt, i) => <Chip label={opt} {...tagProps({ index: i })} key={opt} sx={{ borderRadius: 1.5 }} />)}
                  renderInput={(params) => (
                    <TextField {...params} label="Education required" placeholder="Type or pick, e.g. 10th Pass" />
                  )}
                />
              )}
            />
          </Grid>
          <Grid item xs={12}>
            <Controller
              name="skills_required"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  multiple freeSolo
                  options={commonSkills}
                  value={skills}
                  onChange={(_, newVal) => { setSkills(newVal); field.onChange(newVal); }}
                  renderTags={(value, tagProps) => value.map((option, index) => (
                    <Chip label={option} {...tagProps({ index })} key={option} sx={{ borderRadius: 1.5 }} />
                  ))}
                  renderInput={(params) => (
                    <TextField
                      {...params} label="Skills *" placeholder="Type to add skills"
                      error={!!errors.skills_required}
                      helperText={errors.skills_required?.message || 'Candidates search by these skills — add the real ones'}
                    />
                  )}
                />
              )}
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={sectionTitle}>Role Details</Typography>
        <Grid container spacing={2.5}>
          <Grid item xs={12}>
            <TextField
              fullWidth multiline rows={4} label="Key Responsibilities (one per line)"
              {...register('responsibilities')}
              placeholder={'Deliver parcels on assigned routes\nCollect payments (COD)\nReport daily to supervisor'}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth multiline rows={4} label="Requirements (one per line)"
              {...register('requirements')}
              placeholder={'Own two-wheeler with valid licence\nAadhaar + PAN card\nBasic Hindi/Kannada communication'}
            />
          </Grid>
          <Grid item xs={12}>
            <Controller
              name="benefits"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  multiple freeSolo
                  options={BENEFIT_CHIPS}
                  value={benefits}
                  onChange={(_, newVal) => { setBenefits(newVal); field.onChange(newVal); }}
                  renderTags={(value, tagProps) => value.map((option, index) => (
                    <Chip label={option} {...tagProps({ index })} key={option} sx={{ borderRadius: 1.5 }} />
                  ))}
                  renderInput={(params) => <TextField {...params} label="Benefits & perks" placeholder="e.g. PF / ESI, Free Food" />}
                />
              )}
            />
          </Grid>
        </Grid>
      </Paper>

      {Object.keys(errors).length > 0 && Object.keys(errors).some((k) => errors[k]?.message) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Please fix the highlighted fields before publishing.
        </Alert>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {!isEditing && (
            <Button
              variant="outlined" type="button" onClick={handleSaveAsDraft}
              disabled={loading} sx={{ minWidth: 160 }}
            >
              Save as Draft
            </Button>
          )}
        </Box>
        <Button
          variant="contained" type="submit" disabled={loading}
          startIcon={loading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : <WorkIcon />}
          sx={{ minWidth: 200, borderRadius: 3 }}
        >
          {isEditing ? 'Save Changes' : 'Publish Job'}
        </Button>
      </Box>
    </Box>
  );
}
