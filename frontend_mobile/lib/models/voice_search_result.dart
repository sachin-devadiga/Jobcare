import 'job_model.dart';

/// Structured result of the backend `/voice/search/` endpoint:
/// the spoken query, the real filters parsed out of it, and the matched jobs.
class VoiceSearchResult {
  final String query;
  final String language;
  final Map<String, dynamic> filtersApplied;
  final int resultsCount;
  final List<JobModel> jobs;

  const VoiceSearchResult({
    required this.query,
    required this.language,
    this.filtersApplied = const {},
    this.resultsCount = 0,
    this.jobs = const [],
  });

  factory VoiceSearchResult.fromJson(Map<String, dynamic> json) {
    final jobsRaw = json['jobs'];
    return VoiceSearchResult(
      query: json['query']?.toString() ?? '',
      language: json['language']?.toString() ?? 'hi',
      filtersApplied: Map<String, dynamic>.from(json['filters_applied'] ?? const {}),
      resultsCount: (json['results_count'] as num?)?.toInt() ?? 0,
      jobs: jobsRaw is List
          ? jobsRaw
              .whereType<Map<String, dynamic>>()
              .map(JobModel.fromJson)
              .toList()
          : const [],
    );
  }

  /// Human-readable chips, e.g. city → "Bangalore", salary_min → "₹20,000+".
  List<(String, String)> displayChips() {
    final chips = <(String, String)>[];
    final city = filtersApplied['city'];
    if (city != null && city.toString().isNotEmpty) {
      chips.add(('location', city.toString()));
    }
    final salaryMin = filtersApplied['salary_min'];
    if (salaryMin != null) {
      final value = (salaryMin as num).toInt();
      chips.add(('salary', '₹${value.toString().replaceAllMapped(
          RegExp(r'\B(?=(\d{3})+(?!\d))'), (m) => ',')}+'));
    }
    final salaryMax = filtersApplied['salary_max'];
    if (salaryMax != null) {
      final value = (salaryMax as num).toInt();
      chips.add(('salary_max', '₹${value.toString().replaceAllMapped(
          RegExp(r'\B(?=(\d{3})+(?!\d))'), (m) => ',')}'));
    }
    if (filtersApplied['fresher'] == true) chips.add(('fresher', 'Fresher'));
    if (filtersApplied['remote'] == true) chips.add(('remote', 'WFH'));
    if (filtersApplied['urgent'] == true) chips.add(('urgent', 'Urgent'));
    final experience = filtersApplied['experience_years'];
    if (experience != null) {
      chips.add(('experience', '${experience}y'));
    }
    final jobType = filtersApplied['job_type'];
    if (jobType != null && jobType.toString().isNotEmpty) {
      chips.add(('job_type', jobType.toString().replaceAll('_', ' ')));
    }
    return chips;
  }
}
