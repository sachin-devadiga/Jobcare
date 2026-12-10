import 'dart:convert';
import 'company_model.dart';

enum JobType {
  fullTime,
  partTime,
  contract,
  freelance,
  internship,
  temporary;

  String get value {
    switch (this) {
      case JobType.fullTime:
        return 'full_time';
      case JobType.partTime:
        return 'part_time';
      case JobType.contract:
        return 'contract';
      case JobType.freelance:
        return 'freelance';
      case JobType.internship:
        return 'internship';
      case JobType.temporary:
        return 'temporary';
    }
  }

  static JobType fromString(String value) {
    switch (value.toLowerCase()) {
      case 'full_time':
        return JobType.fullTime;
      case 'part_time':
        return JobType.partTime;
      case 'contract':
        return JobType.contract;
      case 'freelance':
        return JobType.freelance;
      case 'internship':
        return JobType.internship;
      case 'temporary':
        return JobType.temporary;
      default:
        return JobType.fullTime;
    }
  }
}

enum ShiftType {
  day,
  night,
  rotating,
  flexible;

  String get value {
    switch (this) {
      case ShiftType.day:
        return 'day';
      case ShiftType.night:
        return 'night';
      case ShiftType.rotating:
        return 'rotating';
      case ShiftType.flexible:
        return 'flexible';
    }
  }

  static ShiftType fromString(String value) {
    switch (value.toLowerCase()) {
      case 'day':
        return ShiftType.day;
      case 'night':
        return ShiftType.night;
      case 'rotating':
        return ShiftType.rotating;
      case 'flexible':
        return ShiftType.flexible;
      default:
        return ShiftType.day;
    }
  }
}

enum SalaryType {
  fixed,
  range,
  negotiable;

  String get value {
    switch (this) {
      case SalaryType.fixed:
        return 'fixed';
      case SalaryType.range:
        return 'range';
      case SalaryType.negotiable:
        return 'negotiable';
    }
  }

  static SalaryType fromString(String value) {
    switch (value.toLowerCase()) {
      case 'fixed':
        return SalaryType.fixed;
      case 'range':
        return SalaryType.range;
      case 'negotiable':
        return SalaryType.negotiable;
      default:
        return SalaryType.fixed;
    }
  }
}

enum JobUrgency {
  immediate,
  urgent,
  normal,
  flexible;

  String get value {
    switch (this) {
      case JobUrgency.immediate:
        return 'immediate';
      case JobUrgency.urgent:
        return 'urgent';
      case JobUrgency.normal:
        return 'normal';
      case JobUrgency.flexible:
        return 'flexible';
    }
  }

  static JobUrgency fromString(String value) {
    switch (value.toLowerCase()) {
      case 'immediate':
        return JobUrgency.immediate;
      case 'urgent':
        return JobUrgency.urgent;
      case 'normal':
        return JobUrgency.normal;
      case 'flexible':
        return JobUrgency.flexible;
      default:
        return JobUrgency.normal;
    }
  }
}

enum JobStatus {
  active,
  closed,
  paused,
  draft,
  expired;

  String get value {
    switch (this) {
      case JobStatus.active:
        return 'active';
      case JobStatus.closed:
        return 'closed';
      case JobStatus.paused:
        return 'paused';
      case JobStatus.draft:
        return 'draft';
      case JobStatus.expired:
        return 'expired';
    }
  }

  static JobStatus fromString(String value) {
    switch (value.toLowerCase()) {
      case 'active':
        return JobStatus.active;
      case 'closed':
        return JobStatus.closed;
      case 'paused':
        return JobStatus.paused;
      case 'draft':
        return JobStatus.draft;
      case 'expired':
        return JobStatus.expired;
      default:
        return JobStatus.active;
    }
  }
}

class JobModel {
  final String id;
  final String employerId;
  final String companyId;
  final String title;
  final String? description;
  final List<String>? responsibilities;
  final List<String>? requirements;
  final List<String>? preferredQualifications;
  final JobType jobType;
  final ShiftType shiftType;
  final SalaryType salaryType;
  final double? salaryMin;
  final double? salaryMax;
  final String? salaryCurrency;
  final String? salaryPeriod;
  final JobUrgency urgency;
  final JobStatus status;
  final String? experienceLevel;
  final int? experienceMin;
  final int? experienceMax;
  final String? educationRequired;
  final List<String>? requiredSkills;
  final List<String>? preferredSkills;
  final String? location;
  final double? latitude;
  final double? longitude;
  final String? city;
  final String? state;
  final String? pincode;
  final int openPositions;
  final int applicantsCount;
  final int viewsCount;
  final double? distanceKm;

  /// Education requirements as a list. The backend `education_required` is a
  /// JSON list; tolerate strings and lists in either shape.
  List<String> get educationRequiredList {
    final value = educationRequired;
    if (value == null || value.isEmpty) return const [];
    if (value.startsWith('[')) {
      try {
        final decoded = json.decode(value);
        if (decoded is List) return decoded.whereType<String>().toList();
      } catch (_) {}
      // Fallback: strip brackets/quotes of a python-ish list rendering
      return value
          .replaceAll(RegExp(r'[\[\]"]'), '')
          .split(',')
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();
    }
    return value.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
  }
  final String? categoryId;
  final String? categoryName;
  final List<String>? benefits;
  final String? applicationDeadline;
  final String? interviewProcess;
  final bool isRemote;
  final bool isFeatured;
  final bool isUrgent;
  final CompanyModel? company;
  final bool? isSaved;
  final bool? hasApplied;
  final DateTime createdAt;
  final DateTime updatedAt;

  const JobModel({
    required this.id,
    required this.employerId,
    required this.companyId,
    required this.title,
    this.description,
    this.responsibilities,
    this.requirements,
    this.preferredQualifications,
    this.jobType = JobType.fullTime,
    this.shiftType = ShiftType.day,
    this.salaryType = SalaryType.fixed,
    this.salaryMin,
    this.salaryMax,
    this.salaryCurrency,
    this.salaryPeriod,
    this.urgency = JobUrgency.normal,
    this.status = JobStatus.active,
    this.experienceLevel,
    this.experienceMin,
    this.experienceMax,
    this.educationRequired,
    this.requiredSkills,
    this.preferredSkills,
    this.location,
    this.latitude,
    this.longitude,
    this.city,
    this.state,
    this.pincode,
    this.openPositions = 1,
    this.applicantsCount = 0,
    this.viewsCount = 0,
    this.distanceKm,
    this.categoryId,
    this.categoryName,
    this.benefits,
    this.applicationDeadline,
    this.interviewProcess,
    this.isRemote = false,
    this.isFeatured = false,
    this.isUrgent = false,
    this.company,
    this.isSaved,
    this.hasApplied,
    required this.createdAt,
    required this.updatedAt,
  });

  factory JobModel.fromJson(Map<String, dynamic> json) {
    // The backend list serializer exposes company/category as UUIDs plus
    // *_name fields, while the detail serializer nests full objects.
    // Tolerate both shapes and treat missing values safely.
    String? asString(dynamic v) => v?.toString();
    // The API serialises DecimalField values as strings. Accept both numeric
    // and string forms so a list never fails to parse on a salary field.
    double? asDouble(dynamic v) {
      if (v == null) return null;
      if (v is num) return v.toDouble();
      return double.tryParse(v.toString());
    }
    int? asInt(dynamic v) {
      if (v == null) return null;
      if (v is num) return v.toInt();
      final text = v.toString();
      return int.tryParse(text) ?? double.tryParse(text)?.toInt();
    }
    List<String>? asStringList(dynamic v) {
      if (v is List) return v.whereType<String>().toList();
      if (v is String && v.isNotEmpty) {
        return v.split(',').map((s) => s.trim()).where((s) => s.isNotEmpty).toList();
      }
      return null;
    }

    final companyJson = json['company_details'] ?? json['company'];
    final categoryDetails = json['category_details'];

    return JobModel(
      id: json['id'].toString(),
      employerId: asString(json['employer_id'] ?? json['employer']) ?? '',
      companyId: asString(json['company_id'] ?? json['company']) ?? '',
      title: json['title']?.toString() ?? '',
      description: json['description']?.toString(),
      responsibilities: asStringList(json['responsibilities']),
      requirements: asStringList(json['requirements']),
      preferredQualifications: asStringList(json['preferred_qualifications']),
      jobType: JobType.fromString(json['job_type']?.toString() ?? 'full_time'),
      shiftType: ShiftType.fromString(json['shift_type']?.toString() ?? json['shift_timing']?.toString() ?? 'day'),
      salaryType: SalaryType.fromString(json['salary_type']?.toString() ?? 'fixed'),
      salaryMin: asDouble(json['salary_min']),
      salaryMax: asDouble(json['salary_max']),
      salaryCurrency: json['salary_currency']?.toString(),
      salaryPeriod: json['salary_period']?.toString(),
      urgency: JobUrgency.fromString(json['urgency']?.toString() ?? 'normal'),
      status: JobStatus.fromString(json['status']?.toString() ?? 'active'),
      experienceLevel: json['experience_level']?.toString(),
      experienceMin: asInt(json['experience_min']),
      experienceMax: asInt(json['experience_max']),
      requiredSkills: asStringList(json['required_skills'] ?? json['skills_required']),
      preferredSkills: asStringList(json['preferred_skills']),
      location: json['location']?.toString(),
      latitude: asDouble(json['latitude']),
      longitude: asDouble(json['longitude']),
      city: json['city']?.toString(),
      state: json['state']?.toString(),
      pincode: json['pincode']?.toString(),
      openPositions: asInt(json['open_positions'] ?? json['openings']) ?? 1,
      applicantsCount: asInt(json['applicants_count'] ?? json['application_count']) ?? 0,
      viewsCount: asInt(json['views_count'] ?? json['views']) ?? 0,
      distanceKm: asDouble(json['distance'] ?? json['distance_km']),
      educationRequired: json['education_required'] is List
          ? (json['education_required'] as List).map((e) => e.toString()).toList().join(', ')
          : json['education_required']?.toString(),
      categoryId: asString(json['category_id'] ?? json['category']),
      categoryName: asString(json['category_name']) ??
          ((categoryDetails is Map<String, dynamic>) ? categoryDetails['name']?.toString() : null),
      benefits: asStringList(json['benefits']),
      applicationDeadline: json['application_deadline']?.toString() ?? asString(json['expires_at']),
      interviewProcess: json['interview_process']?.toString(),
      isRemote: json['is_remote'] as bool? ?? false,
      isFeatured: json['is_featured'] as bool? ?? false,
      isUrgent: json['is_urgent'] as bool? ?? false,
      company: (companyJson is Map<String, dynamic>) ? CompanyModel.fromJson(companyJson) : null,
      isSaved: json['is_saved'] as bool?,
      hasApplied: json['has_applied'] as bool?,
      createdAt: DateTime.tryParse(json['created_at']?.toString() ?? '') ?? DateTime.now(),
      updatedAt: DateTime.tryParse(json['updated_at']?.toString() ?? '') ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'employer_id': employerId,
    'company_id': companyId,
    'title': title,
    'description': description,
    'responsibilities': responsibilities,
    'requirements': requirements,
    'preferred_qualifications': preferredQualifications,
    'job_type': jobType.value,
    'shift_type': shiftType.value,
    'salary_type': salaryType.value,
    'salary_min': salaryMin,
    'salary_max': salaryMax,
    'salary_currency': salaryCurrency,
    'salary_period': salaryPeriod,
    'urgency': urgency.value,
    'status': status.value,
    'experience_level': experienceLevel,
    'experience_min': experienceMin,
    'experience_max': experienceMax,
    'education_required': educationRequired,
    'required_skills': requiredSkills,
    'preferred_skills': preferredSkills,
    'location': location,
    'latitude': latitude,
    'longitude': longitude,
    'city': city,
    'state': state,
    'pincode': pincode,
    'open_positions': openPositions,
    'applicants_count': applicantsCount,
    'views_count': viewsCount,
    if (distanceKm != null) 'distance_km': distanceKm,
    'category_id': categoryId,
    'category_name': categoryName,
    'benefits': benefits,
    'application_deadline': applicationDeadline,
    'interview_process': interviewProcess,
    'is_remote': isRemote,
    'is_featured': isFeatured,
    'is_urgent': isUrgent,
    'company': company?.toJson(),
    'is_saved': isSaved,
    'has_applied': hasApplied,
    'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };

  String toJsonString() => json.encode(toJson());

  factory JobModel.fromJsonString(String str) =>
      JobModel.fromJson(json.decode(str) as Map<String, dynamic>);

  JobModel copyWith({
    String? id,
    String? employerId,
    String? companyId,
    String? title,
    String? description,
    List<String>? responsibilities,
    List<String>? requirements,
    List<String>? preferredQualifications,
    JobType? jobType,
    ShiftType? shiftType,
    SalaryType? salaryType,
    double? salaryMin,
    double? salaryMax,
    String? salaryCurrency,
    String? salaryPeriod,
    JobUrgency? urgency,
    JobStatus? status,
    String? experienceLevel,
    int? experienceMin,
    int? experienceMax,
    String? educationRequired,
    List<String>? requiredSkills,
    List<String>? preferredSkills,
    String? location,
    double? latitude,
    double? longitude,
    String? city,
    String? state,
    String? pincode,
    int? openPositions,
    int? applicantsCount,
    int? viewsCount,
    double? distanceKm,
    String? categoryId,
    String? categoryName,
    List<String>? benefits,
    String? applicationDeadline,
    String? interviewProcess,
    bool? isRemote,
    bool? isFeatured,
    bool? isUrgent,
    CompanyModel? company,
    bool? isSaved,
    bool? hasApplied,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return JobModel(
      id: id ?? this.id,
      employerId: employerId ?? this.employerId,
      companyId: companyId ?? this.companyId,
      title: title ?? this.title,
      description: description ?? this.description,
      responsibilities: responsibilities ?? this.responsibilities,
      requirements: requirements ?? this.requirements,
      preferredQualifications:
          preferredQualifications ?? this.preferredQualifications,
      jobType: jobType ?? this.jobType,
      shiftType: shiftType ?? this.shiftType,
      salaryType: salaryType ?? this.salaryType,
      salaryMin: salaryMin ?? this.salaryMin,
      salaryMax: salaryMax ?? this.salaryMax,
      salaryCurrency: salaryCurrency ?? this.salaryCurrency,
      salaryPeriod: salaryPeriod ?? this.salaryPeriod,
      urgency: urgency ?? this.urgency,
      status: status ?? this.status,
      experienceLevel: experienceLevel ?? this.experienceLevel,
      experienceMin: experienceMin ?? this.experienceMin,
      experienceMax: experienceMax ?? this.experienceMax,
      educationRequired: educationRequired ?? this.educationRequired,
      requiredSkills: requiredSkills ?? this.requiredSkills,
      preferredSkills: preferredSkills ?? this.preferredSkills,
      location: location ?? this.location,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      city: city ?? this.city,
      state: state ?? this.state,
      pincode: pincode ?? this.pincode,
      openPositions: openPositions ?? this.openPositions,
      applicantsCount: applicantsCount ?? this.applicantsCount,
      viewsCount: viewsCount ?? this.viewsCount,
      distanceKm: distanceKm ?? this.distanceKm,
      categoryId: categoryId ?? this.categoryId,
      categoryName: categoryName ?? this.categoryName,
      benefits: benefits ?? this.benefits,
      applicationDeadline: applicationDeadline ?? this.applicationDeadline,
      interviewProcess: interviewProcess ?? this.interviewProcess,
      isRemote: isRemote ?? this.isRemote,
      isFeatured: isFeatured ?? this.isFeatured,
      isUrgent: isUrgent ?? this.isUrgent,
      company: company ?? this.company,
      isSaved: isSaved ?? this.isSaved,
      hasApplied: hasApplied ?? this.hasApplied,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }
}
