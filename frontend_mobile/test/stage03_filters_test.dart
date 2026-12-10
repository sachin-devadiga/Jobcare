import 'package:flutter_test/flutter_test.dart';
import 'package:jobcare_voice/models/job_search_filters.dart';
import 'package:jobcare_voice/models/job_model.dart';
import 'package:jobcare_voice/models/voice_search_result.dart';

void main() {
  group('JobSearchFilters', () {
    test('empty filters produce minimal query params', () {
      final filters = const JobSearchFilters();
      final params = filters.toQueryParams();
      expect(params['page'], 1);
      expect(params['sort_by'], 'relevant');
      expect(params.containsKey('fresher'), false);
      expect(params.containsKey('remote'), false);
      expect(params.containsKey('urgent'), false);
    });

    test('full filter set maps one-to-one to backend query params', () {
      const filters = JobSearchFilters(
        query: 'driver',
        categoryId: 'cat-1',
        location: 'Bangalore',
        jobType: 'full_time',
        salaryMin: 20000,
        salaryMax: 50000,
        experienceYears: 2,
        education: 'ITI',
        fresherOnly: false,
        remoteOnly: true,
        urgentOnly: true,
        sortBy: 'salary_high',
      );
      final params = filters.toQueryParams(page: 3, limit: 15);
      expect(params['query'], 'driver');
      expect(params['search'], 'driver');
      expect(params['category_id'], 'cat-1');
      expect(params['location'], 'Bangalore');
      expect(params['job_type'], 'full_time');
      expect(params['salary_min'], 20000);
      expect(params['salary_max'], 50000);
      expect(params['experience'], 2);
      expect(params['education'], 'ITI');
      expect(params['remote'], 'true');
      expect(params['urgent'], 'true');
      expect(params['sort_by'], 'salary_high');
      expect(params['page'], 3);
      expect(params['limit'], 15);
    });

    test('distance sort requires coordinates', () {
      const filters = JobSearchFilters(sortBy: 'distance');
      expect(filters.toQueryParams()['sort_by'], 'relevant');

      const filters2 = JobSearchFilters(
        sortBy: 'distance',
        latitude: 12.97,
        longitude: 77.59,
      );
      expect(filters2.toQueryParams()['sort_by'], 'distance');
      expect(filters2.toQueryParams()['latitude'], 12.97);
    });

    test('activeCount counts only set filters', () {
      const empty = JobSearchFilters();
      expect(empty.activeCount, 0);
      const filled = JobSearchFilters(
        query: 'driver',
        remoteOnly: true,
        fresherOnly: true,
        sortBy: 'latest',
      );
      expect(filled.activeCount, 4);
      expect(filled.isEmpty, false);
    });

    test('copyWith clear flags reset values', () {
      const original = JobSearchFilters(
        location: 'Pune',
        salaryMin: 10000,
        experienceYears: 3,
      );
      final cleared = original.copyWith(
        clearLocation: true,
        clearSalary: true,
        clearExperience: true,
      );
      expect(cleared.location, isNull);
      expect(cleared.salaryMin, isNull);
      expect(cleared.experienceYears, isNull);
    });
  });

  group('VoiceSearchResult', () {
    test('parses jobs and filters from backend payload', () {
      final result = VoiceSearchResult.fromJson({
        'query': 'driver job',
        'language': 'en',
        'filters_applied': {
          'city': 'Bangalore',
          'salary_min': 20000,
          'remote': true,
          'urgent': true,
        },
        'results_count': 1,
        'jobs': [
          {
            'id': 'j1',
            'title': 'Driver',
            'company_name': 'Acme',
            'city': 'Bangalore',
            'salary_min': 20000,
            'salary_max': 25000,
            'created_at': '2024-01-01T00:00:00Z',
            'updated_at': '2024-01-01T00:00:00Z',
          }
        ],
      });
      expect(result.resultsCount, 1);
      expect(result.jobs.length, 1);
      expect(result.jobs.first.title, 'Driver');
      final chips = result.displayChips();
      expect(chips.any((c) => c.$1 == 'location' && c.$2 == 'Bangalore'), true);
      expect(chips.any((c) => c.$1 == 'salary' && c.$2.contains('20,000')), true);
      expect(chips.any((c) => c.$1 == 'remote'), true);
      expect(chips.any((c) => c.$1 == 'urgent'), true);
    });

    test('empty payload is tolerated', () {
      final result = VoiceSearchResult.fromJson({});
      expect(result.resultsCount, 0);
      expect(result.jobs, isEmpty);
      expect(result.displayChips(), isEmpty);
    });
  });

  group('JobModel Stage-03 parsing', () {
    test('education_required list is flattened for display', () {
      final job = JobModel.fromJson({
        'id': 'j2',
        'title': 'Welder',
        'education_required': ['10th pass', 'ITI'],
        'created_at': '2024-01-01T00:00:00Z',
        'updated_at': '2024-01-01T00:00:00Z',
      });
      expect(job.educationRequiredList, contains('10th pass'));
      expect(job.educationRequiredList, contains('ITI'));
    });

    test('distance and views are parsed when present', () {
      final job = JobModel.fromJson({
        'id': 'j3',
        'title': 'Delivery',
        'views_count': 120,
        'distance': 3.5,
        'created_at': '2024-01-01T00:00:00Z',
        'updated_at': '2024-01-01T00:00:00Z',
      });
      expect(job.viewsCount, 120);
      expect(job.distanceKm, 3.5);
    });
  });
}
