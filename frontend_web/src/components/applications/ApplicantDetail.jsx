'use client';
import { useState, useRef } from 'react';
import {
  Box, Grid, Paper, Typography, Avatar, Chip, Button, IconButton, Stack, Divider,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import MicIcon from '@mui/icons-material/Mic';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import SchoolIcon from '@mui/icons-material/School';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { getInitials, getAvatarColor } from '@/utils/helpers';
import { formatDateTime, formatRelativeTime, formatSalaryRange } from '@/utils/formatters';
import { APPLICATION_PIPELINE_STAGES } from '@/utils/constants';
import StatusBadge from '@/components/common/StatusBadge';
import StatusUpdateModal from './StatusUpdateModal';
import InterviewScheduler from './InterviewScheduler';

const STAGE_ORDER = ['applied', 'under_review', 'shortlisted', 'interview_scheduled', 'selected', 'offered', 'hired'];

function Timeline({ status, timestamps }) {
  const idx = STAGE_ORDER.indexOf(status);
  const terminated = ['rejected', 'withdrawn'].includes(status);
  return (
    <Stack direction="row" sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
      {STAGE_ORDER.map((stage, i) => {
        const reached = !terminated && idx >= i;
        const stamp = timestamps?.[stage];
        return (
          <Chip
            key={stage}
            size="small"
            icon={reached ? <CheckCircleIcon sx={{ fontSize: '15px !important' }} /> : undefined}
            label={stamp ? `${STAGE_LABELS[stage]} · ${formatDateTime(stamp)}` : STAGE_LABELS[stage]}
            sx={{
              fontWeight: 600,
              bgcolor: reached ? 'rgba(30,122,70,0.1)' : 'grey.100',
              color: reached ? '#1E7A46' : 'text.secondary',
              ...(stamp ? { fontSize: '0.72rem' } : {}),
            }}
          />
        );
      })}
      {terminated && (
        <Chip
          size="small" icon={<CancelIcon sx={{ fontSize: '15px !important' }} />}
          label={status === 'rejected' ? 'Rejected' : 'Withdrawn'}
          sx={{ fontWeight: 700, bgcolor: status === 'rejected' ? '#FEE2E2' : 'grey.200', color: status === 'rejected' ? '#B91C1C' : 'text.secondary' }}
        />
      )}
    </Stack>
  );
}

const STAGE_LABELS = {
  applied: 'Applied',
  under_review: 'Reviewed',
  shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview',
  selected: 'Selected',
  offered: 'Offer',
  hired: 'Hired',
};

/**
 * Applicant detail (employer view) for the real /applications/{id}/ payload.
 *
 * PRIVACY: candidate email / phone / address are NEVER shown here. The
 * sanctioned channels are the attached resume/voice resume and in-app chat.
 */
export default function ApplicantDetail({
  applicant, onStatusUpdate, onScheduleInterview, onRescheduleInterview,
  onCancelInterview, jobTitle,
}) {
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  const cand = applicant.candidate || {};
  const jobd = applicant.job_details || {};
  const name = cand.name || 'Candidate';
    const matchScore = Math.round(Number(applicant.ai_match_score || 0));

  const timestamps = {
    applied: applicant.applied_at || applicant.created_at,
    under_review: applicant.reviewed_at,
    shortlisted: applicant.shortlisted_at,
    interview_scheduled: applicant.interview_scheduled_at,
    selected: applicant.selected_at,
    offered: applicant.offered_at,
    hired: applicant.joined_date,
  };

  const status = applicant.status;
  const interviewScheduled = status === 'interview_scheduled' && applicant.interview_date;

  const handlePlayVoice = () => {
    if (!audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
    else { audioRef.current.play(); setIsPlaying(true); }
  };

  return (
    <Box>
      {/* Header card */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2.5, flexWrap: 'wrap' }}>
              <Avatar sx={{ width: 64, height: 64, bgcolor: getAvatarColor(name), fontWeight: 700, fontSize: '1.4rem' }}>
                {getInitials(name)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 220 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>{name}</Typography>
                  <StatusBadge status={status} />
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  {cand.city && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><LocationOnIcon sx={{ fontSize: 15 }} />{cand.city}</span>}
                  {cand.experience_years != null && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><WorkOutlineIcon sx={{ fontSize: 15 }} />{cand.experience_years} yrs experience</span>}
                  <span>Applied for <strong>{jobTitle || jobd.title}</strong></span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><ScheduleIcon sx={{ fontSize: 15 }} />{formatRelativeTime(applicant.applied_at || applicant.created_at)}</span>
                </Typography>
                <Timeline status={status} timestamps={timestamps} />
              </Box>
            </Box>

            {interviewScheduled && (
              <Box sx={{ mt: 2.5, p: 2, bgcolor: '#F0FDF4', borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#166534' }}>
                    Interview scheduled
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#166534' }}>
                    {formatDateTime(`${applicant.interview_date}T${applicant.interview_time || '00:00'}`)}
                    {applicant.interview_type ? ` · ${applicant.interview_type.replace(/_/g, ' ')}` : ''}
                    {applicant.interview_location ? ` · ${applicant.interview_location}` : ''}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="outlined" onClick={() => setInterviewModalOpen(true)}>Reschedule</Button>
                  <Button
                    size="small" color="error" variant="outlined"
                    onClick={() => onCancelInterview?.(applicant.id)}
                  >
                    Cancel interview
                  </Button>
                </Stack>
              </Box>
            )}
            {applicant.rejection_reason && status === 'rejected' && (
              <Box sx={{ mt: 2, p: 2, bgcolor: '#FEF2F2', borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#B91C1C' }}>Rejection reason</Typography>
                <Typography variant="body2" sx={{ color: '#B91C1C' }}>{applicant.rejection_reason}</Typography>
              </Box>
            )}
            {applicant.employer_notes && status !== 'rejected' && (
              <Box sx={{ mt: 2, p: 2, bgcolor: '#F8FAFC', borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Your notes</Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{applicant.employer_notes}</Typography>
              </Box>
            )}
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, height: '100%' }}>
              <Stack spacing={1.5}>
                {matchScore > 0 && (
                  <>
                    <Box sx={{ textAlign: 'center', py: 1 }}>
                      <Typography variant="h3" sx={{ fontWeight: 800, color: matchScore >= 70 ? '#1E7A46' : matchScore >= 40 ? '#A07C1F' : 'text.secondary' }}>
                        {matchScore}%
                      </Typography>
                      <Typography variant="caption" color="text.secondary">AI match with this job</Typography>
                    </Box>
                    <Divider />
                  </>
                )}
                <Button fullWidth variant="contained" onClick={() => setStatusModalOpen(true)} disabled={['rejected', 'withdrawn', 'hired'].includes(status)}>
                  Update status
                </Button>
                {!interviewScheduled && ['under_review', 'shortlisted'].includes(status) && (
                  <Button fullWidth variant="outlined" onClick={() => setInterviewModalOpen(true)}>
                    Schedule interview
                  </Button>
                )}
                {(applicant.resume_url || cand.resume_url) && (
                  <Button
                    fullWidth variant="outlined" startIcon={<DownloadIcon />}
                    href={applicant.resume_url || profile.resume_url} target="_blank"
                  >
                    Open resume
                  </Button>
                )}
                <Button fullWidth variant="outlined" startIcon={<ChatBubbleOutlineIcon />} href="/employer/messages">
                  Message in app
                </Button>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Paper>

      {/* Voice resume */}
      {applicant.voice_resume_url && (
        <Paper sx={{ p: 2.5, mb: 3, borderRadius: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{ width: 44, height: 44, borderRadius: '50%', bgcolor: 'rgba(194,147,47,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MicIcon sx={{ color: '#C2932F' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Voice resume</Typography>
            <Typography variant="caption" color="text.secondary">The candidate recorded a spoken introduction — press play.</Typography>
          </Box>
          <IconButton onClick={handlePlayVoice} sx={{ bgcolor: '#13294B', color: '#fff', '&:hover': { bgcolor: '#1E3A6E' } }}>
            {isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
          </IconButton>
          <audio
            ref={audioRef}
            src={applicant.voice_resume_url}
            onEnded={() => setIsPlaying(false)}
            style={{ display: 'none' }}
          />
        </Paper>
      )}

      {/* Candidate snapshot */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Candidate profile</Typography>
            <Grid container spacing={2}>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Expected salary</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {cand.expected_salary ? formatSalaryRange(cand.expected_salary, null, 'INR', 'monthly') : 'Not specified'}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Education</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {(cand.education || []).join(', ') || 'Not specified'}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">State</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {(cand.state ? cand.state : '-')}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Availability</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {cand.availability ? (cand.availability === 'notice_period' ? 'On notice period' : cand.availability === 'not_available' ? 'Not available' : 'Available immediately') : 'Not specified'}
                </Typography>
              </Grid>
            </Grid>
            {(cand.skills || []).length > 0 && (
              <>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 2.5, mb: 1 }}>Skills</Typography>
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                  {cand.skills.map((skill) => (
                    <Chip key={skill} label={skill} size="small" variant="outlined" sx={{ borderRadius: 1.5 }} />
                  ))}
                </Box>
              </>
            )}
            {applicant.cover_letter && (
              <>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 2.5, mb: 1 }}>Cover note</Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{applicant.cover_letter}</Typography>
              </>
            )}
          </Paper>
        </Grid>
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Application</Typography>
            <Stack spacing={1.5}>
              <Row label="Applied for" value={`${jobd.title || jobTitle || '-'}`} />
              <Row label="Company" value={jobd.company_name || '-'} />
              <Row label="Job location" value={jobd.city || '-'} />
              <Row label="Job salary" value={formatSalaryRange(jobd.salary_min, jobd.salary_max, 'INR', jobd.salary_type)} />
              <Row label="Applied on" value={formatDateTime(applicant.applied_at || applicant.created_at)} />
              <Row label="Last updated" value={formatDateTime(applicant.updated_at)} />
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <StatusUpdateModal
        open={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        currentStatus={status}
        onSubmit={(st, notes, reason) => onStatusUpdate?.(applicant.id, st, notes, reason ? { rejection_reason: reason } : {})}
      />
      <InterviewScheduler
        open={interviewModalOpen}
        onClose={() => setInterviewModalOpen(false)}
        initial={applicant}
        mode={interviewScheduled ? 'reschedule' : 'schedule'}
        onSubmit={(data) => (interviewScheduled
          ? onRescheduleInterview?.(applicant.id, data)
          : onScheduleInterview?.(applicant.id, data))}
      />
    </Box>
  );
}

function Row({ label, value }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, textAlign: 'right' }}>{value}</Typography>
    </Box>
  );
}
