'use client';
import { useState } from 'react';
import {
  Card, CardContent, Typography, Box, Chip, IconButton, Menu, MenuItem,
  ListItemIcon, Divider, Tooltip,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PublishIcon from '@mui/icons-material/Publish';
import PauseCircleIcon from '@mui/icons-material/PauseCircle';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PeopleIcon from '@mui/icons-material/People';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import StatusBadge from '@/components/common/StatusBadge';
import { formatRelativeTime, formatJobType, formatSalaryRange, formatNumber } from '@/utils/formatters';
import { useRouter } from 'next/router';

/**
 * Employer job card for the real jobs.Job shape:
 *   title, city, job_type, salary_min/max/salary_type, skills_required,
 *   views_count, application_count, is_urgent, is_remote, status.
 * Actions map to POST /jobs/{id}/status-action/ and /jobs/{id}/duplicate/.
 */
export default function JobCard({ job, onEdit, onDelete, onPublish, onPause, onClose, onDuplicate }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const router = useRouter();
  const id = job.id || job._id;

  const menuItems = [
    { label: 'Edit', icon: <EditIcon fontSize="small" />, action: () => onEdit?.(id), show: true },
    { label: 'Publish', icon: <PublishIcon fontSize="small" />, action: () => onPublish?.(id), show: job.status === 'draft' || job.status === 'paused' },
    { label: 'Pause', icon: <PauseCircleIcon fontSize="small" />, action: () => onPause?.(id), show: job.status === 'active' },
    { label: 'Close', icon: <CloseIcon fontSize="small" />, action: () => onClose?.(id), show: job.status === 'active' || job.status === 'paused' },
    { label: 'Duplicate', icon: <ContentCopyIcon fontSize="small" />, action: () => onDuplicate?.(id), show: true },
    { label: 'Delete', icon: <DeleteIcon fontSize="small" />, action: () => onDelete?.(id), show: true, color: 'error.main' },
  ];

  const stats = [
    { icon: <VisibilityIcon sx={{ fontSize: 16 }} />, value: formatNumber(job.views_count ?? job.views ?? 0), label: 'Views' },
    { icon: <PeopleIcon sx={{ fontSize: 16 }} />, value: formatNumber(job.application_count ?? job.applications ?? 0), label: 'Applications' },
  ];

  return (
    <Card
      sx={{
        borderRadius: 3,
        transition: 'all 0.2s ease',
        cursor: 'pointer',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
      }}
      onClick={() => router.push(`/employer/jobs/${id}`)}
    >
      <CardContent sx={{ p: 3, '&:last-child': { pb: 3 }, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1.05rem' }} noWrap>
                {job.title}
              </Typography>
              <StatusBadge status={job.status} />
              {Boolean(job.is_urgent || job.urgency === 'high') && (
                <Chip
                  size="small" icon={<LocalFireDepartmentIcon sx={{ fontSize: '14px !important' }} />}
                  label="Urgent" sx={{ bgcolor: '#FEE2E2', color: '#B91C1C', fontWeight: 700 }}
                />
              )}
              {Boolean(job.is_remote) && (
                <Chip
                  size="small" icon={<HomeWorkIcon sx={{ fontSize: '14px !important' }} />}
                  label="WFH" sx={{ bgcolor: '#E0F2FE', color: '#0369A1', fontWeight: 700 }}
                />
              )}
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              <LocationOnIcon sx={{ fontSize: 16 }} />
              {[job.location, job.city].filter(Boolean).join(', ') || 'Location not set'} · {formatJobType(job.job_type)}
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); setAnchorEl(e.currentTarget); }}
            sx={{ flexShrink: 0 }}
          >
            <MoreVertIcon fontSize="small" />
          </IconButton>
        </Box>

        {(job.salary_min || job.salary_max) && (
          <Typography variant="body2" color="primary" sx={{ fontWeight: 700, mb: 1.5 }}>
            {formatSalaryRange(job.salary_min, job.salary_max, 'INR', job.salary_type)}
          </Typography>
        )}

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
          {(job.skills_required || job.skills || []).slice(0, 4).map((skill) => (
            <Chip key={skill} label={skill} size="small" variant="outlined" sx={{ borderRadius: 1.5, fontSize: '0.75rem' }} />
          ))}
          {(job.skills_required || job.skills || []).length > 4 && (
            <Chip label={`+${(job.skills_required || job.skills).length - 4}`} size="small" sx={{ borderRadius: 1.5, fontSize: '0.75rem' }} />
          )}
        </Box>

        <Box sx={{ mt: 'auto' }}>
          <Divider sx={{ my: 1.5 }} />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              {stats.map((stat, idx) => (
                <Tooltip key={idx} title={stat.label}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ color: 'text.secondary', display: 'flex' }}>{stat.icon}</Box>
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>{stat.value}</Typography>
                  </Box>
                </Tooltip>
              ))}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <CalendarTodayIcon sx={{ fontSize: 14 }} />
              {formatRelativeTime(job.created_at || job.createdAt)}
            </Typography>
          </Box>
        </Box>
      </CardContent>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)} onClick={() => setAnchorEl(null)}>
        {menuItems.filter((m) => m.show).map((item) => (
          <MenuItem
            key={item.label}
            onClick={(e) => { e.stopPropagation(); item.action(); }}
            sx={item.color ? { color: item.color } : {}}
          >
            <ListItemIcon sx={item.color ? { color: item.color } : {}}>{item.icon}</ListItemIcon>
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </Card>
  );
}
