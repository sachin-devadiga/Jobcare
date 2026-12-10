"""Stage 03 — Employee Mobile App: backend capability tests.

Covers the additive backend pieces the mobile employee app consumes:
  1. Rich job-search filters (salary/experience/education/fresher/remote/urgent/distance)
  2. Structured voice-search filter extraction (heuristic path, no API key needed)
  3. Branded resume-PDF generation from the employee profile
"""
import pytest
from django.urls import reverse

from jobs.models import Job
from voice_ai.llm_service import JobQueryFilterExtractor, extract_salary_floor


@pytest.fixture
def remote_job(employer_user, company, category):
    return Job.objects.create(
        company=company,
        employer=employer_user,
        title='Remote Data Entry Operator',
        description='Work from home data entry',
        category=category,
        skills_required=['Typing', 'MS Excel'],
        experience_min=0,
        experience_max=2,
        salary_min=15000,
        salary_max=25000,
        salary_type='monthly',
        location='Remote',
        city='Remote',
        state='Karnataka',
        job_type='full_time',
        status='active',
        is_remote=True,
        openings=5,
    )


@pytest.fixture
def urgent_fresher_job(employer_user, company, category):
    return Job.objects.create(
        company=company,
        employer=employer_user,
        title='Urgent Delivery Partner',
        description='Deliver parcels immediately',
        category=category,
        skills_required=['Bike', 'License'],
        experience_min=0,
        experience_max=0,
        salary_min=18000,
        salary_max=30000,
        salary_type='monthly',
        location='Bangalore',
        city='Bangalore',
        state='Karnataka',
        job_type='full_time',
        status='active',
        is_urgent=True,
        openings=10,
    )


@pytest.fixture
def senior_job(employer_user, company, category):
    return Job.objects.create(
        company=company,
        employer=employer_user,
        title='Senior Factory Supervisor',
        description='Supervise factory line',
        category=category,
        skills_required=['Supervision'],
        experience_min=4,
        experience_max=8,
        salary_min=40000,
        salary_max=70000,
        salary_type='monthly',
        location='Pune',
        city='Pune',
        state='Maharashtra',
        job_type='full_time',
        status='active',
        openings=1,
    )


@pytest.mark.django_db
class TestJobSearchFilters:
    def _search(self, client, **params):
        url = reverse('job-search')
        response = client.get(url, params)
        assert response.status_code == 200, response.content
        return response.data['data']['results']

    def test_salary_min_filter_excludes_low_paying(self, auth_client, job):
        results = self._search(auth_client, salary_min=50000)
        titles = [r['title'] for r in results]
        assert 'Software Engineer' in titles
        # nothing paying below 50k should appear
        for r in results:
            assert float(r['salary_max']) >= 50000

    def test_salary_max_filter(self, auth_client, remote_job, senior_job):
        results = self._search(auth_client, salary_max=30000)
        titles = [r['title'] for r in results]
        assert 'Remote Data Entry Operator' in titles
        assert 'Senior Factory Supervisor' not in titles

    def test_experience_filter_excludes_senior_jobs_for_juniors(self, auth_client, job, senior_job):
        results = self._search(auth_client, experience=1)
        titles = [r['title'] for r in results]
        assert 'Senior Factory Supervisor' not in titles

    def test_education_filter(self, auth_client, job):
        # Job declares education_required via serializer tests elsewhere; icontains
        # matches when the JSON list contains the term.
        job.education_required = ['10th pass', 'ITI']
        job.save()
        results = self._search(auth_client, education='ITI')
        titles = [r['title'] for r in results]
        assert 'Software Engineer' in titles

    def test_fresher_filter_only_zero_experience(self, auth_client, job, urgent_fresher_job, senior_job):
        results = self._search(auth_client, fresher='true')
        titles = [r['title'] for r in results]
        assert 'Urgent Delivery Partner' in titles
        assert 'Senior Factory Supervisor' not in titles
        assert 'Software Engineer' not in titles

    def test_remote_filter(self, auth_client, job, remote_job):
        results = self._search(auth_client, remote='true')
        titles = [r['title'] for r in results]
        assert 'Remote Data Entry Operator' in titles
        assert 'Software Engineer' not in titles

    def test_urgent_filter(self, auth_client, job, urgent_fresher_job):
        results = self._search(auth_client, urgent='true')
        titles = [r['title'] for r in results]
        assert 'Urgent Delivery Partner' in titles
        assert 'Software Engineer' not in titles

    def test_sort_by_salary_low(self, auth_client, job, remote_job, senior_job):
        results = self._search(auth_client, sort_by='salary_low')
        salaries = [r['salary_min'] for r in results]
        assert salaries == sorted(salaries)

    def test_sort_by_salary_high(self, auth_client, job, remote_job, senior_job):
        results = self._search(auth_client, sort_by='salary_high')
        salaries = [r['salary_min'] for r in results]
        assert salaries == sorted(salaries, reverse=True)

    def test_distance_sort_requires_coordinates(self, auth_client, job, urgent_fresher_job):
        job.latitude, job.longitude = 12.9716, 77.5946
        job.save()
        urgent_fresher_job.latitude, urgent_fresher_job.longitude = 18.5204, 73.8567
        urgent_fresher_job.save()
        # Bangalore coords: the Bangalore job must come first
        results = self._search(auth_client, sort_by='distance', latitude='12.9716', longitude='77.5946')
        assert results[0]['title'] == 'Software Engineer'

    def test_is_remote_in_list_response(self, auth_client, remote_job):
        results = self._search(auth_client)
        target = [r for r in results if r['title'] == 'Remote Data Entry Operator']
        assert target and target[0]['is_remote'] is True


@pytest.fixture
def employee_profile(employee_user):
    from users.models import EmployeeProfile
    return EmployeeProfile.objects.create(
        user=employee_user,
        full_name='Test Employee',
        city='Bangalore',
        state='Karnataka',
        skills=['Driving', 'Bike repair'],
        languages=['Hindi', 'Kannada'],
        experiences=[{'title': 'Delivery Driver', 'company': 'QuickShip', 'duration': '2 years'}],
        education=[{'degree': '10th pass', 'institution': 'Govt School', 'year': 2019}],
        certificates=['Two Wheeler License'],
        expected_salary=25000,
        availability='immediate',
    )


@pytest.mark.django_db
class TestVoiceFilterExtraction:
    def test_salary_floor_english(self):
        assert extract_salary_floor('driver job in Bangalore with salary above 20000 rupees') == 20000

    def test_salary_floor_k_notation(self):
        assert extract_salary_floor('delivery job salary minimum 25k') == 25000

    def test_salary_floor_none(self):
        assert extract_salary_floor('cook job in chennai') is None

    def test_full_extraction_driver_bangalore(self):
        filters = JobQueryFilterExtractor().extract(
            'I need a driver job in Bangalore with salary above 20000'
        )
        assert filters['city'] == 'Bangalore'
        assert filters['salary_min'] == 20000
        assert 'driver' in filters['query'].lower()

    def test_full_extraction_fresher_remote(self):
        filters = JobQueryFilterExtractor().extract(
            'fresher work from home data entry job in Mumbai'
        )
        assert filters['city'] == 'Mumbai'
        assert filters['fresher'] is True
        assert filters['remote'] is True

    def test_full_extraction_urgent(self):
        filters = JobQueryFilterExtractor().extract('cook job in Chennai urgent jaldi chahiye')
        assert filters['city'] == 'Chennai'
        assert filters['urgent'] is True

    def test_no_hallucination_on_plain_query(self):
        filters = JobQueryFilterExtractor().extract('plumber job')
        assert filters['city'] == ''
        assert filters['salary_min'] is None
        assert filters['remote'] is False

    def test_voice_search_endpoint_returns_filters(self, auth_client, urgent_fresher_job, job):
        response = auth_client.post(
            reverse('voice-search'),
            {'query': 'urgent delivery job in Bangalore', 'language': 'en'},
            format='json',
        )
        assert response.status_code == 200, response.content
        data = response.data['data']
        assert 'filters_applied' in data
        assert data['filters_applied'].get('city') == 'Bangalore'
        assert data['filters_applied'].get('urgent') is True
        titles = [j['title'] for j in data['jobs']]
        assert 'Urgent Delivery Partner' in titles


@pytest.mark.django_db
class TestResumePDF:
    def test_generate_resume_pdf(self, auth_client, employee_profile):
        url = reverse('user-profile-resume-pdf')
        response = auth_client.post(url)
        assert response.status_code == 200, response.content
        data = response.data['data']
        assert data['resume_url'].endswith('.pdf')
        assert data['resume_url'].startswith('http')

    def test_pdf_bytes_are_valid(self, employee_profile):
        profile = employee_profile
        profile.skills = ['Driving', 'Bike repair']
        profile.languages = ['Hindi', 'Kannada']
        profile.save()
        from users.resume_pdf import generate_resume_pdf
        pdf = generate_resume_pdf(profile, profile.user)
        assert pdf[:5] == b'%PDF-'

    def test_pdf_endpoint_404_without_profile(self, auth_client, employee_user):
        response = auth_client.post(reverse('user-profile-resume-pdf'))
        assert response.status_code == 404

    def test_requires_authentication(self, api_client):
        response = api_client.post(reverse('user-profile-resume-pdf'))
        assert response.status_code in (401, 403)
