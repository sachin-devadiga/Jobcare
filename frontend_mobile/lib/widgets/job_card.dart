import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:intl/intl.dart';
import '../models/job_model.dart';
import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';
import '../core/localization.dart';
import '../providers/providers.dart';

/// Premium job card used across home, search, category and saved lists.
/// Works both as a full-width list card and inside a horizontal rail
/// (isFullWidth = false → fixed width rail card).
class JobCard extends ConsumerWidget {
  final JobModel job;
  final VoidCallback? onTap;
  final bool isFullWidth;
  final VoidCallback? onSave;

  const JobCard({
    super.key,
    required this.job,
    this.onTap,
    this.isFullWidth = false,
    this.onSave,
  });

  static String _salaryLabel(JobModel job) {
    if (job.salaryMin == null && job.salaryMax == null) {
      return '₹ --';
    }
    final formatter = NumberFormat('#,##,##0');
    final min = job.salaryMin != null ? formatter.format(job.salaryMin!.round()) : null;
    final max = job.salaryMax != null ? formatter.format(job.salaryMax!.round()) : null;
    if (min != null && max != null) {
      return min == max ? '₹$min' : '₹$min - ₹$max';
    }
    return min != null ? '₹$min+' : 'up to ₹$max';
  }

  static String _companyInitial(String? name) {
    final trimmed = (name ?? '').trim();
    if (trimmed.isEmpty) return 'J';
    return trimmed[0].toUpperCase();
  }

  String _postedLabel(String lang) {
    final age = DateTime.now().difference(job.createdAt);
    if (age.inDays >= 1) return '${age.inDays}d';
    if (age.inHours >= 1) return '${age.inHours}h';
    return '${age.inMinutes.clamp(1, 59)}m';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lang = ref.watch(languageProvider);
    final isUrgent =
        job.isUrgent || job.urgency == JobUrgency.urgent || job.urgency == JobUrgency.immediate;
    final salaryLabel = _salaryLabel(job);

    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: isFullWidth ? null : 280,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppDimens.radiusMd),
          border: Border.all(color: AppColors.grey200),
          boxShadow: AppDimens.shadowSm,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            // --- Urgent strip ---
            if (isUrgent)
              Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: AppColors.errorSurface,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.bolt_rounded, size: 14, color: AppColors.error),
                    const SizedBox(width: 4),
                    Text(
                      lang == 'hi'
                          ? 'तुरंत भर्ती'
                          : lang == 'kn'
                              ? 'ತಕ್ಷಣ ನೇಮಕ'
                              : lang == 'ta'
                                  ? 'அவசர ஆட்சேர்ப்பு'
                                  : lang == 'te'
                                      ? 'తక్షణ నియామకం'
                                      : lang == 'mr'
                                          ? 'तातडीची भरती'
                                          : lang == 'bn'
                                              ? 'তাৎক্ষণিক নিয়োগ'
                                              : 'Urgent Hiring',
                      style: const TextStyle(
                        color: AppColors.error,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            // --- Header row ---
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(AppDimens.radiusSm),
                  ),
                  child: (job.company?.logoUrl ?? '').isNotEmpty
                      ? ClipRRect(
                          borderRadius: BorderRadius.circular(AppDimens.radiusSm),
                          child: CachedNetworkImage(
                            imageUrl: job.company!.logoUrl!,
                            fit: BoxFit.cover,
                            placeholder: (context, url) => const Center(
                              child: SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              ),
                            ),
                            errorWidget: (context, url, error) => Center(
                              child: Text(
                                _companyInitial(job.company?.name),
                                style: const TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.w800,
                                  color: AppColors.primary,
                                ),
                              ),
                            ),
                          ),
                        )
                      : Center(
                          child: Text(
                            _companyInitial(job.company?.name),
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: AppColors.primary,
                            ),
                          ),
                        ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        job.title,
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 15,
                          height: 1.2,
                          color: AppColors.textPrimary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              job.company?.name ??
                                  AppStrings.get('find_jobs', lang),
                              style: const TextStyle(
                                color: AppColors.textSecondary,
                                fontSize: 12.5,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          if (job.company?.isVerified == true) ...[
                            const SizedBox(width: 4),
                            const Icon(Icons.verified_rounded,
                                size: 14, color: AppColors.success),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
                GestureDetector(
                  onTap: onSave,
                  behavior: HitTestBehavior.opaque,
                  child: Padding(
                    padding: const EdgeInsets.all(4),
                    child: Icon(
                      job.isSaved == true
                          ? Icons.bookmark
                          : Icons.bookmark_outline,
                      size: 22,
                      color: job.isSaved == true
                          ? AppColors.gold500
                          : AppColors.textTertiary,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            // --- Salary / location / distance chips ---
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                _Chip(
                  icon: Icons.currency_rupee_rounded,
                  label: salaryLabel,
                  background: AppColors.successSurface,
                  foreground: AppColors.successInk,
                ),
                _Chip(
                  icon: Icons.location_on_outlined,
                  label: job.city?.isNotEmpty == true
                      ? job.city!
                      : (job.location?.isNotEmpty == true
                          ? job.location!
                          : AppStrings.get('location_not_set', lang)),
                ),
                if (job.isRemote)
                  _Chip(
                    icon: Icons.home_outlined,
                    label: lang == 'hi'
                        ? 'घर से काम'
                        : lang == 'kn'
                            ? 'ಮನೆಯಿಂದ ಕೆಲಸ'
                            : lang == 'ta'
                                ? 'வீட்டிலிருந்து வேலை'
                                : lang == 'te'
                                    ? 'ఇంటి నుండి పని'
                                    : lang == 'mr'
                                        ? 'घरून काम'
                                        : lang == 'bn'
                                            ? 'বাড়ি থেকে কাজ'
                                            : 'WFH',
                    background: AppColors.infoSurface,
                    foreground: AppColors.infoInk,
                  ),
                if (job.distanceKm != null)
                  _Chip(
                    icon: Icons.near_me_outlined,
                    label: '${job.distanceKm!.toStringAsFixed(1)} km',
                  ),
              ],
            ),
            const SizedBox(height: 12),
            // --- Footer row ---
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Flexible(
                  child: Row(
                    key: const ValueKey('footerRow'),
                    children: [
                      if (job.experienceMin != null && job.experienceMin! > 0) ...[
                        const Icon(Icons.work_outline, size: 14, color: AppColors.textTertiary),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            '${job.experienceMin}+ ${AppStrings.get('experience_years', lang).replaceAll('%s', '').trim()}',
                            style: const TextStyle(
                              color: AppColors.textTertiary,
                              fontSize: 11.5,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        const SizedBox(width: 10),
                      ] else ...[
                        Text(
                          AppStrings.get('fresher', lang),
                          style: const TextStyle(
                            color: AppColors.successInk,
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(width: 10),
                      ],
                      Text(
                        _postedLabel(lang),
                        style: const TextStyle(
                          color: AppColors.textTertiary,
                          fontSize: 11.5,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 6),
                Flexible(
                  child: Text(
                    AppStrings.get('view_details', lang),
                    style: const TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                      fontSize: 12.5,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color background;
  final Color foreground;

  const _Chip({
    required this.icon,
    required this.label,
    this.background = AppColors.surface,
    this.foreground = AppColors.textSecondary,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: foreground),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              label,
              style: TextStyle(
                color: foreground,
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}

