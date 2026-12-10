import * as yup from 'yup';

export const loginSchema = yup.object().shape({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Min 6 characters').required('Password is required'),
});

export const signupSchema = yup.object().shape({
  name: yup.string().required('Full name is required').min(2, 'Min 2 characters'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(8, 'Min 8 characters').required('Password is required'),
  confirmPassword: yup.string().oneOf([yup.ref('password')], 'Passwords must match').required('Please confirm password'),
  phone: yup.string().matches(/^\+?[\d\s-]{7,15}$/, 'Invalid phone number'),
});

export const forgotPasswordSchema = yup.object().shape({
  email: yup.string().email('Invalid email').required('Email is required'),
});

export const resetPasswordSchema = yup.object().shape({
  password: yup.string().min(6, 'Min 6 characters').required('Password is required'),
  confirmPassword: yup.string().oneOf([yup.ref('password')], 'Passwords must match'),
});

// Matches the real JobCreateUpdateSerializer fields (backend/jobs/serializers.py)
export const jobSchema = yup.object().shape({
  title: yup.string().required('Job title is required').min(3, 'Min 3 characters'),
  description: yup.string().required('Description is required').min(30, 'Please write at least 30 characters'),
  category: yup.string().nullable().required('Category is required'),
  company: yup.string().required('Company is required'),
  responsibilities: yup.string(),
  requirements: yup.string(),
  benefits: yup.string(),
  skills_required: yup.array().of(yup.string()).min(1, 'At least one skill required'),
  experience_min: yup.number().min(0).max(40).nullable(),
  experience_max: yup.number().min(0).max(40).nullable()
    .test('ge-min', 'Max experience must be ≥ min', function (max) {
      const { experience_min: min } = this.parent;
      if (max == null || min == null) return true;
      return max >= min;
    }),
  salary_min: yup.number().positive('Must be positive').nullable(),
  salary_max: yup.number().positive('Must be positive').nullable()
    .test('ge-min', ' Maximum salary must be ≥ minimum', function (max) {
      const { salary_min: min } = this.parent;
      if (max == null || min == null) return true;
      return max >= min;
    }),
  salary_type: yup.string().oneOf(['monthly', 'yearly', 'hourly']),
  location: yup.string(),
  city: yup.string(),
  state: yup.string(),
  job_type: yup.string().oneOf(['full_time', 'part_time', 'contract', 'internship', 'remote']).required('Job type is required'),
  shift_timing: yup.string().oneOf(['day', 'night', 'flexible']),
  education_required: yup.string(),
  openings: yup.number().min(1).max(1000).default(1),
  urgency: yup.string().oneOf(['high', 'medium', 'low']),
  is_urgent: yup.boolean(),
  is_remote: yup.boolean(),
  status: yup.string().oneOf(['draft', 'active']),
});

export const companyProfileSchema = yup.object().shape({
  companyName: yup.string().required('Company name is required'),
  companyEmail: yup.string().email('Invalid email'),
  phone: yup.string(),
  website: yup.string().url('Invalid URL'),
  industry: yup.string(),
  companySize: yup.string(),
  foundedYear: yup.number().min(1800).max(new Date().getFullYear()),
  description: yup.string().min(50, 'Min 50 characters'),
  mission: yup.string(),
  vision: yup.string(),
  address: yup.string(),
  city: yup.string(),
  state: yup.string(),
  country: yup.string(),
  postalCode: yup.string(),
  socialLinks: yup.object().shape({
    linkedin: yup.string().url('Invalid URL'),
    twitter: yup.string().url('Invalid URL'),
    facebook: yup.string().url('Invalid URL'),
    instagram: yup.string().url('Invalid URL'),
  }),
});

export const applicationFilterSchema = yup.object().shape({
  status: yup.string(),
  search: yup.string(),
  job: yup.string(),
  ordering: yup.string(),
});

export const interviewSchema = yup.object().shape({
  interview_date: yup.string().required('Interview date is required'),
  interview_time: yup.string().required('Interview time is required'),
  interview_location: yup.string(),
  interview_type: yup.string().oneOf(['in_person', 'call', 'video']).required('Interview type is required'),
});
