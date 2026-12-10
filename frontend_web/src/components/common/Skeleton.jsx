'use client';
import { Box, Card, Skeleton as MuiSkeleton } from '@mui/material';

/**
 * Loading skeleton primitives. Compose these to mirror the layout being
 * loaded instead of showing a bare spinner.
 */

export function SkeletonText({ lines = 3, width = '100%' }) {
  return (
    <Box sx={{ width }}>
      {Array.from({ length: lines }).map((_, i) => (
        <MuiSkeleton
          key={i}
          height={14}
          width={i === lines - 1 ? '60%' : '100%'}
          sx={{ mb: 1 }}
        />
      ))}
    </Box>
  );
}

export function SkeletonCard({ height = 140 }) {
  return (
    <Card sx={{ p: 2, mb: 2 }}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
        <MuiSkeleton variant="rounded" width={48} height={48} />
        <Box sx={{ flex: 1 }}>
          <MuiSkeleton height={18} width="55%" sx={{ mb: 1 }} />
          <MuiSkeleton height={12} width="35%" />
        </Box>
      </Box>
      <MuiSkeleton variant="rounded" height={height} />
    </Card>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        {Array.from({ length: cols }).map((_, i) => (
          <MuiSkeleton key={i} height={16} sx={{ flex: 1 }} />
        ))}
      </Box>
      {Array.from({ length: rows }).map((_, r) => (
        <Box key={r} sx={{ display: 'flex', gap: 2, mb: 1.5 }}>
          {Array.from({ length: cols }).map((_, c) => (
            <MuiSkeleton key={c} height={36} sx={{ flex: 1 }} />
          ))}
        </Box>
      ))}
    </Box>
  );
}

export default function Skeleton({ variant = 'rectangular', ...props }) {
  return <MuiSkeleton variant={variant} {...props} />;
}
