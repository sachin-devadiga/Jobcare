/// Immutable filter set for the job search / jobs screen.
///
/// Mirrors the backend `JobSearchView` query parameters exactly so the UI
/// never sends a parameter the API would ignore.
class JobSearchFilters {
  final String? query;
  final String? categoryId;
  final String? location; // city/state/location text
  final String? jobType; // full_time / part_time / contract / internship
  final double? salaryMin; // jobs paying at least this much (salary_max >= value)
  final double? salaryMax;
  final int? experienceYears; // candidate's years of experience
  final String? education; // matched inside education_required
  final bool fresherOnly;
  final bool remoteOnly; // work from home
  final bool urgentOnly;
  final String sortBy; // relevance | latest | salary_high | salary_low | distance
  final double? latitude; // required for distance sort
  final double? longitude;
  final double? radiusKm;

  const JobSearchFilters({
    this.query,
    this.categoryId,
    this.location,
    this.jobType,
    this.salaryMin,
    this.salaryMax,
    this.experienceYears,
    this.education,
    this.fresherOnly = false,
    this.remoteOnly = false,
    this.urgentOnly = false,
    this.sortBy = 'relevance',
    this.latitude,
    this.longitude,
    this.radiusKm,
  });

  bool get isEmpty =>
      (query == null || query!.isEmpty) &&
      categoryId == null &&
      (location == null || location!.isEmpty) &&
      (jobType == null || jobType == 'all') &&
      salaryMin == null &&
      salaryMax == null &&
      experienceYears == null &&
      (education == null || education!.isEmpty) &&
      !fresherOnly &&
      !remoteOnly &&
      !urgentOnly &&
      sortBy == 'relevance';

  int get activeCount {
    var count = 0;
    if (query != null && query!.isNotEmpty) count++;
    if (categoryId != null) count++;
    if (location != null && location!.isNotEmpty) count++;
    if (jobType != null && jobType != 'all') count++;
    if (salaryMin != null || salaryMax != null) count++;
    if (experienceYears != null) count++;
    if (education != null && education!.isNotEmpty) count++;
    if (fresherOnly) count++;
    if (remoteOnly) count++;
    if (urgentOnly) count++;
    if (sortBy != 'relevance') count++;
    return count;
  }

  /// Query parameters accepted by the backend `/jobs/search/` endpoint.
  Map<String, dynamic> toQueryParams({int page = 1, int limit = 20}) {
    final params = <String, dynamic>{
      'page': page,
      'limit': limit,
    };
    if (query != null && query!.isNotEmpty) {
      params['query'] = query;
      params['search'] = query;
    }
    if (categoryId != null && categoryId!.isNotEmpty) params['category_id'] = categoryId;
    if (location != null && location!.isNotEmpty) params['location'] = location;
    if (jobType != null && jobType != 'all') params['job_type'] = jobType;
    if (salaryMin != null) params['salary_min'] = salaryMin;
    if (salaryMax != null) params['salary_max'] = salaryMax;
    if (experienceYears != null) params['experience'] = experienceYears;
    if (education != null && education!.isNotEmpty) params['education'] = education;
    if (fresherOnly) params['fresher'] = 'true';
    if (remoteOnly) params['remote'] = 'true';
    if (urgentOnly) params['urgent'] = 'true';
    switch (sortBy) {
      case 'latest':
        params['sort_by'] = 'latest';
        break;
      case 'salary_high':
        params['sort_by'] = 'salary_high';
        break;
      case 'salary_low':
        params['sort_by'] = 'salary_low';
        break;
      case 'distance':
        if (latitude != null && longitude != null) {
          params['sort_by'] = 'distance';
          params['latitude'] = latitude;
          params['longitude'] = longitude;
        } else {
          // Distance sort without coordinates falls back to relevance.
          params['sort_by'] = 'relevant';
        }
        break;
      default:
        params['sort_by'] = 'relevant';
        break;
    }
    if (radiusKm != null) params['radius'] = radiusKm;
    return params;
  }

  JobSearchFilters copyWith({
    String? query,
    String? categoryId,
    String? location,
    String? jobType,
    double? salaryMin,
    double? salaryMax,
    int? experienceYears,
    String? education,
    bool? fresherOnly,
    bool? remoteOnly,
    bool? urgentOnly,
    String? sortBy,
    double? latitude,
    double? longitude,
    double? radiusKm,
    bool clearLocation = false,
    bool clearSalary = false,
    bool clearExperience = false,
    bool clearEducation = false,
  }) {
    return JobSearchFilters(
      query: query ?? this.query,
      categoryId: categoryId ?? this.categoryId,
      location: clearLocation ? null : (location ?? this.location),
      jobType: jobType ?? this.jobType,
      salaryMin: clearSalary ? null : (salaryMin ?? this.salaryMin),
      salaryMax: clearSalary ? null : (salaryMax ?? this.salaryMax),
      experienceYears: clearExperience ? null : (experienceYears ?? this.experienceYears),
      education: clearEducation ? null : (education ?? this.education),
      fresherOnly: fresherOnly ?? this.fresherOnly,
      remoteOnly: remoteOnly ?? this.remoteOnly,
      urgentOnly: urgentOnly ?? this.urgentOnly,
      sortBy: sortBy ?? this.sortBy,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      radiusKm: radiusKm ?? this.radiusKm,
    );
  }
}
