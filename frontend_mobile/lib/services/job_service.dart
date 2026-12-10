import 'package:dio/dio.dart';

import 'api_service.dart';
import '../core/error.dart';
import '../models/category_model.dart';
import '../models/job_model.dart';
import '../models/job_search_filters.dart';

/// Job API service.
///
/// Response contract (Django backend):
/// `{"success": bool, "data": <payload>}` — list endpoints return
/// `data.results` (paginated), single objects return the object itself
/// under `data`.
class JobService {
  final ApiService _apiService;

  JobService(this._apiService);

  /// Extracts the `data` payload from the standard `{success, data}` envelope.
  Map<String, dynamic> _payload(Response response) {
    final body = response.data;
    if (body is Map<String, dynamic>) {
      final payload = body['data'];
      if (payload is Map<String, dynamic>) return payload;
    }
    return <String, dynamic>{};
  }

  /// Extracts the job list from a paginated payload (`results` key).
  List<dynamic> _results(Map<String, dynamic> payload) {
    final list = payload['results'] ?? payload['jobs'] ?? const [];
    return list is List ? list : const [];
  }

  List<JobModel> _toJobs(List<dynamic> list) =>
      list.whereType<Map<String, dynamic>>().map(JobModel.fromJson).toList();

  /// Maps client-friendly sort keys to backend `ordering` field names.
  String? _mapSortBy(String? sortBy) {
    switch (sortBy) {
      case 'latest':
      case 'newest':
        return '-created_at';
      case 'salary_high':
      case 'salary_desc':
        return '-salary_min';
      case 'salary_low':
      case 'salary_asc':
        return 'salary_min';
      case 'relevant':
      case 'relevance':
        return '-is_featured';
      default:
        return null;
    }
  }

  Future<List<JobModel>> getJobs({
    int page = 1,
    int limit = 20,
    String? category,
    String? search,
    String? location,
    String? jobType,
    String? experienceLevel,
    double? salaryMin,
    double? salaryMax,
    String? sortBy,
    double? latitude,
    double? longitude,
    double? radiusKm,
  }) async {
    try {
      final queryParams = <String, dynamic>{
        'page': page,
        'limit': limit,
      };
      if (category != null) queryParams['category'] = category;
      if (search != null && search.isNotEmpty) queryParams['search'] = search;
      if (location != null && location.isNotEmpty) queryParams['city'] = location;
      if (jobType != null) queryParams['job_type'] = jobType;
      if (salaryMin != null) queryParams['salary_min'] = salaryMin;
      if (salaryMax != null) queryParams['salary_max'] = salaryMax;
      final ordering = _mapSortBy(sortBy);
      if (ordering != null) queryParams['ordering'] = ordering;

      final response = await _apiService.get(
        '/jobs/',
        queryParameters: queryParams,
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<JobModel> getJobById(String id) async {
    try {
      final response = await _apiService.get('jobs/$id/');
      final payload = _payload(response);
      final jobJson = (payload['job'] is Map<String, dynamic>)
          ? payload['job'] as Map<String, dynamic>
          : payload;
      return JobModel.fromJson(jobJson);
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<JobModel>> getRecommendedJobs({int limit = 10}) async {
    try {
      final response = await _apiService.get(
        '/jobs/recommended/',
        queryParameters: {'limit': limit},
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<JobModel>> getNearbyJobs({
    required double latitude,
    required double longitude,
    double radiusKm = 10,
    int limit = 20,
  }) async {
    try {
      final response = await _apiService.get(
        '/jobs/nearby/',
        queryParameters: {
          'latitude': latitude,
          'longitude': longitude,
          'radius': radiusKm,
          'limit': limit,
        },
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<JobModel>> getSavedJobs({int page = 1, int limit = 20}) async {
    try {
      final response = await _apiService.get(
        '/jobs/saved/',
        queryParameters: {'page': page, 'limit': limit},
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> saveJob(String jobId) async {
    try {
      await _apiService.post('jobs/$jobId/save/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> unsaveJob(String jobId) async {
    try {
      await _apiService.delete('jobs/$jobId/save/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<JobModel>> searchJobs({
    required String query,
    int page = 1,
    int limit = 20,
    String? category,
    String? location,
    String? jobType,
  }) async {
    try {
      final queryParams = <String, dynamic>{
        'query': query,
        'page': page,
        'limit': limit,
      };
      if (category != null && category.isNotEmpty) queryParams['category'] = category;
      if (location != null && location.isNotEmpty) queryParams['location'] = location;
      if (jobType != null && jobType.isNotEmpty) queryParams['job_type'] = jobType;

      final response = await _apiService.get(
        '/jobs/search/',
        queryParameters: queryParams,
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  /// Structured search against `/jobs/search/` using the full filter set
  /// (salary range, experience, education, fresher/remote/urgent flags,
  /// distance sort) — one-to-one with the backend query parameters.
  Future<List<JobModel>> searchWithFilters(
    JobSearchFilters filters, {
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _apiService.get(
        '/jobs/search/',
        queryParameters: filters.toQueryParams(page: page, limit: limit),
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  /// Urgent hiring jobs — `/jobs/?status=active` filtered by the urgent
  /// flag on the backend urgent filter endpoint.
  Future<List<JobModel>> getUrgentJobs({int limit = 10}) async {
    try {
      final response = await _apiService.get(
        '/jobs/search/',
        queryParameters: {'urgent': 'true', 'sort_by': 'latest', 'limit': limit},
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  /// Latest jobs (used by the home screen's "new near you" rail).
  Future<List<JobModel>> getLatestJobs({int limit = 10}) async {
    try {
      final response = await _apiService.get(
        '/jobs/search/',
        queryParameters: {'sort_by': 'latest', 'limit': limit},
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<CategoryModel>> getCategories() async {
    try {
      final response = await _apiService.get('jobs/categories/');
      final body = response.data;
      // CategoryListView returns the list directly inside `data`.
      final List<dynamic> categories = (body is Map<String, dynamic>)
          ? ((body['data'] is List)
              ? body['data'] as List<dynamic>
              : (((body['data'] as Map<String, dynamic>?)?['results']) ?? const []))
          : const [];
      return categories
          .whereType<Map<String, dynamic>>()
          .map(CategoryModel.fromJson)
          .toList();
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<JobModel>> getJobsByCategory(
    String categoryId, {
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _apiService.get(
        'jobs/categories/$categoryId/jobs/',
        queryParameters: {'page': page, 'limit': limit},
      );
      return _toJobs(_results(_payload(response)));
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<String>> getTrendingSkills() async {
    try {
      final response = await _apiService.get('jobs/trending-skills/');
      final payload = _payload(response);
      final skills = payload['skills'] ?? const [];
      return skills is List ? skills.whereType<String>().toList() : <String>[];
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> reportJob(String jobId, {String? reason}) async {
    try {
      await _apiService.post(
        '/jobs/$jobId/report/',
        data: {'reason': reason ?? 'other'},
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<int> getJobApplicantsCount(String jobId) async {
    try {
      final response = await _apiService.get('jobs/$jobId/applicants-count/');
      final payload = _payload(response);
      return (payload['count'] as num?)?.toInt() ?? 0;
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }
}
