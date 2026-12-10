import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/providers.dart';
import '../providers/application_provider.dart';
import '../providers/job_provider.dart';
import '../models/application_model.dart';
import '../models/job_model.dart';
import '../routes/route_names.dart';
import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';
import '../widgets/empty_state.dart';
import '../widgets/jc_skeleton.dart';
import '../core/localization.dart';

/// Application tracking: full real backend status set
/// (Applied → Under Review → Shortlisted → Interview → Selected → Offered →
///  Hired; Rejected / Withdrawn as terminal states) with a visual pipeline.
class ApplicationsScreen extends ConsumerStatefulWidget {
  const ApplicationsScreen({super.key});

  @override
  ConsumerState<ApplicationsScreen> createState() => _ApplicationsScreenState();
}

/// Status buckets shown as filter chips above the list.
enum _AppliedFilter { all, inProgress, hired, rejected }

class _ApplicationsScreenState extends ConsumerState<ApplicationsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  _AppliedFilter _filter = _AppliedFilter.all;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(applicationProvider.notifier).fetchApplications(refresh: true);
      ref.read(jobProvider.notifier).fetchSavedJobs();
      ref.read(applicationProvider.notifier).fetchInterviews();
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  bool _matchesFilter(ApplicationStatus status, _AppliedFilter filter) {
    switch (filter) {
      case _AppliedFilter.all:
        return true;
      case _AppliedFilter.inProgress:
        return [
          ApplicationStatus.applied,
          ApplicationStatus.underReview,
          ApplicationStatus.shortlisted,
          ApplicationStatus.interviewScheduled,
          ApplicationStatus.selected,
          ApplicationStatus.offered,
        ].contains(status);
      case _AppliedFilter.hired:
        return status == ApplicationStatus.hired;
      case _AppliedFilter.rejected:
        return status == ApplicationStatus.rejected ||
            status == ApplicationStatus.withdrawn;
    }
  }

  String _statusLabel(ApplicationStatus status, String lang) {
    switch (status) {
      case ApplicationStatus.applied:
        return AppStrings.get('status_applied', lang);
      case ApplicationStatus.underReview:
        return AppStrings.get('status_under_review', lang);
      case ApplicationStatus.shortlisted:
        return AppStrings.get('status_shortlisted', lang);
      case ApplicationStatus.interviewScheduled:
        return AppStrings.get('status_interview_scheduled', lang);
      case ApplicationStatus.selected:
        return AppStrings.get('status_selected', lang);
      case ApplicationStatus.offered:
        return AppStrings.get('status_offered', lang);
      case ApplicationStatus.hired:
        return AppStrings.get('status_hired', lang);
      case ApplicationStatus.rejected:
        return AppStrings.get('status_rejected', lang);
      case ApplicationStatus.withdrawn:
        return AppStrings.get('status_withdrawn', lang);
    }
  }

  Color _statusColor(ApplicationStatus status) {
    switch (status) {
      case ApplicationStatus.rejected:
        return AppColors.error;
      case ApplicationStatus.hired:
      case ApplicationStatus.offered:
        return AppColors.success;
      case ApplicationStatus.withdrawn:
        return AppColors.textTertiary;
      default:
        return AppColors.gold600;
    }
  }

  @override
  Widget build(BuildContext context) {
    final appState = ref.watch(applicationProvider);
    final jobState = ref.watch(jobProvider);
    final lang = ref.watch(languageProvider);

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.primary,
        title: Text(
          AppStrings.get('applications_tab', lang),
          style: const TextStyle(
              color: Colors.white, fontWeight: FontWeight.w700, fontSize: 18),
        ),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppColors.gold500,
          indicatorWeight: 3,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          labelStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5),
          tabs: [
            Tab(text: AppStrings.get('applied', lang)),
            Tab(text: AppStrings.get('saved', lang)),
            Tab(text: AppStrings.get('interviews', lang)),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildAppliedTab(appState, lang),
          _buildSavedTab(jobState, lang),
          _buildInterviewsTab(appState, lang),
        ],
      ),
    );
  }

  Widget _buildAppliedTab(ApplicationState state, String lang) {
    if (state.isLoading && state.applications.isEmpty) {
      return ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: 4,
        itemBuilder: (context, index) => const Padding(
          padding: EdgeInsets.only(bottom: 14),
          child: JcSkeletonListTile(),
        ),
      );
    }

    final filtered = state.applications
        .where((a) => _matchesFilter(a.status, _filter))
        .toList();

    return Column(
      children: [
        // Filter chips
        Container(
          height: 48,
          color: Colors.white,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            children: _AppliedFilter.values.map((f) {
              final selected = _filter == f;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text(
                    _filterLabel(f, lang),
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: selected ? Colors.white : AppColors.textSecondary,
                    ),
                  ),
                  selected: selected,
                  onSelected: (_) => setState(() => _filter = f),
                  selectedColor: AppColors.primary,
                  backgroundColor: AppColors.navy50,
                  showCheckmark: false,
                ),
              );
            }).toList(),
          ),
        ),
        Expanded(
          child: filtered.isEmpty
              ? EmptyState(
                  icon: Icons.assignment_outlined,
                  title: AppStrings.get('no_applications', lang),
                  message: AppStrings.get('no_applied_desc', lang),
                )
              : RefreshIndicator(
                  color: AppColors.primary,
                  onRefresh: () async => ref
                      .read(applicationProvider.notifier)
                      .fetchApplications(refresh: true),
                  child: ListView.builder(
                    padding: EdgeInsets.fromLTRB(
                        16, 12, 16, MediaQuery.of(context).padding.bottom + 110),
                    itemCount: filtered.length,
                    itemBuilder: (context, index) => _ApplicationTrackCard(
                      application: filtered[index],
                      statusLabel: _statusLabel(filtered[index].status, lang),
                      statusColor: _statusColor(filtered[index].status),
                      lang: lang,
                      onTap: () => context
                          .push('${RouteNames.jobDetail}/${filtered[index].jobId}'),
                    ),
                  ),
                ),
        ),
      ],
    );
  }

  String _filterLabel(_AppliedFilter filter, String lang) {
    switch (filter) {
      case _AppliedFilter.all:
        return AppStrings.get('all', lang);
      case _AppliedFilter.inProgress:
        return lang == 'hi'
            ? 'जारी है'
            : lang == 'kn'
                ? 'ನಡೆಯುತ್ತಿದೆ'
                : lang == 'ta'
                    ? 'நடந்து வருகிறது'
                    : lang == 'te'
                        ? 'కొనసాగుతోంది'
                        : lang == 'mr'
                            ? 'चालू आहे'
                            : lang == 'bn'
                                ? 'চলছে'
                                : 'In Progress';
      case _AppliedFilter.hired:
        return AppStrings.get('status_hired', lang);
      case _AppliedFilter.rejected:
        return AppStrings.get('status_rejected', lang);
    }
  }

  Widget _buildSavedTab(JobState state, String lang) {
    if (state.isSavedLoading) {
      return ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: 4,
        itemBuilder: (context, index) => const Padding(
          padding: EdgeInsets.only(bottom: 14),
          child: JcSkeletonListTile(),
        ),
      );
    }
    if (state.savedJobs.isEmpty) {
      return EmptyState(
        icon: Icons.bookmark_border_rounded,
        title: AppStrings.get('saved', lang),
        message: AppStrings.get('no_saved_desc', lang),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          16, 12, 16, MediaQuery.of(context).padding.bottom + 110),
      itemCount: state.savedJobs.length,
      itemBuilder: (context, index) => _SavedJobItem(
        job: state.savedJobs[index],
        onTap: () =>
            context.push('${RouteNames.jobDetail}/${state.savedJobs[index].id}'),
        onUnsave: () => ref
            .read(jobProvider.notifier)
            .toggleSaveJob(state.savedJobs[index].id),
      ),
    );
  }

  Widget _buildInterviewsTab(ApplicationState state, String lang) {
    if (state.isLoading && state.interviews.isEmpty) {
      return ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: 3,
        itemBuilder: (context, index) => const Padding(
          padding: EdgeInsets.only(bottom: 14),
          child: JcSkeletonListTile(),
        ),
      );
    }
    if (state.interviews.isEmpty) {
      return EmptyState(
        icon: Icons.calendar_today_rounded,
        title: AppStrings.get('interviews', lang),
        message: AppStrings.get('no_interviews_desc', lang),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          16, 12, 16, MediaQuery.of(context).padding.bottom + 110),
      itemCount: state.interviews.length,
      itemBuilder: (context, index) =>
          _InterviewItem(application: state.interviews[index], lang: lang),
    );
  }
}

/// Vertical pipeline tracker: shows every stage up to the current one as
/// filled dots connected by a line, pending stages as hollow dots, and the
/// terminal status (hired/rejected/withdrawn) as a highlighted banner.
class _ApplicationTrackCard extends StatelessWidget {
  final ApplicationModel application;
  final String statusLabel;
  final Color statusColor;
  final String lang;
  final VoidCallback onTap;

  const _ApplicationTrackCard({
    required this.application,
    required this.statusLabel,
    required this.statusColor,
    required this.lang,
    required this.onTap,
  });

  static const List<ApplicationStatus> _pipeline = [
    ApplicationStatus.applied,
    ApplicationStatus.underReview,
    ApplicationStatus.shortlisted,
    ApplicationStatus.interviewScheduled,
    ApplicationStatus.offered,
    ApplicationStatus.hired,
  ];

  bool _isTerminalRejected() =>
      application.status == ApplicationStatus.rejected ||
      application.status == ApplicationStatus.withdrawn;

  /// Index of the stage to show as active on the 6-step pipeline.
  int get _activeIndex {
    if (application.status == ApplicationStatus.rejected ||
        application.status == ApplicationStatus.withdrawn) {
      // Show progress up to the last known stage before rejection
      final dateChecks = <int, DateTime?>{
        0: application.appliedAt,
        1: application.reviewedAt,
        2: application.shortlistedAt,
        3: application.interviewedAt,
        4: application.offeredAt,
      };
      var best = 0;
      dateChecks.forEach((stage, date) {
        if (date != null && stage >= best) best = stage;
      });
      return best;
    }
    if (application.status == ApplicationStatus.selected) {
      return 4; // between interview and offer
    }
    final index = _pipeline.indexOf(application.status);
    return index >= 0 ? index : 0;
  }

  String _stageLabel(int stage) {
    switch (_pipeline[stage]) {
      case ApplicationStatus.applied:
        return AppStrings.get('status_applied', lang);
      case ApplicationStatus.underReview:
        return AppStrings.get('status_under_review', lang);
      case ApplicationStatus.shortlisted:
        return AppStrings.get('status_shortlisted', lang);
      case ApplicationStatus.interviewScheduled:
        return AppStrings.get('status_interview_scheduled', lang);
      case ApplicationStatus.offered:
        return AppStrings.get('status_offered', lang);
      case ApplicationStatus.hired:
        return AppStrings.get('status_hired', lang);
      default:
        return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    final job = application.job;

    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppDimens.radiusMd),
          boxShadow: AppDimens.shadowSm,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        job?.title ?? AppStrings.get('find_jobs', lang),
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 14.5,
                          color: AppColors.textPrimary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 2),
                      Text(
                        job?.company?.name ?? '',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: statusColor.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    statusLabel,
                    style: TextStyle(
                      color: statusColor,
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            // Terminal rejected/withdrawn banner instead of the full pipeline
            if (_isTerminalRejected())
              Container(
                width: double.infinity,
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: application.status == ApplicationStatus.rejected
                      ? AppColors.errorSurface
                      : AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  children: [
                    Icon(
                      application.status == ApplicationStatus.rejected
                          ? Icons.cancel_outlined
                          : Icons.remove_circle_outline,
                      size: 16,
                      color: application.status == ApplicationStatus.rejected
                          ? AppColors.error
                          : AppColors.textTertiary,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        application.status == ApplicationStatus.rejected
                            ? (application.rejectionReason?.isNotEmpty == true
                                ? application.rejectionReason!
                                : AppStrings.get('status_rejected', lang))
                            : AppStrings.get('status_withdrawn', lang),
                        style: TextStyle(
                          fontSize: 12.5,
                          color: application.status == ApplicationStatus.rejected
                              ? AppColors.errorInk
                              : AppColors.textTertiary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              )
            else
              _buildPipeline(),
          ],
        ),
      ),
    );
  }

  Widget _buildPipeline() {
    return SizedBox(
      height: 64,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (var stage = 0; stage < _pipeline.length; stage++) ...[
            Expanded(
              child: Column(
                children: [
                  Row(
                    children: [
                      _stageDot(stage),
                      if (stage < _pipeline.length - 1)
                        Expanded(
                          child: Container(
                            height: 2,
                            color: stage < _activeIndex
                                ? AppColors.success
                                : AppColors.grey200,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    _stageLabel(stage),
                    style: TextStyle(
                      fontSize: 9.5,
                      height: 1.2,
                      fontWeight: stage == _activeIndex
                          ? FontWeight.w800
                          : FontWeight.w500,
                      color: stage < _activeIndex
                          ? AppColors.successInk
                          : stage == _activeIndex
                              ? AppColors.goldInk
                              : AppColors.textTertiary,
                    ),
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _stageDot(int stage) {
    final done = stage < _activeIndex;
    final active = stage == _activeIndex;
    return Container(
      width: 18,
      height: 18,
      decoration: BoxDecoration(
        color: active
            ? AppColors.gold500
            : done
                ? AppColors.success
                : Colors.white,
        shape: BoxShape.circle,
        border: Border.all(
          color: active
              ? AppColors.gold500
              : done
                  ? AppColors.success
                  : AppColors.grey200,
          width: 2,
        ),
      ),
      child: done
          ? const Icon(Icons.check_rounded,
              size: 12, color: Colors.white)
          : null,
    );
  }
}

class _SavedJobItem extends StatelessWidget {
  final JobModel job;
  final VoidCallback onTap;
  final VoidCallback onUnsave;

  const _SavedJobItem({
    required this.job,
    required this.onTap,
    required this.onUnsave,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppDimens.radiusMd),
          boxShadow: AppDimens.shadowSm,
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    job.title,
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 14.5,
                      color: AppColors.textPrimary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${job.company?.name ?? ''} · ${job.city ?? ''}',
                    style: const TextStyle(
                        fontSize: 12, color: AppColors.textSecondary),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  if (job.salaryMin != null || job.salaryMax != null) ...[
                    const SizedBox(height: 4),
                    Text(
                      '₹${(job.salaryMin ?? job.salaryMax ?? 0).round()}',
                      style: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.successInk,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            IconButton(
              icon: const Icon(Icons.bookmark, color: AppColors.gold600),
              onPressed: onUnsave,
            ),
          ],
        ),
      ),
    );
  }
}

class _InterviewItem extends StatelessWidget {
  final ApplicationModel application;
  final String lang;

  const _InterviewItem({required this.application, required this.lang});

  @override
  Widget build(BuildContext context) {
    final interview = application.interview;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppDimens.radiusMd),
        border: Border.all(color: AppColors.successSurface),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppColors.successSurface,
              borderRadius: BorderRadius.circular(AppDimens.radiusSm),
            ),
            child: const Icon(Icons.event_rounded,
                color: AppColors.success, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${AppStrings.get('interview_for', lang)} ${application.job?.title ?? ''}',
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 13.5,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                Text(
                  interview?.scheduledAt?.split('T').first ?? '',
                  style: const TextStyle(
                      fontSize: 12, color: AppColors.textSecondary),
                ),
              ],
            ),
          ),
          if (interview?.meetingLink?.isNotEmpty == true)
            TextButton(
              onPressed: () {},
              child: Text(AppStrings.get('join_link', lang)),
            ),
        ],
      ),
    );
  }
}
