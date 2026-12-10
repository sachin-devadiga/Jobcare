'use client';
import { useState } from 'react';
import {
  Box, Typography, Paper, Chip, Avatar, IconButton, Tooltip, Badge, Alert,
} from '@mui/material';
import { getInitials, getAvatarColor } from '@/utils/helpers';
import { formatRelativeTime } from '@/utils/formatters';
import { useRouter } from 'next/router';

/**
 * Pipeline Kanban board (Stage 04).
 *
 * Columns map to the real application statuses. Drag & drop uses the native
 * HTML5 API (no new dependencies). Dropping on a column calls
 * onMove(applicationId, newStatus) — the caller validates against the
 * backend's transition rules and shows errors via toasts. Failed moves are
 * reverted locally by the caller refreshing.
 */
const COLUMNS = [
  { key: 'applied', label: 'New', color: '#2563EB' },
  { key: 'under_review', label: 'Reviewed', color: '#3B5BA9' },
  { key: 'shortlisted', label: 'Shortlisted', color: '#A07C1F' },
  { key: 'interview_scheduled', label: 'Interview', color: '#F59E0B' },
  { key: 'selected', label: 'Selected', color: '#0D9488' },
  { key: 'offered', label: 'Offered', color: '#1E6FA8' },
  { key: 'hired', label: 'Hired', color: '#1E7A46' },
];

const FAILED = [
  { key: 'rejected', label: 'Rejected', color: '#DC2626' },
  { key: 'withdrawn', label: 'Withdrawn', color: '#6B7280' },
];

export default function KanbanBoard({ applications = [], onMove, allowedTargets = null }) {
  const [dragId, setDragId] = useState(null);
  const [overCol, setOverCol] = useState(null);
  const router = useRouter();

  const byStatus = {};
  COLUMNS.forEach((c) => { byStatus[c.key] = []; });
  FAILED.forEach((c) => { byStatus[c.key] = []; });
  applications.forEach((a) => {
    if (byStatus[a.status]) byStatus[a.status].push(a);
  });

  const handleDrop = (status) => {
    setOverCol(null);
    if (!dragId) return;
    const app = applications.find((a) => a.id === dragId);
    setDragId(null);
    if (!app || app.status === status) return;
    onMove?.(app.id, status, app.status);
  };

  return (
    <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 2, alignItems: 'flex-start' }}>
      {COLUMNS.map((col) => {
        const cards = byStatus[col.key];
        return (
          <Paper
            key={col.key}
            onDragOver={(e) => { e.preventDefault(); setOverCol(col.key); }}
            onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
            onDrop={() => handleDrop(col.key)}
            sx={{
              minWidth: 268,
              maxWidth: 268,
              flexShrink: 0,
              p: 1.5,
              borderRadius: 3,
              bgcolor: overCol === col.key ? 'rgba(19,41,75,0.06)' : '#F8FAFC',
              border: '2px dashed',
              borderColor: overCol === col.key ? '#13294B' : 'transparent',
              transition: 'background 0.15s ease',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, px: 0.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: col.color }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{col.label}</Typography>
              </Box>
              <Badge badgeContent={cards.length} sx={{ '& .MuiBadge-badge': { bgcolor: col.color, color: '#fff', fontWeight: 700 } }}>
                <Box sx={{ width: 8 }} />
              </Badge>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minHeight: 80 }}>
              {cards.map((app) => {
                const cand = app.candidate || {};
                const name = cand.name || 'Candidate';
                return (
                  <Box
                    key={app.id}
                    draggable
                    onDragStart={() => setDragId(app.id)}
                    onDragEnd={() => setDragId(null)}
                    onClick={() => router.push(`/employer/applicants/${app.id}`)}
                    sx={{
                      p: 1.5, borderRadius: 2.5, bgcolor: '#fff', boxShadow: '0 1px 3px rgba(19,41,75,0.10)',
                      cursor: 'grab', '&:hover': { boxShadow: '0 3px 10px rgba(19,41,75,0.16)' },
                      ...(dragId === app.id ? { opacity: 0.5 } : {}),
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar sx={{ width: 32, height: 32, fontSize: '0.8rem', bgcolor: getAvatarColor(name) }}>
                        {getInitials(name)}
                      </Avatar>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }} noWrap>
                          {name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                          {app.job_details?.title}
                        </Typography>
                      </Box>
                    </Box>
                    {(cand.city || Number(app.ai_match_score) > 0) && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                        <Typography variant="caption" color="text.secondary">{cand.city || ''}</Typography>
                        {Number(app.ai_match_score) > 0 && (
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#C2932F' }}>
                            {Math.round(Number(app.ai_match_score))}%
                          </Typography>
                        )}
                      </Box>
                    )}
                    <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.5 }}>
                      {formatRelativeTime(app.applied_at || app.created_at)}
                    </Typography>
                  </Box>
                );
              })}
              {cards.length === 0 && (
                <Typography variant="caption" color="text.disabled" sx={{ textAlign: 'center', py: 2, display: 'block' }}>
                  Drop cards here
                </Typography>
              )}
            </Box>
          </Paper>
        );
      })}

      {FAILED.map((col) => {
        const cards = byStatus[col.key];
        if (cards.length === 0) return null;
        return (
          <Paper
            key={col.key}
            onDragOver={(e) => { e.preventDefault(); setOverCol(col.key); }}
            onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
            onDrop={() => handleDrop(col.key)}
            sx={{
              minWidth: 220, flexShrink: 0, p: 1.5, borderRadius: 3,
              bgcolor: overCol === col.key ? 'rgba(220,38,38,0.05)' : '#FBFBFB',
              border: '2px dashed', borderColor: overCol === col.key ? '#DC2626' : 'transparent',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, px: 0.5 }}>
              <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: col.color }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: col.key === 'rejected' ? '#DC2626' : 'text.secondary' }}>
                {col.label}
              </Typography>
              <Chip size="small" label={cards.length} sx={{ ml: 'auto', height: 20, fontWeight: 700 }} />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {cards.map((app) => {
                const cand = app.candidate || {};
                const name = cand.name || 'Candidate';
                return (
                  <Box
                    key={app.id}
                    onClick={() => router.push(`/employer/applicants/${app.id}`)}
                    sx={{ p: 1.2, borderRadius: 2, bgcolor: '#fff', border: '1px solid', borderColor: 'divider', cursor: 'pointer' }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }} noWrap>{name}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                      {app.job_details?.title}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
            <Alert severity="info" sx={{ mt: 1.5, py: 0.5, fontSize: '0.7rem' }}>
              Final state — cards cannot move back into the pipeline.
            </Alert>
          </Paper>
        );
      })}
    </Box>
  );
}
