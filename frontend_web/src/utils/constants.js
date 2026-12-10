export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'JobCare';

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// Real backend roles (authentication.User.Role)
export const ROLES = {
  EMPLOYEE: 'employee',
  EMPLOYER: 'employer',
  ADMIN: 'admin',
};

// Real backend statuses (jobs.Job.Status)
export const JOB_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  CLOSED: 'closed',
  FILLED: 'filled',
};

export const JOB_STATUS_ACTIONS = {
  draft: { label: 'Publish', next: 'active', color: 'primary' },
  active: { label: 'Pause', next: 'paused', color: 'warning' },
  paused: { label: 'Resume', next: 'active', color: 'primary' },
  closed: null,
  filled: null,
};

export const JOB_TYPES = {
  FULL_TIME: 'full_time',
  PART_TIME: 'part_time',
  CONTRACT: 'contract',
  INTERNSHIP: 'internship',
  REMOTE: 'remote',
};

export const SHIFTS = {
  DAY: 'day',
  NIGHT: 'night',
  FLEXIBLE: 'flexible',
};

export const URGENCY = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

// Real backend statuses (applications.Application.Status)
export const APPLICATION_STATUS = {
  APPLIED: 'applied',
  UNDER_REVIEW: 'under_review',
  SHORTLISTED: 'shortlisted',
  INTERVIEW_SCHEDULED: 'interview_scheduled',
  SELECTED: 'selected',
  OFFERED: 'offered',
  HIRED: 'hired',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
};

export const APPLICATION_PIPELINE_STAGES = [
  { key: 'applied', label: 'New', color: '#2563EB' },
  { key: 'under_review', label: 'Reviewed', color: '#7A94B5' },
  { key: 'shortlisted', label: 'Shortlisted', color: '#C2932F' },
  { key: 'interview_scheduled', label: 'Interview', color: '#F59E0B' },
  { key: 'selected', label: 'Selected', color: '#14B8A6' },
  { key: 'offered', label: 'Offered', color: '#2A4D7E' },
  { key: 'hired', label: 'Hired', color: '#1E7A46' },
];

export const TERMINAL_STATUSES = ['rejected', 'withdrawn', 'hired'];

export const INTERVIEW_TYPES = {
  IN_PERSON: 'in_person',
  CALL: 'call',
  VIDEO: 'video',
};

export const AVAILABILITY = {
  IMMEDIATE: 'immediate',
  NOTICE_PERIOD: 'notice_period',
  NOT_AVAILABLE: 'not_available',
};

export const DISCOVERY_AVAILABILITY_LABELS = {
  immediate: 'Available immediately',
  notice_period: 'On notice period',
  not_available: 'Not available',
};

export const SUBSCRIPTION_PLANS = {
  FREE: 'free',
  BASIC: 'basic',
  PROFESSIONAL: 'professional',
  ENTERPRISE: 'enterprise',
};

export const EXPERIENCE_LEVELS = {
  ENTRY: 'entry',
  MID: 'mid',
  SENIOR: 'senior',
  LEAD: 'lead',
  EXECUTIVE: 'executive',
};

export const SALARY_TYPES = {
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
  HOURLY: 'hourly',
};

export const CURRENCIES = {
  INR: 'INR',
};

export const PAYMENT_INTERVALS = {
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
};

export const SKILL_LEVELS = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
  EXPERT: 'expert',
};

export const SIDEBAR_WIDTH = 260;
export const SIDEBAR_COLLAPSED_WIDTH = 72;
export const HEADER_HEIGHT = 72;

export const TOAST_DURATION = 4000;

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  PAGE_SIZES: [10, 25, 50, 100],
};

export const CHART_COLORS = [
  '#13294B',
  '#C2932F',
  '#2A4D7E',
  '#D4A944',
  '#F97316',
  '#EAB308',
  '#1E7A46',
  '#14B8A6',
  '#1E6FA8',
  '#7A94B5',
];

export const CHART_COLOR_MAP = {
  primary: '#13294B',
  secondary: '#C2932F',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#06B6D4',
  pink: '#C2932F',
  orange: '#F97316',
  teal: '#14B8A6',
  blue: '#3B82F6',
};

export const STATS_COLOR_VARIANTS = {
  success: { bg: '#ECFDF5', text: '#059669', icon: '#22C55E' },
  warning: { bg: '#FFFBEB', text: '#D97706', icon: '#F59E0B' },
  danger: { bg: '#FEF2F2', text: '#DC2626', icon: '#EF4444' },
  info: { bg: '#EFF6FF', text: '#2563EB', icon: '#3B82F6' },
  primary: { bg: '#EEF2FF', text: '#0F2240', icon: '#13294B' },
};

export const STATUS_COLORS = {
  // Job status (jobs.Job.Status)
  draft: { bg: '#F3F4F6', text: '#6B7280', label: 'Draft' },
  active: { bg: '#ECFDF5', text: '#059669', label: 'Active' },
  paused: { bg: '#FEF3C7', text: '#D97706', label: 'Paused' },
  closed: { bg: '#FEF2F2', text: '#DC2626', label: 'Closed' },
  filled: { bg: '#EFF6FF', text: '#2563EB', label: 'Filled' },
  // Application status (applications.Application.Status)
  applied: { bg: '#EFF6FF', text: '#2563EB', label: 'New' },
  under_review: { bg: '#EEF2FF', text: '#3B5BA9', label: 'Reviewed' },
  shortlisted: { bg: '#FBF6EA', text: '#A07C1F', label: 'Shortlisted' },
  interview_scheduled: { bg: '#F0FDF4', text: '#16A34A', label: 'Interview Scheduled' },
  selected: { bg: '#F0FDFA', text: '#0D9488', label: 'Selected' },
  offered: { bg: '#ECFDF5', text: '#059669', label: 'Offered' },
  hired: { bg: '#1E7A46', text: '#FFFFFF', label: 'Hired' },
  rejected: { bg: '#FEF2F2', text: '#DC2626', label: 'Rejected' },
  withdrawn: { bg: '#F3F4F6', text: '#6B7280', label: 'Withdrawn' },
};

export const EXPORT_FORMATS = [
  { value: 'xlsx', label: 'Excel (.xlsx)', icon: 'table_chart' },
  { value: 'csv', label: 'CSV (.csv)', icon: 'table_rows' },
  { value: 'pdf', label: 'PDF (.pdf)', icon: 'picture_as_pdf' },
];

export const DATE_RANGE_PRESETS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '1y', label: 'Last year' },
  { value: 'custom', label: 'Custom range' },
];
