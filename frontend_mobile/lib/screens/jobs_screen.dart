import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/providers.dart';
import '../providers/job_provider.dart';
import '../models/job_search_filters.dart';
import '../routes/route_names.dart';
import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';
import '../widgets/job_card.dart';
import '../widgets/jc_skeleton.dart';
import '../widgets/empty_state.dart';
import '../widgets/error_widget.dart';
import '../core/localization.dart';

/// Find-jobs screen with real backend filters: category rail (live data),
/// full filter sheet (salary, experience, education, fresher, WFH, urgent),
/// sorting and pagination.
class JobsScreen extends ConsumerStatefulWidget {
  const JobsScreen({super.key});

  @override
  ConsumerState<JobsScreen> createState() => _JobsScreenState();
}

class _JobsScreenState extends ConsumerState<JobsScreen> {
  final ScrollController _scrollController = ScrollController();
  String? _presetCategory;
  String? _presetFilter;

  static const List<String> _educationOptions = [
    '10th pass',
    '12th pass',
    'ITI',
    'Diploma',
    'Graduate',
  ];

  static const Map<String, String> _jobTypeOptions = {
    'all': 'job_type',
    'full_time': 'job_type_full_time',
    'part_time': 'job_type_part_time',
    'internship': 'internships',
    'contract': 'contract_jobs',
  };

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(jobProvider.notifier).fetchCategories();
      final uri = GoRouterState.of(context).uri;
      _presetCategory = uri.queryParameters['category'];
      _presetFilter = uri.queryParameters['filter'];
      _applyPreset();
    });
  }

  void _applyPreset() {
    final notifier = ref.read(jobProvider.notifier);
    final base = ref.read(jobProvider).activeFilters;
    if (_presetCategory != null && _presetCategory != 'all') {
      notifier.applyFilters(base.copyWith(categoryId: _presetCategory));
    } else if (_presetFilter == 'urgent') {
      notifier.applyFilters(base.copyWith(urgentOnly: true, sortBy: 'latest'));
    } else if (_presetFilter == 'latest') {
      notifier.applyFilters(base.copyWith(sortBy: 'latest'));
    } else if (_presetFilter == 'nearby') {
      notifier.applyFilters(base.copyWith(sortBy: 'distance'));
    } else {
      notifier.applyFilters(const JobSearchFilters());
    }
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent - 200) {
      _loadMore();
    }
  }

  void _loadMore() {
    final state = ref.read(jobProvider);
    if (state.isLoading || state.isLoadingMore || !state.hasMore) return;
    if (state.activeFilters.isEmpty) {
      ref.read(jobProvider.notifier).loadMoreJobs();
    } else {
      _fetchFilteredPage(state.currentPage + 1, append: true);
    }
  }

  Future<void> _fetchFilteredPage(int page, {bool append = false}) async {
    JobState state;
    state = ref.read(jobProvider);
    try {
      final results = await ref
          .read(jobRepositoryProvider)
          .searchWithFilters(state.activeFilters, page: page);
      if (!mounted) return;
      final hasMore = results.length >= 20;
      ref.read(jobProvider.notifier).mergeLoadedPage(
            results,
            page: page,
            hasMore: hasMore,
            append: append,
          );
    } catch (_) {}
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(jobProvider);
    final lang = ref.watch(languageProvider);

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.primary,
        elevation: 0,
        title: Text(
          AppStrings.get('find_jobs', lang),
          style: const TextStyle(fontWeight: FontWeight.w700, color: Colors.white),
        ),
        iconTheme: const IconThemeData(color: Colors.white),
        actions: [
          IconButton(
            icon: const Icon(Icons.tune_rounded, color: Colors.white),
            onPressed: () => _showFilterSheet(context, lang, state.activeFilters),
          ),
        ],
      ),
      body: Column(
        children: [
          _buildCategoryBar(state, lang),
          if (!state.activeFilters.isEmpty) _buildActiveFilterChips(state, lang),
          Expanded(child: _buildBody(state, lang)),
        ],
      ),
    );
  }

  Widget _buildCategoryBar(JobState state, String lang) {
    return Container(
      color: AppColors.primary,
      height: 54,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        itemCount: state.categories.length + 1,
        itemBuilder: (context, index) {
          final selectedId = state.activeFilters.categoryId;
          if (index == 0) {
            final isAll = selectedId == null;
            return _CategoryPill(
              label: AppStrings.get('all', lang),
              icon: Icons.grid_view_rounded,
              selected: isAll,
              onTap: () =>
                  ref.read(jobProvider.notifier).applyFilters(
                        state.activeFilters.copyWith(categoryId: null),
                      ),
            );
          }
          final category = state.categories[index - 1];
          return _CategoryPill(
            label: category.name,
            icon: Icons.work_outline_rounded,
            selected: selectedId == category.id,
            onTap: () => ref.read(jobProvider.notifier).applyFilters(
                  state.activeFilters.copyWith(categoryId: category.id),
                ),
          );
        },
      ),
    );
  }

  Widget _buildActiveFilterChips(JobState state, String lang) {
    final filters = state.activeFilters;
    final chips = <Widget>[
      _SortChip(label: _sortLabel(filters.sortBy, lang)),
      if (filters.location?.isNotEmpty == true)
        _RemovableChip(
          label: filters.location!,
          onRemove: () =>
              ref.read(jobProvider.notifier).applyFilters(
                    filters.copyWith(clearLocation: true),
                  ),
        ),
      if (filters.salaryMin != null || filters.salaryMax != null)
        _RemovableChip(
          label: '₹${filters.salaryMin?.round() ?? 0} - ₹${filters.salaryMax?.round() ?? 100000}',
          onRemove: () =>
              ref.read(jobProvider.notifier).applyFilters(
                    filters.copyWith(clearSalary: true),
                  ),
        ),
      if (filters.fresherOnly)
        _RemovableChip(
          label: AppStrings.get('fresher', lang),
          onRemove: () =>
              ref.read(jobProvider.notifier).applyFilters(
                    filters.copyWith(fresherOnly: false),
                  ),
        ),
      if (filters.remoteOnly)
        _RemovableChip(
          label: AppStrings.get('work_from_home', lang),
          onRemove: () =>
              ref.read(jobProvider.notifier).applyFilters(
                    filters.copyWith(remoteOnly: false),
                  ),
        ),
      if (filters.urgentOnly)
        _RemovableChip(
          label: AppStrings.get('urgent_only', lang),
          onRemove: () =>
              ref.read(jobProvider.notifier).applyFilters(
                    filters.copyWith(urgentOnly: false),
                  ),
        ),
    ];

    return Container(
      width: double.infinity,
      height: 44,
      color: Colors.white,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        children: [
          ...chips,
          GestureDetector(
            onTap: () =>
                ref.read(jobProvider.notifier).applyFilters(const JobSearchFilters()),
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 8),
              child: Center(
                child: Text(
                  '✕ Clear all',
                  style: TextStyle(
                    color: AppColors.error,
                    fontWeight: FontWeight.w600,
                    fontSize: 12.5,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _sortLabel(String sortBy, String lang) {
    switch (sortBy) {
      case 'latest':
        return AppStrings.get('sort_latest', lang);
      case 'salary_high':
        return AppStrings.get('sort_salary_high', lang);
      case 'salary_low':
        return AppStrings.get('sort_salary_low', lang);
      case 'distance':
        return AppStrings.get('sort_distance', lang);
      default:
        return AppStrings.get('sort_relevance', lang);
    }
  }

  Widget _buildBody(JobState state, lang) {
    if (state.isLoading && state.jobs.isEmpty) {
      return ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: 5,
        itemBuilder: (context, index) => const Padding(
          padding: EdgeInsets.only(bottom: 14),
          child: JcSkeletonListTile(),
        ),
      );
    }

    if (state.failure != null && state.jobs.isEmpty) {
      return CustomErrorWidget(
        message: AppStrings.get('no_internet', lang),
        onRetry: () => ref.read(jobProvider.notifier).applyFilters(
              state.activeFilters,
            ),
      );
    }

    if (state.jobs.isEmpty) {
      return EmptyState(
        icon: Icons.search_off_rounded,
        title: AppStrings.get('no_jobs_found', lang),
        message: AppStrings.get('try_voice_search', lang),
      );
    }

    return RefreshIndicator(
      color: AppColors.primary,
      onRefresh: () async {
        if (state.activeFilters.isEmpty) {
          await ref.read(jobProvider.notifier).fetchJobs(refresh: true);
        } else {
          ref.read(jobProvider.notifier).applyFilters(
                state.activeFilters,
              );
        }
      },
      child: ListView.builder(
        controller: _scrollController,
        padding: EdgeInsets.fromLTRB(
            16, 12, 16, MediaQuery.of(context).padding.bottom + 110),
        itemCount:
            state.jobs.length + (state.isLoadingMore || state.hasMore ? 1 : 0),
        itemBuilder: (context, index) {
          if (index == state.jobs.length) {
            if (!state.hasMore) {
              return Padding(
                padding: const EdgeInsets.all(16),
                child: Center(
                  child: Text(
                    AppStrings.get('end_of_results', lang),
                    style: const TextStyle(
                      color: AppColors.textTertiary,
                      fontSize: 12.5,
                    ),
                  ),
                ),
              );
            }
            return const Padding(
              padding: EdgeInsets.all(20),
              child: Center(
                child: SizedBox(
                  width: 24,
                  height: 24,
                  child: CircularProgressIndicator(strokeWidth: 2.5),
                ),
              ),
            );
          }
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: JobCard(
              job: state.jobs[index],
              isFullWidth: true,
              onTap: () {
                ref.read(jobProvider.notifier).viewJob(state.jobs[index]);
                context.push('${RouteNames.jobDetail}/${state.jobs[index].id}');
              },
            ),
          );
        },
      ),
    );
  }

  // ---------------- Filter sheet ----------------
  void _showFilterSheet(
      BuildContext context, String lang, JobSearchFilters current) {
    double salaryMin = current.salaryMin ?? 0;
    double salaryMax = current.salaryMax ?? 100000;
    double experience = (current.experienceYears ?? 10).toDouble();
    String? education = current.education;
    String jobType = current.jobType ?? 'all';
    bool fresher = current.fresherOnly;
    bool remote = current.remoteOnly;
    bool urgent = current.urgentOnly;
    String sortBy = current.sortBy;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppDimens.radiusXl),
        ),
      ),
      builder: (sheetContext) => StatefulBuilder(
        builder: (sheetContext, setSheetState) => Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 16,
            bottom: MediaQuery.of(sheetContext).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      AppStrings.get('filter_jobs', lang),
                      style: const TextStyle(
                          fontSize: 19,
                          fontWeight: FontWeight.w800,
                          color: AppColors.textPrimary),
                    ),
                    TextButton(
                      onPressed: () => setSheetState(() {
                        salaryMin = 0;
                        salaryMax = 100000;
                        experience = 10;
                        education = null;
                        jobType = 'all';
                        fresher = remote = urgent = false;
                        sortBy = 'relevance';
                      }),
                      child: Text(
                        AppStrings.get('reset_filters', lang),
                        style: const TextStyle(color: AppColors.primary),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),

                // Salary
                Text(
                  '${AppStrings.get('salary_range', lang)}  '
                  '₹${salaryMin.round()} - ₹${salaryMax.round()}',
                  style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13.5,
                      color: AppColors.textPrimary),
                ),
                RangeSlider(
                  values: RangeValues(salaryMin, salaryMax),
                  min: 0,
                  max: 100000,
                  divisions: 100,
                  activeColor: AppColors.primary,
                  inactiveColor: AppColors.navy100,
                  labels: RangeLabels(
                    '₹${salaryMin.round()}',
                    '₹${salaryMax.round()}',
                  ),
                  onChanged: (v) => setSheetState(() {
                    salaryMin = v.start;
                    salaryMax = v.end;
                  }),
                ),

                // Experience
                Text(
                  '${AppStrings.get('experience_filter', lang)}  '
                  '${experience.round() >= 10 ? '10+' : experience.round()} yrs',
                  style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13.5,
                      color: AppColors.textPrimary),
                ),
                Slider(
                  value: experience,
                  min: 0,
                  max: 10,
                  divisions: 10,
                  activeColor: AppColors.primary,
                  inactiveColor: AppColors.navy100,
                  onChanged: (v) => setSheetState(() => experience = v),
                ),

                const SizedBox(height: 4),
                // Job type
                Text(
                  AppStrings.get('job_type', lang),
                  style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13.5,
                      color: AppColors.textPrimary),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _jobTypeOptions.entries
                      .map((entry) => ChoiceChip(
                            label: Text(
                              entry.key == 'all'
                                  ? AppStrings.get('all', lang)
                                  : AppStrings.get(entry.value, lang),
                              style: TextStyle(
                                fontSize: 12.5,
                                color: jobType == entry.key
                                    ? Colors.white
                                    : AppColors.textSecondary,
                              ),
                            ),
                            selected: jobType == entry.key,
                            onSelected: (_) =>
                                setSheetState(() => jobType = entry.key),
                            selectedColor: AppColors.primary,
                            backgroundColor: AppColors.navy50,
                            showCheckmark: false,
                          ))
                      .toList(),
                ),

                const SizedBox(height: 14),
                // Education
                Text(
                  AppStrings.get('education', lang),
                  style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13.5,
                      color: AppColors.textPrimary),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _educationOptions
                      .map((option) => ChoiceChip(
                            label: Text(option,
                                style: TextStyle(
                                  fontSize: 12.5,
                                  color: education == option
                                      ? Colors.white
                                      : AppColors.textSecondary,
                                )),
                            selected: education == option,
                            onSelected: (selected) => setSheetState(
                                () => education = selected ? option : null),
                            selectedColor: AppColors.primary,
                            backgroundColor: AppColors.navy50,
                            showCheckmark: false,
                          ))
                      .toList(),
                ),

                const SizedBox(height: 14),
                // Toggles
                _FilterSwitch(
                  label: AppStrings.get('fresher', lang),
                  value: fresher,
                  onChanged: (v) => setSheetState(() => fresher = v),
                ),
                _FilterSwitch(
                  label: AppStrings.get('work_from_home', lang),
                  value: remote,
                  onChanged: (v) => setSheetState(() => remote = v),
                ),
                _FilterSwitch(
                  label: AppStrings.get('urgent_only', lang),
                  value: urgent,
                  onChanged: (v) => setSheetState(() => urgent = v),
                ),

                const SizedBox(height: 14),
                // Sort
                Text(
                  AppStrings.get('sort_by', lang),
                  style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13.5,
                      color: AppColors.textPrimary),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    'relevance',
                    'latest',
                    'salary_high',
                    'salary_low',
                  ].map((option) {
                    final selected = sortBy == option;
                    return ChoiceChip(
                      label: Text(
                        _sortLabel(option, lang),
                        style: TextStyle(
                          fontSize: 12.5,
                          color: selected ? Colors.white : AppColors.textSecondary,
                        ),
                      ),
                      selected: selected,
                      onSelected: (_) => setSheetState(() => sortBy = option),
                      selectedColor: AppColors.primary,
                      backgroundColor: AppColors.navy50,
                      showCheckmark: false,
                    );
                  }).toList(),
                ),

                const SizedBox(height: 20),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(AppDimens.radiusLg),
                      ),
                    ),
                    onPressed: () {
                      Navigator.pop(sheetContext);
                      final notifier = ref.read(jobProvider.notifier);
                      notifier.applyFilters(
                        current.copyWith(
                          jobType: jobType,
                          salaryMin: salaryMin > 0 ? salaryMin : null,
                          salaryMax: salaryMax < 100000 ? salaryMax : null,
                          experienceYears: experience.round() < 10
                              ? experience.round()
                              : null,
                          education: education,
                          fresherOnly: fresher,
                          remoteOnly: remote,
                          urgentOnly: urgent,
                          sortBy: sortBy,
                          clearSalary: salaryMin <= 0 && salaryMax >= 100000,
                          clearExperience: experience.round() >= 10,
                        ),
                      );
                    },
                    child: Text(
                      '${AppStrings.get('apply_filters', lang)} '
                      '(${_countFilters(jobType, salaryMin, salaryMax, experience, education, fresher, remote, urgent, sortBy)})',
                      style: const TextStyle(
                          fontWeight: FontWeight.w700, fontSize: 15),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
              ],
            ),
          ),
        ),
      ),
    );
  }

  int _countFilters(
      String jobType,
      double salaryMin,
      double salaryMax,
      double experience,
      String? education,
      bool fresher,
      bool remote,
      bool urgent,
      String sortBy) {
    var count = 0;
    if (jobType != 'all') count++;
    if (salaryMin > 0 || salaryMax < 100000) count++;
    if (experience.round() < 10) count++;
    if (education != null) count++;
    if (fresher) count++;
    if (remote) count++;
    if (urgent) count++;
    if (sortBy != 'relevance') count++;
    return count;
  }
}

class _CategoryPill extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  const _CategoryPill({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            color: selected
                ? AppColors.gold500
                : Colors.white.withOpacity(0.08),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(
            children: [
              Icon(icon,
                  size: 15,
                  color: selected ? AppColors.navy900 : AppColors.navy200),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                  color: selected ? AppColors.navy900 : Colors.white,
                  fontWeight: FontWeight.w600,
                  fontSize: 12.5,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _RemovableChip extends StatelessWidget {
  final String label;
  final VoidCallback onRemove;

  const _RemovableChip({required this.label, required this.onRemove});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(right: 8),
      padding: const EdgeInsets.only(left: 10, right: 4),
      decoration: BoxDecoration(
        color: AppColors.navy50,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.navy100),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: AppColors.primary,
            ),
          ),
          GestureDetector(
            onTap: onRemove,
            child: const Padding(
              padding: EdgeInsets.all(4),
              child: Icon(Icons.close_rounded, size: 14, color: AppColors.primary),
            ),
          ),
        ],
      ),
    );
  }
}

class _SortChip extends StatelessWidget {
  final String label;
  const _SortChip({required this.label});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(right: 8),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: AppColors.gold50,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.gold200),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.sort_rounded, size: 14, color: AppColors.goldInk),
          const SizedBox(width: 4),
          Text(
            label,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: AppColors.goldInk,
            ),
          ),
        ],
      ),
    );
  }
}

class _FilterSwitch extends StatelessWidget {
  final String label;
  final bool value;
  final ValueChanged<bool> onChanged;

  const _FilterSwitch({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w500,
                color: AppColors.textPrimary,
              ),
            ),
          ),
          SizedBox(
            height: 28,
            child: Switch(
              value: value,
              onChanged: onChanged,
              activeColor: AppColors.primary,
            ),
          ),
        ],
      ),
    );
  }
}
