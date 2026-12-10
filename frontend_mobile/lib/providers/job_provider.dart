import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/job_model.dart';
import '../models/job_search_filters.dart';
import '../models/category_model.dart';
import '../repositories/job_repository.dart';
import '../services/storage_service.dart';
import '../core/error.dart';

class JobState {
  final List<JobModel> jobs;
  final List<JobModel> recommendedJobs;
  final List<JobModel> nearbyJobs;
  final List<JobModel> savedJobs;
  final List<JobModel> urgentJobs;
  final List<JobModel> latestJobs;
  final List<JobModel> recentlyViewed;
  final List<CategoryModel> categories;
  final List<String> trendingSkills;
  final JobModel? selectedJob;
  final JobSearchFilters activeFilters;
  final bool isLoading;
  final bool isLoadingMore;
  final bool isRecommendedLoading;
  final bool isNearbyLoading;
  final bool isSavedLoading;
  final bool isUrgentLoading;
  final Failure? failure;
  final int currentPage;
  final int totalPages;
  final bool hasMore;
  final String? searchQuery;

  const JobState({
    this.jobs = const [],
    this.recommendedJobs = const [],
    this.nearbyJobs = const [],
    this.savedJobs = const [],
    this.urgentJobs = const [],
    this.latestJobs = const [],
    this.recentlyViewed = const [],
    this.categories = const [],
    this.trendingSkills = const [],
    this.selectedJob,
    this.activeFilters = const JobSearchFilters(),
    this.isLoading = false,
    this.isLoadingMore = false,
    this.isRecommendedLoading = false,
    this.isNearbyLoading = false,
    this.isSavedLoading = false,
    this.isUrgentLoading = false,
    this.failure,
    this.currentPage = 1,
    this.totalPages = 1,
    this.hasMore = true,
    this.searchQuery,
  });

  JobState copyWith({
    List<JobModel>? jobs,
    List<JobModel>? recommendedJobs,
    List<JobModel>? nearbyJobs,
    List<JobModel>? savedJobs,
    List<JobModel>? urgentJobs,
    List<JobModel>? latestJobs,
    List<JobModel>? recentlyViewed,
    List<CategoryModel>? categories,
    List<String>? trendingSkills,
    JobModel? selectedJob,
    JobSearchFilters? activeFilters,
    bool? isLoading,
    bool? isLoadingMore,
    bool? isRecommendedLoading,
    bool? isNearbyLoading,
    bool? isSavedLoading,
    bool? isUrgentLoading,
    Failure? failure,
    int? currentPage,
    int? totalPages,
    bool? hasMore,
    String? searchQuery,
  }) {
    return JobState(
      jobs: jobs ?? this.jobs,
      recommendedJobs: recommendedJobs ?? this.recommendedJobs,
      nearbyJobs: nearbyJobs ?? this.nearbyJobs,
      savedJobs: savedJobs ?? this.savedJobs,
      urgentJobs: urgentJobs ?? this.urgentJobs,
      latestJobs: latestJobs ?? this.latestJobs,
      recentlyViewed: recentlyViewed ?? this.recentlyViewed,
      categories: categories ?? this.categories,
      trendingSkills: trendingSkills ?? this.trendingSkills,
      selectedJob: selectedJob ?? this.selectedJob,
      activeFilters: activeFilters ?? this.activeFilters,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      isRecommendedLoading: isRecommendedLoading ?? this.isRecommendedLoading,
      isNearbyLoading: isNearbyLoading ?? this.isNearbyLoading,
      isSavedLoading: isSavedLoading ?? this.isSavedLoading,
      isUrgentLoading: isUrgentLoading ?? this.isUrgentLoading,
      failure: failure,
      currentPage: currentPage ?? this.currentPage,
      totalPages: totalPages ?? this.totalPages,
      hasMore: hasMore ?? this.hasMore,
      searchQuery: searchQuery ?? this.searchQuery,
    );
  }
}

class JobNotifier extends StateNotifier<JobState> {
  final JobRepository _jobRepository;
  final StorageService _storageService;

  JobNotifier(this._jobRepository, this._storageService) : super(const JobState());

  /// Urgent hiring rail on the home screen.
  Future<void> fetchUrgentJobs() async {
    state = state.copyWith(isUrgentLoading: true);
    try {
      final jobs = await _jobRepository.getUrgentJobs();
      state = state.copyWith(urgentJobs: jobs, isUrgentLoading: false);
    } on Failure catch (_) {
      state = state.copyWith(isUrgentLoading: false);
    }
  }

  /// Latest postings rail on the home screen.
  Future<void> fetchLatestJobs({int limit = 10}) async {
    try {
      final jobs = await _jobRepository.getLatestJobs(limit: limit);
      state = state.copyWith(latestJobs: jobs);
    } on Failure catch (_) {}
  }

  /// Records a job view (real device persistence) and refreshes the rail.
  Future<void> viewJob(JobModel job) async {
    await _storageService.addRecentlyViewed(job.id);
    await _refreshRecentlyViewed();
  }

  Future<void> _refreshRecentlyViewed() async {
    final ids = await _storageService.readRecentlyViewed();
    if (ids.isEmpty) {
      state = state.copyWith(recentlyViewed: const []);
      return;
    }
    // Fetch details for at most the first 6 ids.
    final limited = ids.take(6).toList();
    final jobs = <JobModel>[];
    for (final id in limited) {
      try {
        jobs.add(await _jobRepository.getJobById(id));
      } on Failure catch (_) {
        break; // stop early on network failure; keep what we have
      }
    }
    if (mounted) state = state.copyWith(recentlyViewed: jobs);
  }

  Future<void> fetchRecentlyViewed() => _refreshRecentlyViewed();

  Future<void> clearRecentlyViewed() async {
    await _storageService.clearRecentlyViewed();
    state = state.copyWith(recentlyViewed: const []);
  }

  /// Applies the full filter set to the structured search endpoint.
  Future<void> applyFilters(JobSearchFilters filters, {bool refresh = true}) async {
    state = state.copyWith(
      isLoading: refresh,
      activeFilters: filters,
      currentPage: 1,
      hasMore: true,
      searchQuery: filters.query,
    );
    try {
      final jobs = await _jobRepository.searchWithFilters(filters);
      state = state.copyWith(jobs: jobs, isLoading: false, failure: null);
    } on Failure catch (e) {
      state = state.copyWith(isLoading: false, failure: e);
    }
  }

  /// Merges a fetched page (used by the jobs screen when filters are active).
  void mergeLoadedPage(
    List<JobModel> results, {
    required int page,
    required bool hasMore,
    required bool append,
  }) {
    state = state.copyWith(
      jobs: append ? [...state.jobs, ...results] : results,
      currentPage: page,
      hasMore: hasMore,
      isLoading: false,
      isLoadingMore: false,
    );
  }

  /// Updates filters without refetching (used by the filter sheet).
  void updateFilters(JobSearchFilters filters) {
    state = state.copyWith(activeFilters: filters);
  }

  Future<void> fetchJobs({bool refresh = false}) async {
    if (refresh) {
      state = state.copyWith(isLoading: true, currentPage: 1, hasMore: true);
    }
    try {
      final jobs = await _jobRepository.getJobs(page: state.currentPage);
      state = state.copyWith(
        jobs: refresh ? jobs : [...state.jobs, ...jobs],
        isLoading: false,
        hasMore: jobs.length >= 20,
        failure: null,
      );
    } on Failure catch (e) {
      state = state.copyWith(isLoading: false, failure: e);
    }
  }

  Future<void> loadMoreJobs() async {
    if (state.isLoadingMore || !state.hasMore) return;
    state = state.copyWith(isLoadingMore: true);
    final nextPage = state.currentPage + 1;
    try {
      final jobs = await _jobRepository.getJobs(page: nextPage);
      state = state.copyWith(
        jobs: [...state.jobs, ...jobs],
        isLoadingMore: false,
        currentPage: nextPage,
        hasMore: jobs.length >= 20,
      );
    } on Failure catch (e) {
      state = state.copyWith(isLoadingMore: false, failure: e);
    }
  }

  Future<void> fetchRecommendedJobs() async {
    state = state.copyWith(isRecommendedLoading: true);
    try {
      final jobs = await _jobRepository.getRecommendedJobs();
      state = state.copyWith(
        recommendedJobs: jobs,
        isRecommendedLoading: false,
      );
    } on Failure catch (_) {
      state = state.copyWith(isRecommendedLoading: false);
    }
  }

  Future<void> fetchNearbyJobs({
    required double latitude,
    required double longitude,
  }) async {
    state = state.copyWith(isNearbyLoading: true);
    try {
      final jobs = await _jobRepository.getNearbyJobs(
        latitude: latitude,
        longitude: longitude,
      );
      state = state.copyWith(nearbyJobs: jobs, isNearbyLoading: false);
    } on Failure catch (_) {
      state = state.copyWith(isNearbyLoading: false);
    }
  }

  Future<void> fetchSavedJobs() async {
    state = state.copyWith(isSavedLoading: true);
    try {
      final jobs = await _jobRepository.getSavedJobs();
      state = state.copyWith(savedJobs: jobs, isSavedLoading: false);
    } on Failure catch (_) {
      state = state.copyWith(isSavedLoading: false);
    }
  }

  Future<void> fetchJobDetail(String id) async {
    state = state.copyWith(isLoading: true);
    try {
      final job = await _jobRepository.getJobById(id);
      state = state.copyWith(selectedJob: job, isLoading: false);
    } on Failure catch (e) {
      state = state.copyWith(isLoading: false, failure: e);
    }
  }

  Future<void> fetchCategories() async {
    try {
      final categories = await _jobRepository.getCategories();
      state = state.copyWith(categories: categories);
    } on Failure catch (_) {
      // Non-critical: keep the previous list on refresh failure.
    }
  }

  Future<void> fetchTrendingSkills() async {
    try {
      final skills = await _jobRepository.getTrendingSkills();
      state = state.copyWith(trendingSkills: skills);
    } on Failure catch (_) {}
  }

  Future<void> toggleSaveJob(String jobId) async {
    final isSaved = await _jobRepository.isJobSaved(jobId);
    try {
      if (isSaved) {
        await _jobRepository.unsaveJob(jobId);
      } else {
        await _jobRepository.saveJob(jobId);
      }
      state = state.copyWith(
        jobs: state.jobs.map((j) {
          if (j.id == jobId) return j.copyWith(isSaved: !isSaved);
          return j;
        }).toList(),
      );
    } on Failure catch (_) {}
  }

  Future<void> searchJobs({
    required String query,
    String? category,
    String? location,
    String? jobType,
  }) async {
    state = state.copyWith(isLoading: true, searchQuery: query);
    try {
      final jobs = await _jobRepository.searchJobs(
        query: query,
        category: category,
        location: location,
        jobType: jobType,
      );
      state = state.copyWith(jobs: jobs, isLoading: false, failure: null);
    } on Failure catch (e) {
      state = state.copyWith(isLoading: false, failure: e);
    }
  }

  Future<void> refreshAll({
    double? latitude,
    double? longitude,
  }) async {
    await Future.wait([
      fetchJobs(refresh: true),
      fetchRecommendedJobs(),
      fetchUrgentJobs(),
      fetchLatestJobs(),
      if (latitude != null && longitude != null)
        fetchNearbyJobs(latitude: latitude, longitude: longitude),
      fetchCategories(),
      fetchTrendingSkills(),
    ]);
    await _refreshRecentlyViewed();
  }

  void setLoading(bool value) {
    state = state.copyWith(isLoading: value);
  }

  void setSelectedJob(JobModel? job) {
    state = state.copyWith(selectedJob: job);
  }

  void clearSearch() {
    state = state.copyWith(searchQuery: null, jobs: []);
  }

  void clearFailure() {
    state = state.copyWith(failure: null);
  }
}
