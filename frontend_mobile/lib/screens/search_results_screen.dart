import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/providers.dart';
import '../models/job_model.dart';
import '../models/job_search_filters.dart';
import '../core/error.dart';
import '../routes/route_names.dart';
import '../theme/app_colors.dart';
import '../theme/app_dimens.dart';
import '../widgets/job_card.dart';
import '../widgets/jc_skeleton.dart';
import '../widgets/empty_state.dart';
import '../core/localization.dart';

/// Search results with the full backend filter pipeline, sort menu and
/// results keyed off spoken or typed queries.
class SearchResultsScreen extends ConsumerStatefulWidget {
  final String query;
  const SearchResultsScreen({super.key, required this.query});

  @override
  ConsumerState<SearchResultsScreen> createState() => _SearchResultsScreenState();
}

class _SearchResultsScreenState extends ConsumerState<SearchResultsScreen> {
  final ScrollController _scrollController = ScrollController();
  late TextEditingController _searchController;
  int _page = 1;
  bool _hasMore = true;
  bool _isLoadingMore = false;
  List<JobModel> _results = [];
  String _sortBy = 'relevant';
  Failure? _failure;

  @override
  void initState() {
    super.initState();
    _searchController = TextEditingController(text: widget.query);
    _scrollController.addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) => _performSearch());
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
            _scrollController.position.maxScrollExtent - 300 &&
        !_isLoadingMore &&
        _hasMore) {
      _loadMore();
    }
  }

  Future<void> _performSearch() async {
    setState(() {
      _page = 1;
      _hasMore = true;
      _failure = null;
    });
    ref.read(jobProvider.notifier).setLoading(true);
    try {
      final filters = JobSearchFilters(
        query: _searchController.text.trim(),
        sortBy: _sortBy,
      );
      final jobs =
          await ref.read(jobRepositoryProvider).searchWithFilters(filters);
      if (!mounted) return;
      setState(() {
        _results = jobs;
        _hasMore = jobs.length >= 20;
      });
    } on Failure catch (e) {
      if (mounted) setState(() => _failure = e);
    } finally {
      ref.read(jobProvider.notifier).setLoading(false);
    }
  }

  Future<void> _loadMore() async {
    setState(() => _isLoadingMore = true);
    try {
      final filters = JobSearchFilters(
        query: _searchController.text.trim(),
        sortBy: _sortBy,
      );
      final jobs = await ref
          .read(jobRepositoryProvider)
          .searchWithFilters(filters, page: _page + 1);
      if (!mounted) return;
      setState(() {
        _page += 1;
        _results = [..._results, ...jobs];
        _hasMore = jobs.length >= 20;
      });
    } on Failure catch (_) {
    } finally {
      if (mounted) setState(() => _isLoadingMore = false);
    }
  }

  void _openVoiceSearch() {
    context.push(RouteNames.voiceAssistant);
  }

  void _showSortMenu(String lang) async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppDimens.radiusXl),
        ),
      ),
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 12),
            _sortTile(sheetContext, 'relevant', AppStrings.get('sort_relevance', lang), lang),
            _sortTile(sheetContext, 'latest', AppStrings.get('sort_latest', lang), lang),
            _sortTile(sheetContext, 'salary_high', AppStrings.get('sort_salary_high', lang), lang),
            _sortTile(sheetContext, 'salary_low', AppStrings.get('sort_salary_low', lang), lang),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
    if (choice != null && choice != _sortBy) {
      setState(() => _sortBy = choice);
      _performSearch();
    }
  }

  Widget _sortTile(BuildContext ctx, String value, String label, String lang) {
    return ListTile(
      leading: Icon(
        _sortBy == value ? Icons.check_circle_rounded : Icons.circle_outlined,
        color: _sortBy == value ? AppColors.primary : AppColors.textTertiary,
        size: 20,
      ),
      title: Text(
        label,
        style: TextStyle(
          fontSize: 14,
          fontWeight: _sortBy == value ? FontWeight.w700 : FontWeight.w500,
          color: _sortBy == value ? AppColors.primary : AppColors.textPrimary,
        ),
      ),
      onTap: () => Navigator.pop(ctx, value),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isLoading = ref.watch(jobProvider).isLoading;
    final lang = ref.watch(languageProvider);

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0.5,
        iconTheme: const IconThemeData(color: AppColors.textPrimary),
        titleSpacing: 0,
        title: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _searchController,
                textInputAction: TextInputAction.search,
                onSubmitted: (_) => _performSearch(),
                style: const TextStyle(fontSize: 14.5),
                decoration: InputDecoration(
                  hintText: AppStrings.get('search_jobs_hint', lang),
                  hintStyle:
                      const TextStyle(fontSize: 13, color: AppColors.textTertiary),
                  prefixIcon: const Icon(Icons.search_rounded,
                      color: AppColors.textTertiary, size: 20),
                  filled: true,
                  fillColor: AppColors.surfaceLight,
                  contentPadding: EdgeInsets.zero,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
            ),
            GestureDetector(
              onTap: _openVoiceSearch,
              child: Container(
                margin: const EdgeInsets.symmetric(horizontal: 10),
                padding: const EdgeInsets.all(9),
                decoration: const BoxDecoration(
                  color: AppColors.gold500,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.mic_rounded,
                    color: AppColors.navy900, size: 20),
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.sort_rounded, color: AppColors.primary),
            onPressed: () => _showSortMenu(lang),
          ),
        ],
      ),
      body: _buildBody(isLoading, lang),
    );
  }

  Widget _buildBody(bool isLoading, String lang) {
    if (isLoading && _results.isEmpty) {
      return ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: 5,
        itemBuilder: (context, index) => const Padding(
          padding: EdgeInsets.only(bottom: 14),
          child: JcSkeletonListTile(),
        ),
      );
    }

    if (_failure != null && _results.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              AppStrings.get('no_internet', lang),
              style: const TextStyle(color: AppColors.textSecondary),
            ),
            TextButton(
              onPressed: _performSearch,
              child: Text(AppStrings.get('retry', lang)),
            ),
          ],
        ),
      );
    }

    if (_results.isEmpty) {
      return EmptyState(
        icon: Icons.search_off_rounded,
        title: AppStrings.get('no_jobs_found', lang),
        message: AppStrings.get('try_voice_search', lang),
      );
    }

    return RefreshIndicator(
      color: AppColors.primary,
      onRefresh: _performSearch,
      child: ListView.builder(
        controller: _scrollController,
        padding: EdgeInsets.fromLTRB(
            16, 12, 16, MediaQuery.of(context).padding.bottom + 24),
        itemCount: _results.length + (!_hasMore ? 1 : 1),
        itemBuilder: (context, index) {
          if (index == _results.length) {
            if (!_hasMore) {
              return Padding(
                padding: const EdgeInsets.all(16),
                child: Center(
                  child: Text(
                    AppStrings.get('end_of_results', lang),
                    style: const TextStyle(
                        color: AppColors.textTertiary, fontSize: 12.5),
                  ),
                ),
              );
            }
            return _isLoadingMore
                ? const Padding(
                    padding: EdgeInsets.all(20),
                    child: Center(
                      child: SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(strokeWidth: 2.5),
                      ),
                    ),
                  )
                : const SizedBox(height: 10);
          }
          final job = _results[index];
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: JobCard(
              job: job,
              isFullWidth: true,
              onTap: () {
                ref.read(jobProvider.notifier).viewJob(job);
                context.push('${RouteNames.jobDetail}/${job.id}');
              },
            ),
          );
        },
      ),
    );
  }
}
