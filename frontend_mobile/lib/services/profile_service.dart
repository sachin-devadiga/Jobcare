import 'package:dio/dio.dart';
import '../core/error.dart';
import 'api_service.dart';
import '../models/employee_profile_model.dart';
import '../models/employer_profile_model.dart';

class ProfileService {
  final ApiService _apiService;

  ProfileService(this._apiService);

  Future<EmployeeProfileModel> getEmployeeProfile() async {
    try {
      // Do not prefix API paths with '/': doing so drops the 'api/v1/' part
      // of the configured base URL on Android.
      final response = await _apiService.get('users/profile/');
      final data = response.data as Map<String, dynamic>;
      return EmployeeProfileModel.fromJson(data['data'] as Map<String, dynamic>);
    } on DioException catch (e) {
      if (e.type == DioExceptionType.connectionError ||
          e.type == DioExceptionType.connectionTimeout ||
          e.type == DioExceptionType.sendTimeout ||
          e.type == DioExceptionType.receiveTimeout) {
        final now = DateTime.now();
        return EmployeeProfileModel(
          id: '',
          userId: '',
          createdAt: now,
          updatedAt: now,
        );
      }
      throw handleException(e.error);
    }
  }

  Future<EmployerProfileModel> getEmployerProfile() async {
    try {
      final response = await _apiService.get('employers/profile/');
      final data = response.data as Map<String, dynamic>;
      final profile = data['data'] as Map<String, dynamic>? ?? data;
      return EmployerProfileModel.fromJson(profile);
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<EmployeeProfileModel> updateEmployeeProfile({
    String? fullName,
    String? phone,
    String? bio,
    String? dateOfBirth,
    String? gender,
    String? address,
    String? city,
    String? state,
    String? pincode,
    double? latitude,
    double? longitude,
    List<String>? skills,
    List<String>? languages,
    int? experienceYears,
    List<Map<String, dynamic>>? education,
    List<Map<String, dynamic>>? experiences,
    String? expectedSalary,
    String? preferredJobType,
    List<String>? preferredLocations,
    bool? isAvailable,
    String? noticePeriod,
  }) async {
    try {
      final body = <String, dynamic>{};
      if (fullName != null) body['full_name'] = fullName;
      if (dateOfBirth != null) body['date_of_birth'] = dateOfBirth;
      if (gender != null) body['gender'] = gender;
      if (address != null) body['address'] = address;
      if (city != null) body['city'] = city;
      if (state != null) body['state'] = state;
      if (pincode != null) body['pincode'] = pincode;
      if (latitude != null) body['latitude'] = latitude;
      if (longitude != null) body['longitude'] = longitude;
      if (skills != null) body['skills'] = skills;
      if (languages != null) body['languages'] = languages;
      if (experienceYears != null) body['experience_years'] = experienceYears;
      if (education != null) body['education'] = education;
      if (experiences != null) body['experiences'] = experiences;
      if (expectedSalary != null) body['expected_salary'] = expectedSalary;
      if (preferredJobType != null) body['preferred_job_categories'] = [preferredJobType];
      if (preferredLocations != null) {
        body['preferred_locations'] = preferredLocations;
      }
      if (isAvailable != null) body['availability'] = isAvailable ? 'immediate' : 'not_available';
      if (noticePeriod != null && noticePeriod.isNotEmpty) body['availability'] = 'notice_period';

      final response = await _apiService.patch(
        'users/profile/',
        data: body,
      );
      final data = response.data as Map<String, dynamic>;
      return EmployeeProfileModel.fromJson(data['data'] as Map<String, dynamic>);
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<EmployerProfileModel> updateEmployerProfile({
    String? fullName,
    String? designation,
    String? phone,
    String? companyId,
    String? companyName,
  }) async {
    try {
      final body = <String, dynamic>{};
      if (fullName != null) body['full_name'] = fullName;
      if (designation != null) body['designation'] = designation;
      if (phone != null) body['phone'] = phone;
      if (companyId != null) body['company_id'] = companyId;
      if (companyName != null) body['company_name'] = companyName;

      final response = await _apiService.patch(
        'employers/profile/',
        data: body,
      );
      final data = response.data as Map<String, dynamic>;
      final profile = data['data'] as Map<String, dynamic>? ?? data;
      return EmployerProfileModel.fromJson(profile);
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  /// Generates the branded PDF resume from the profile on the backend and
  /// attaches it to the profile. Returns the download URL.
  Future<String> generateResumePdf() async {
    try {
      final response = await _apiService.post('users/profile/resume-pdf/');
      final data = response.data as Map<String, dynamic>;
      final payload = data['data'] as Map<String, dynamic>? ?? data;
      return payload['resume_url'] as String? ?? '';
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<String> uploadProfileImage(String filePath) async {
    try {
      final formData = FormData.fromMap({
        'avatar': await MultipartFile.fromFile(filePath),
      });
      final response = await _apiService.upload(
        'users/profile/avatar/',
        data: formData,
      );
      final data = response.data as Map<String, dynamic>;
      final profile = data['data'] as Map<String, dynamic>;
      return profile['profile_image'] as String? ?? '';
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<String> uploadResume(String filePath) async {
    try {
      final formData = FormData.fromMap({
        'resume': await MultipartFile.fromFile(filePath),
      });
      final response = await _apiService.upload(
        'users/profile/resume/',
        data: formData,
      );
      final data = response.data as Map<String, dynamic>;
      final payload = data['data'] as Map<String, dynamic>? ?? data;
      return payload['resume_url'] as String? ?? '';
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<String> uploadVoiceResume(String filePath) async {
    try {
      final formData = FormData.fromMap({
        'voice_resume': await MultipartFile.fromFile(
          filePath,
          filename: 'voice_resume.wav',
        ),
      });
      final response = await _apiService.upload(
        'users/profile/voice-resume/',
        data: formData,
      );
      final data = response.data as Map<String, dynamic>;
      final payload = data['data'] as Map<String, dynamic>? ?? data;
      return payload['voice_resume_url'] as String? ?? '';
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> deleteResume() async {
    try {
      // The backend clears both resume and voice-resume on this endpoint.
      await _apiService.delete('users/profile/voice-resume/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> deleteVoiceResume() async {
    try {
      await _apiService.delete('users/profile/voice-resume/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> addExperience(Map<String, dynamic> experience) async {
    try {
      await _apiService.post(
        'users/profile/experience/',
        data: experience,
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> updateExperience(String id, Map<String, dynamic> experience) async {
    try {
      await _apiService.put(
        'users/profile/experience/$id/',
        data: experience,
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> deleteExperience(String id) async {
    try {
      await _apiService.delete('users/profile/experience/$id/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> addEducation(Map<String, dynamic> education) async {
    try {
      await _apiService.post(
        'users/profile/education/',
        data: education,
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> updateEducation(String id, Map<String, dynamic> education) async {
    try {
      await _apiService.put(
        'users/profile/education/$id/',
        data: education,
      );
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }

  Future<void> deleteEducation(String id) async {
    try {
      await _apiService.delete('users/profile/education/$id/');
    } on DioException catch (e) {
      throw handleException(e.error);
    }
  }
}

