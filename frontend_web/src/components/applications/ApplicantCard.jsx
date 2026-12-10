'use client';
import { Box, Card, CardContent, Typography, Avatar, Chip, LinearProgress } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import StatusBadge from '@/components/common/StatusBadge';
import { getInitials, getAvatarColor } from '@/utils/helpers';
import { formatRelativeTime } from '@/utils/formatters';
import { useRouter } from 'next/router';

/**
 * Applicant row card for the real EmployerApplicantSerializer payload:
 *   {id, status, ai_match_score, applied_at,
 *    candidate: {full_name, city, skills, experience_years, profile_completion},
 *    job_details: {id, title, company_name, city}}.
 * Contains NO contact information by design.
 */
export default function ApplicantCard({ applicant, selectable = false, selected = false, onToggleSelect }) {
  const router = useRouter();
  const cand = applicant.candidate || {};
  const jobd = applicant.job_details || {};
  const name = cand.name || 'Candidate';
  const matchScore = Number(applicant.ai_match_score || 0);

  const stop = (e) => { e.stopPropagation(); onToggleSelect?.(applicant.id); };

  return (
    <Card
      sx={{
        borderRadius: 3,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        height: '100%',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
      }}
      onClick={() => router.push(`/employer/applicants/${applicant.id}`)}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          {selectable && (
            <Box onClick={stop} sx={{ pt: 1 }}>
              <input type="checkbox" checked={selected} readOnly style={{ width: 18, height: 18 }} />
            </Box>
          )}
          <Avatar
            sx={{ width: 48, height: 48, bgcolor: getAvatarColor(name), fontWeight: 600, fontSize: '1rem' }}
          >
            {getInitials(name)}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.25, gap: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                {name}
              </Typography>
              <StatusBadge status={applicant.status} size="small" />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }} noWrap>
              {jobd.title} · {jobd.company_name}
            </Typography>
            {(cand.city || applicant.city) && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <LocationOnIcon sx={{ fontSize: 14 }} />
                {cand.city || applicant.city}
                {cand.experience_years != null ? ` · ${cand.experience_years} yr exp` : ''}
              </Typography>
            )}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1.5, mb: 1 }}>
          {(cand.skills || []).slice(0, 3).map((skill) => (
            <Chip key={skill} label={skill} size="small" variant="outlined" sx={{ borderRadius: 1.5, fontSize: '0.7rem' }} />
          ))}
          {(cand.skills || []).length > 3 && (
            <Chip label={`+${cand.skills.length - 3}`} size="small" sx={{ borderRadius: 1.5, fontSize: '0.7rem' }} />
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid', borderColor: 'divider', pt: 1.5 }}>
          <Typography variant="caption" color="text.secondary">
            Applied {formatRelativeTime(applicant.applied_at || applicant.created_at)}
          </Typography>
          {matchScore > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 130 }}>
              <LinearProgress
                variant="determinate" value={Math.min(matchScore, 100)}
                sx={{ height: 6, borderRadius: 3, flex: 1, bgcolor: 'rgba(0,0,0,0.06)' }}
              />
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                {Math.round(matchScore)}%
              </Typography>
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
