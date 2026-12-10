import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import 'package:intl/intl.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../providers/providers.dart';
import '../routes/route_names.dart';
import '../models/job_model.dart';
import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';
import '../widgets/voice_ring.dart';
import '../core/localization.dart';

class JobDetailScreen extends ConsumerStatefulWidget {
  final String jobId;
  const JobDetailScreen({super.key, required this.jobId});

  @override
  ConsumerState<JobDetailScreen> createState() => _JobDetailScreenState();
}

class _JobDetailScreenState extends ConsumerState<JobDetailScreen> {
  bool _isVetting = false;
  bool _isSubmitting = false;
  int _vettingStep = 0;
  final List<String> _voiceAnswers = [];

  List<String> _getQuestions(String lang) {
    return [
      AppStrings.get('vetting_q1', lang),
      AppStrings.get('vetting_q2', lang),
      AppStrings.get('vetting_q3', lang),
    ];
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final notifier = ref.read(jobProvider.notifier);
      notifier.fetchSavedJobs();
      await notifier.fetchJobDetail(widget.jobId);
      final job = ref.read(jobProvider).selectedJob;
      if (job != null && job.id == widget.jobId) {
        await notifier.viewJob(job);
      }
    });
  }

  Future<void> _nextStep(List<String> questions) async {
    _voiceAnswers.add("Recorded Answer for Step $_vettingStep");

    if (_vettingStep < questions.length - 1) {
      setState(() => _vettingStep++);
    } else {
      await _submitApplication();
    }
  }

  Future<void> _submitApplication() async {
    setState(() {
      _isVetting = false;
      _isSubmitting = true;
    });

    try {
      // API call to save the application with voice answers
      await ref.read(applicationProvider.notifier).apply(
        jobId: widget.jobId,
      );
      if (mounted) _showSuccessDialog();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(AppStrings.get('retry',
                ref.read(languageProvider))),
            backgroundColor: AppColors.error,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _showSuccessDialog() {
    final lang = ref.read(languageProvider);
    showDialog(
      context: context,
      builder: (dialogContext) => Dialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimens.radiusXl),
        ),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: const BoxDecoration(
                  color: AppColors.successSurface,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.check_rounded,
                    size: 40, color: AppColors.success),
              ),
              const SizedBox(height: 16),
              Text(
                AppStrings.get('applied_success', lang),
                textAlign: TextAlign.center,
                style: const TextStyle(
                    fontSize: 16, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                height: 46,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(AppDimens.radiusLg),
                    ),
                  ),
                  onPressed: () {
                    Navigator.of(dialogContext).pop();
                    context.go(RouteNames.applications);
                  },
                  child: Text(
                    AppStrings.get('applications_tab', lang),
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _shareJob() {
    final state = ref.read(jobProvider);
    final job = state.selectedJob;
    final lang = ref.read(languageProvider);
    if (job == null) return;
    Share.share(
      '${job.title} — ${job.company?.name ?? ''} '
      '${job.city?.isNotEmpty == true ? '(${job.city})' : ''} '
      '${JobCardSalary.of(job)}\n\n'
      '${AppStrings.get('welcome_title', lang)} — JobCare',
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(jobProvider);
    final lang = ref.watch(languageProvider);
    final job = state.selectedJob;
    final questions = _getQuestions(lang);

    if (job == null) {
      return const Scaffold(
        backgroundColor: AppColors.backgroundLight,
        body: Center(child: CircularProgressIndicator(color: AppColors.primary)),
      );
    }

    final isUrgent = job.isUrgent ||
        job.urgency == JobUrgency.urgent ||
        job.urgency == JobUrgency.immediate;

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.primary,
        elevation: 0,
        centerTitle: false,
        title: Text(
          job.company?.name ?? AppStrings.get('job_details', lang),
          style: const TextStyle(
              color: Colors.white, fontWeight: FontWeight.w700, fontSize: 16),
        ),
        iconTheme: const IconThemeData(color: Colors.white),
        actions: [
          IconButton(
            icon: const Icon(Icons.share_rounded, color: Colors.white),
            onPressed: _shareJob,
          ),
        ],
      ),
      body: Stack(
        children: [
          RefreshIndicator(
            color: AppColors.primary,
            onRefresh: () async =>
                ref.read(jobProvider.notifier).fetchJobDetail(widget.jobId),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
              children: [
                _buildHeroHeader(job, isUrgent, lang),
                const SizedBox(height: 12),
                _buildQuickFacts(job, lang),
                const SizedBox(height: 12),
                if (job.requiredSkills?.isNotEmpty == true)
                  _buildSection(
                    AppStrings.get('skills', lang),
                    _buildSkillChips(job),
                  ),
                if (job.description?.isNotEmpty == true)
                  _buildSection(
                    AppStrings.get('job_description', lang),
                    Text(
                      job.description!,
                      style: const TextStyle(
                        fontSize: 14.5,
                        height: 1.7,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ),
                if (job.responsibilities?.isNotEmpty == true)
                  _buildSection(
                    lang == 'hi' ? 'जिम्मेदारियां' : (lang == 'kn' ? 'ಜವಾಬ್ದಾರಿಗಳು' : 'Responsibilities'),
                    _buildBullets(job.responsibilities!),
                  ),
                if (job.requirements?.isNotEmpty == true)
                  _buildSection(
                    AppStrings.get('requirements', lang),
                    _buildBullets(job.requirements!),
                  ),
                if (job.benefits?.isNotEmpty == true)
                  _buildSection(
                    AppStrings.get('benefits', lang),
                    _buildBullets(job.benefits!, tinted: true),
                  ),
                if (job.educationRequiredList.isNotEmpty)
                  _buildSection(
                    AppStrings.get('education', lang),
                    _buildBullets(job.educationRequiredList),
                  ),
                _buildCompanyCard(job),
                _buildRelatedJobs(context, job, lang),
              ],
            ),
          ),
          if (_isSubmitting)
            Container(
              color: Colors.black26,
              alignment: Alignment.center,
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(AppDimens.radiusLg),
                ),
                child: const Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(color: AppColors.primary),
                    SizedBox(height: 16),
                    Text('Submitting…'),
                  ],
                ),
              ),
            ),
          if (_isVetting) _buildVettingOverlay(questions, lang),
        ],
      ),
      bottomNavigationBar: (_isVetting || _isSubmitting)
          ? null
          : _buildBottomAction(lang),
    );
  }

  // ---------- Hero ----------

  Widget _buildHeroHeader(dynamic job, bool isUrgent, String lang) {
    final salary = JobCardSalary.of(job);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppDimens.radiusLg),
        boxShadow: AppDimens.shadowSm,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 54,
                height: 54,
                decoration: BoxDecoration(
                  color: AppColors.navy50,
                  borderRadius: BorderRadius.circular(AppDimens.radiusSm),
                ),
                child: job.company?.logoUrl != null
                    ? ClipRRect(
                        borderRadius: BorderRadius.circular(AppDimens.radiusSm),
                        child: CachedNetworkImage(
                          imageUrl: job.company!.logoUrl!,
                          fit: BoxFit.cover,
                        ),
                      )
                    : Center(
                        child: Text(
                          (job.company?.name ?? 'J').isNotEmpty
                              ? job.company!.name[0].toUpperCase()
                              : 'J',
                          style: const TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      job.title,
                      style: const TextStyle(
                        fontSize: 19,
                        fontWeight: FontWeight.w800,
                        height: 1.25,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            job.company?.name ?? '',
                            style: const TextStyle(
                              fontSize: 13,
                              color: AppColors.textSecondary,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (job.company?.isVerified == true) ...[
                          const SizedBox(width: 4),
                          const Icon(Icons.verified_rounded,
                              size: 15, color: AppColors.success),
                          Text(
                            ' ${AppStrings.get('verified_company', lang)}',
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppColors.successInk,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      salary,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: AppColors.successInk,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      job.city?.isNotEmpty == true
                          ? '${job.city}${job.distanceKm != null ? ' · ${job.distanceKm!.toStringAsFixed(1)} km' : ''}'
                          : (job.location ?? ''),
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              if (isUrgent)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: AppColors.errorSurface,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.bolt_rounded,
                          size: 15, color: AppColors.error),
                      Text(
                        AppStrings.get('urgent_hiring', lang),
                        style: const TextStyle(
                          color: AppColors.errorInk,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              if (job.isRemote)
                Container(
                  margin: const EdgeInsets.only(left: 6),
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: AppColors.infoSurface,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    AppStrings.get('work_from_home', lang),
                    style: const TextStyle(
                      color: AppColors.infoInk,
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  // ---------- Quick facts grid ----------

  Widget _buildQuickFacts(dynamic job, String lang) {
    final facts = <(String, String, IconData)>[
      (
        AppStrings.get('salary', lang),
        job.salaryMin != null || job.salaryMax != null
            ? '₹${_inr(job.salaryMin)} /mo'
            : AppStrings.get('salary_negotiable', lang),
        Icons.currency_rupee_rounded,
      ),
      (
        AppStrings.get('experience', lang),
        (job.experienceMin ?? 0) == 0
            ? AppStrings.get('fresher', lang)
            : '${job.experienceMin}+ yrs',
        Icons.work_outline_rounded,
      ),
      (
        AppStrings.get('job_type', lang),
        _jobTypeLabel(job.jobType.value, lang),
        Icons.schedule_rounded,
      ),
      (
        AppStrings.get('openings', lang),
        '${job.openPositions}',
        Icons.people_outline_rounded,
      ),
      (
        'Applications',
        '${job.applicantsCount}',
        Icons.how_to_reg_outlined,
      ),
      (
        'Views',
        '${job.viewsCount}',
        Icons.visibility_outlined,
      ),
    ];

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppDimens.radiusLg),
        boxShadow: AppDimens.shadowSm,
      ),
      child: GridView.count(
        crossAxisCount: 3,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        childAspectRatio: 1.45,
        children: facts
            .map((f) => _FactTile(label: f.$1, value: f.$2, icon: f.$3))
            .toList(),
      ),
    );
  }

  String _jobTypeLabel(String type, String lang) {
    switch (type) {
      case 'full_time':
        return AppStrings.get('job_type_full_time', lang);
      case 'part_time':
        return AppStrings.get('job_type_part_time', lang);
      case 'internship':
        return 'Internship';
      case 'contract':
        return 'Contract';
      default:
        return type.replaceAll('_', ' ').toUpperCase();
    }
  }

  String? _inr(dynamic amount) {
    final value = amount is num ? amount.toDouble() : null;
    if (value == null) return null;
    return NumberFormat('#,##,##0').format(value.round());
  }

  // ---------- Sections ----------

  Widget _buildSection(String title, Widget child) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppDimens.radiusLg),
        boxShadow: AppDimens.shadowSm,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 4,
                height: 16,
                decoration: BoxDecoration(
                  color: AppColors.gold500,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 15.5,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }

  Widget _buildSkillChips(dynamic job) {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: job.requiredSkills!
          .take(12)
          .map((skill) => Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                decoration: BoxDecoration(
                  color: AppColors.navy50,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.navy100),
                ),
                child: Text(
                  skill,
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.primary,
                  ),
                ),
              ))
          .toList(),
    );
  }

  Widget _buildBullets(List<String> items, {bool tinted = false}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: items
          .take(10)
          .map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      margin: const EdgeInsets.only(top: 7),
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: tinted ? AppColors.success : AppColors.gold600,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        item,
                        style: const TextStyle(
                          fontSize: 14,
                          height: 1.5,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ),
                  ],
                ),
              ))
          .toList(),
    );
  }

  Widget _buildCompanyCard(dynamic job) {
    if (job.company == null) return const SizedBox.shrink();
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppDimens.radiusLg),
        border: Border.all(color: AppColors.navy50),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: AppColors.navy50,
              borderRadius: BorderRadius.circular(AppDimens.radiusSm),
            ),
            alignment: Alignment.center,
            child: Text(
              job.company!.name.isNotEmpty ? job.company!.name[0] : 'J',
              style: const TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: 17,
                color: AppColors.primary,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  job.company!.name,
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14.5,
                  ),
                ),
                if (job.company!.headquarters?.isNotEmpty == true)
                  Text(
                    job.company!.headquarters!,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textTertiary,
                    ),
                  ),
              ],
            ),
          ),
          if (job.company!.isVerified)
            const Icon(Icons.verified_rounded,
                color: AppColors.success, size: 20),
        ],
      ),
    );
  }

  Widget _buildRelatedJobs(BuildContext context, dynamic job, String lang) {
    final state = ref.watch(jobProvider);
    final related = <dynamic>[
      ...state.jobs,
      ...state.latestJobs,
      ...state.recommendedJobs,
    ]
        .where((j) => j.id != job.id && j.categoryId == job.categoryId)
        .take(6)
        .toList();
    if (related.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 8),
        Text(
          AppStrings.get('related_jobs', lang),
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w800,
            color: AppColors.textPrimary,
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 168,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            itemCount: related.length,
            separatorBuilder: (_, __) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              // Render via mini card — reuse JobCard through detail route.
              return GestureDetector(
                onTap: () {
                  ref
                      .read(jobProvider.notifier)
                      .fetchJobDetail(related[index].id);
                },
                child: Container(
                  width: 230,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(AppDimens.radiusMd),
                    border: Border.all(color: AppColors.grey200),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        related[index].title,
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        related[index].company?.name ?? '',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const Spacer(),
                      Text(
                        JobCardSalary.of(related[index]),
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 13,
                          color: AppColors.successInk,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  // ---------- Bottom bar ----------

  Widget _buildBottomAction(String lang) {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: AppDimens.shadowMd,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(20),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Row(
          children: [
            GestureDetector(
              onTap: () async {
                await ref.read(jobProvider.notifier).toggleSaveJob(widget.jobId);
                if (mounted) setState(() {});
              },
              child: Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(
                  color: AppColors.navy50,
                  borderRadius: BorderRadius.circular(AppDimens.radiusLg),
                  border: Border.all(color: AppColors.navy100),
                ),
                child: const Icon(Icons.bookmark_border_rounded,
                    color: AppColors.primary, size: 24),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: SizedBox(
                height: 52,
                child: ElevatedButton.icon(
                  onPressed: () {
                    setState(() {
                      _isVetting = true;
                      _vettingStep = 0;
                      _voiceAnswers.clear();
                    });
                  },
                  icon: const Icon(Icons.mic_rounded),
                  label: Text(
                    AppStrings.get('bol_kar_apply', lang),
                    style: const TextStyle(
                        fontSize: 16, fontWeight: FontWeight.w800),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.gold500,
                    foregroundColor: AppColors.navy900,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(AppDimens.radiusLg),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ---------- Vetting overlay (voice-first apply, preserved) ----------

  Widget _buildVettingOverlay(List<String> questions, String lang) {
    return Container(
      color: AppColors.primary.withOpacity(0.98),
      width: double.infinity,
      height: double.infinity,
      child: SafeArea(
        child: Column(
          children: [
            const Spacer(),
            const VoiceRing(size: 140, state: VoiceRingState.listening),
            const SizedBox(height: 40),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 40),
              child: Text(
                questions[_vettingStep],
                textAlign: TextAlign.center,
                style: const TextStyle(
                    color: Colors.white,
                    fontSize: 25,
                    fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(height: 16),
            // Step progress dots
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                questions.length,
                (index) => Container(
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  width: index == _vettingStep ? 24 : 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: index <= _vettingStep
                        ? AppColors.gold500
                        : Colors.white24,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
            ),
            const Spacer(),
            Padding(
              padding: const EdgeInsets.all(40),
              child: ElevatedButton(
                onPressed: () => _nextStep(questions),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.gold500,
                  foregroundColor: AppColors.navy900,
                  minimumSize: const Size(double.infinity, 64),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16)),
                ),
                child: Text(
                  AppStrings.get('speak_to_answer', lang),
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class JobCardSalary {
  /// Compact formatted salary string reused by detail + rail cards.
  static String of(dynamic job) {
    final fmt = NumberFormat('#,##,##0');
    if (job.salaryMin == null && job.salaryMax == null) return '₹ --';
    if (job.salaryMin != null && job.salaryMax != null) {
      final a = fmt.format((job.salaryMin as num).round());
      final b = fmt.format((job.salaryMax as num).round());
      return a == b ? '₹$a' : '₹$a - ₹$b';
    }
    if (job.salaryMin != null) return '₹${fmt.format((job.salaryMin as num).round())}+';
    return '₹${fmt.format((job.salaryMax as num).round())}';
  }
}

// Imported for the share helper above.
// share icon consistent with the app bar.
class _FactTile extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;

  const _FactTile({required this.label, required this.value, required this.icon});

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(icon, size: 20, color: AppColors.primary),
        const SizedBox(height: 6),
        Text(
          value,
          style: const TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: AppColors.textPrimary,
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: const TextStyle(
            fontSize: 10.5,
            color: AppColors.textTertiary,
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ],
    );
  }
}
