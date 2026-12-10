import 'package:dio/dio.dart';
import '../core/error.dart';
import 'api_service.dart';
import '../models/application_model.dart';

Map<String, dynamic> _payload(Response<dynamic> response) {
  final data = response.data as Map<String, dynamic>;
  final inner = data['data'];
  return inner is Map<String, dynamic> ? inner : data;
}

class ApplicationService {
  final ApiService _apiService;

  ApplicationService(this._apiService);

  Future<ApplicationModel> apply({
    required String jobId,
    String? coverLetter,
    String? resumeUrl,
    String? voiceResumeUrl,
  }) async {
    try {
      final response = await _apiService.post(
        'applications/apply/',
        data: {
          'job_id': jobId,
          'cover_letter': coverLetter,
          'resume_url': resumeUrl,
          'voice_resume_url': voiceResumeUrl,
        },
      );
      final payload = _payload(response);
      return ApplicationModel.fromJson(
        (payload['application'] as Map<String, dynamic>?) ?? payload,
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<ApplicationModel>> getApplications({
    int page = 1,
    int limit = 20,
    String? status,
  }) async {
    try {
      final queryParams = <String, dynamic>{
        'page': page,
        'per_page': limit,
      };
      if (status != null) queryParams['status'] = status;

      final response = await _apiService.get(
        'applications/my-applications/',
        queryParameters: queryParams,
      );
      final payload = _payload(response);
      final applications = (payload['results'] ?? payload['applications']) as List<dynamic>? ?? [];
      return applications
          .map((e) => ApplicationModel.fromJson(e as Map<String, dynamic>))
          .toList();
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<ApplicationModel> getApplicationById(String id) async {
    try {
      final response = await _apiService.get('applications/$id/');
      final payload = _payload(response);
      return ApplicationModel.fromJson(
        (payload['application'] as Map<String, dynamic>?) ?? payload,
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> withdrawApplication(String id) async {
    try {
      await _apiService.put('applications/$id/withdraw/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<ApplicationModel> getApplicationForJob(String jobId) async {
    try {
      final response = await _apiService.get('applications/job/$jobId/');
      final payload = _payload(response);
      final results = (payload['results'] as List<dynamic>?) ?? [];
      final first = results.isNotEmpty
          ? results.first as Map<String, dynamic>
          : (payload['application'] as Map<String, dynamic>?) ?? payload;
      return ApplicationModel.fromJson(first);
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<bool> hasApplied(String jobId) async {
    try {
      final response = await _apiService.get('applications/job/$jobId/');
      final payload = _payload(response);
      final results = (payload['results'] as List<dynamic>?) ?? [];
      return results.isNotEmpty || payload['has_applied'] == true;
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<int> getApplicationCount({String? status}) async {
    try {
      final queryParams = <String, dynamic>{'per_page': 1};
      if (status != null) queryParams['status'] = status;
      final response = await _apiService.get(
        'applications/my-applications/',
        queryParameters: queryParams,
      );
      final payload = _payload(response);
      return (payload['count'] as num?)?.toInt() ?? 0;
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<List<ApplicationModel>> getInterviews({
    int page = 1,
    int limit = 20,
  }) async {
    return getApplications(
      page: page,
      limit: limit,
      status: 'interview_scheduled',
    );
  }

  Future<void> updateApplicationStatus({
    required String id,
    required String status,
    String? feedback,
    int? rating,
  }) async {
    try {
      await _apiService.put(
        'applications/$id/status/',
        data: {
          'status': status,
          'feedback': feedback,
          'rating': rating,
        },
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }
}
