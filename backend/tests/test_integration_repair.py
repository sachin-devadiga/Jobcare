"""
Stage 01 — Integration repair regression tests.

Covers the endpoints added to close the mobile/web ↔ backend integration gaps:
saved jobs, job search, recommended jobs, trending skills, job reports,
category jobs, applicants count, analytics endpoints and the draft job status.
"""

import pytest
from django.urls import reverse

from jobs.models import SavedJob, JobReport


pytestmark = pytest.mark.django_db


# ---------------------------------------------------------------------------
# Saved jobs
# ---------------------------------------------------------------------------

def test_save_job_requires_authentication(api_client, job):
    resp = api_client.post(f'/api/v1/jobs/{job.id}/save/')
    assert resp.status_code == 401


def test_save_and_unsave_job(auth_client, job):
    resp = auth_client.post(f'/api/v1/jobs/{job.id}/save/')
    assert resp.status_code == 201
    assert resp.json()['data']['is_saved'] is True
    job.refresh_from_db()
    assert job.save_count == 1

    # Idempotent re-save
    resp = auth_client.post(f'/api/v1/jobs/{job.id}/save/')
    assert resp.status_code == 200
    job.refresh_from_db()
    assert job.save_count == 1

    # Listed under /jobs/saved/
    resp = auth_client.get('/api/v1/jobs/saved/')
    assert resp.status_code == 200
    data = resp.json()['data']
    assert data['count'] == 1
    assert data['results'][0]['id'] == str(job.id)

    # Unsave
    resp = auth_client.delete(f'/api/v1/jobs/{job.id}/save/')
    assert resp.status_code == 200
    assert resp.json()['data']['is_saved'] is False
    job.refresh_from_db()
    assert job.save_count == 0
    assert SavedJob.objects.count() == 0


def test_saved_jobs_are_isolated_per_user(auth_client, employee_user, employer_user, job):
    auth_client.post(f'/api/v1/jobs/{job.id}/save/')
    # Another user sees no saved jobs
    from rest_framework.test import APIClient
    from rest_framework_simplejwt.tokens import RefreshToken
    other = APIClient()
    other.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(employer_user).access_token}')
    resp = other.get('/api/v1/jobs/saved/')
    assert resp.json()['data']['count'] == 0


def test_unsave_job_without_save_returns_ok(auth_client, job):
    resp = auth_client.delete(f'/api/v1/jobs/{job.id}/save/')
    assert resp.status_code == 200


def test_save_missing_job_404(auth_client):
    resp = auth_client.post('/api/v1/jobs/00000000-0000-0000-0000-000000000000/save/')
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Job search (mobile contract: /jobs/search?query=...)
# ---------------------------------------------------------------------------

def test_job_search_endpoint(auth_client, job):
    resp = auth_client.get('/api/v1/jobs/search/', {'query': 'software', 'page': 1, 'limit': 10})
    assert resp.status_code == 200
    data = resp.json()['data']
    assert data['count'] >= 1
    assert any(r['id'] == str(job.id) for r in data['results'])


def test_job_search_with_location_filter(api_client, job, employer_user, company):
    from jobs.models import Job
    Job.objects.create(
        company=company, employer=employer_user, title='Delivery Partner',
        description='Deliver parcels', city='Mumbai', location='Mumbai',
        status='active', salary_min=20000, salary_max=30000, salary_type='monthly',
    )
    resp = api_client.get('/api/v1/jobs/search/', {'query': '', 'location': 'Mumbai'})
    data = resp.json()['data']
    titles = [r['title'] for r in data['results']]
    assert 'Delivery Partner' in titles
    assert 'Software Engineer' not in titles


def test_job_search_sort_by_salary(api_client, job, employer_user, company):
    from jobs.models import Job
    Job.objects.create(
        company=company, employer=employer_user, title='Higher Pay Job',
        description='Pays more', city='Bangalore', location='Bangalore',
        status='active', salary_min=90000, salary_max=120000, salary_type='yearly',
    )
    resp = api_client.get('/api/v1/jobs/search/', {'query': '', 'sort_by': 'salary_high'})
    results = resp.json()['data']['results']
    assert results[0]['title'] == 'Higher Pay Job'


def test_job_search_does_not_return_closed_jobs(api_client, closed_job):
    resp = api_client.get('/api/v1/jobs/search/', {'query': 'closed'})
    titles = [r['title'] for r in resp.json()['data']['results']]
    assert 'Closed Position' not in titles


# ---------------------------------------------------------------------------
# Recommended jobs
# ---------------------------------------------------------------------------

def test_recommended_jobs_requires_auth(api_client):
    resp = api_client.get('/api/v1/jobs/recommended/')
    assert resp.status_code == 401


def test_recommended_jobs_cold_start_returns_active_jobs(auth_client, job):
    """Employee without skills/profile falls back to latest active jobs."""
    resp = auth_client.get('/api/v1/jobs/recommended/')
    assert resp.status_code == 200
    data = resp.json()['data']
    assert data['count'] >= 1
    assert any(r['id'] == str(job.id) for r in data['results'])


def test_recommended_jobs_rank_by_skills(auth_client, employee_user, job):
    from users.models import EmployeeProfile
    EmployeeProfile.objects.create(user=employee_user, skills=['Python'])
    resp = auth_client.get('/api/v1/jobs/recommended/')
    assert resp.status_code == 200
    results = resp.json()['data']['results']
    assert any(r['id'] == str(job.id) for r in results)


# ---------------------------------------------------------------------------
# Trending skills
# ---------------------------------------------------------------------------

def test_trending_skills_endpoint(api_client, job):
    resp = api_client.get('/api/v1/jobs/trending-skills/')
    assert resp.status_code == 200
    skills = resp.json()['data']['skills']
    assert isinstance(skills, list)
    assert 'Python' in skills


def test_trending_skills_detailed_counts(api_client, job):
    resp = api_client.get('/api/v1/jobs/trending-skills/')
    detailed = resp.json()['data']['detailed']
    python_row = next((d for d in detailed if d['skill'] == 'Python'), None)
    assert python_row is not None and python_row['count'] >= 1


# ---------------------------------------------------------------------------
# Job reports
# ---------------------------------------------------------------------------

def test_report_job_requires_auth(api_client, job):
    resp = api_client.post(f'/api/v1/jobs/{job.id}/report/', {'reason': 'fake'})
    assert resp.status_code == 401


def test_report_job_success_and_dedup(auth_client, job):
    resp = auth_client.post(f'/api/v1/jobs/{job.id}/report/', {'reason': 'fake'})
    assert resp.status_code == 201
    assert JobReport.objects.filter(job=job).count() == 1

    # Duplicate report from the same user is acknowledged, not recreated
    resp = auth_client.post(f'/api/v1/jobs/{job.id}/report/', {'reason': 'spam'})
    assert resp.status_code == 200
    assert JobReport.objects.filter(job=job).count() == 1


def test_report_job_invalid_reason(auth_client, job):
    resp = auth_client.post(f'/api/v1/jobs/{job.id}/report/', {'reason': 'nonsense'})
    assert resp.status_code == 400


# ---------------------------------------------------------------------------
# Category jobs + applicants count
# ---------------------------------------------------------------------------

def test_category_jobs_endpoint(api_client, job, category):
    resp = api_client.get(f'/api/v1/jobs/categories/{category.id}/jobs/')
    assert resp.status_code == 200
    results = resp.json()['data']['results']
    assert any(r['id'] == str(job.id) for r in results)


def test_category_jobs_missing_category(api_client):
    resp = api_client.get('/api/v1/jobs/categories/00000000-0000-0000-0000-000000000000/jobs/')
    assert resp.status_code == 404


def test_job_applicants_count(api_client, job, application):
    resp = api_client.get(f'/api/v1/jobs/{job.id}/applicants-count/')
    assert resp.status_code == 200
    assert resp.json()['data']['count'] >= 1


def test_job_applicants_count_missing_job(api_client):
    resp = api_client.get('/api/v1/jobs/00000000-0000-0000-0000-000000000000/applicants-count/')
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# limit alias on the existing jobs list (mobile sends `limit`)
# ---------------------------------------------------------------------------

def test_jobs_list_accepts_limit_alias(api_client, job):
    resp = api_client.get('/api/v1/jobs/', {'limit': 5})
    assert resp.status_code == 200
    assert resp.json()['data']['per_page'] == 5


# ---------------------------------------------------------------------------
# Draft job status is now valid
# ---------------------------------------------------------------------------

def test_job_status_accepts_draft(auth_client_employer, job):
    resp = auth_client_employer.patch(
        f'/api/v1/jobs/{job.id}/status/', {'status': 'draft'}, format='json'
    )
    assert resp.status_code == 200
    job.refresh_from_db()
    assert job.status == 'draft'


def test_job_status_rejects_unknown(auth_client_employer, job):
    resp = auth_client_employer.patch(
        f'/api/v1/jobs/{job.id}/status/', {'status': 'bogus'}, format='json'
    )
    assert resp.status_code == 400


# ---------------------------------------------------------------------------
# Analytics integration (web dashboard/employer analytics)
# ---------------------------------------------------------------------------

def test_analytics_dashboard_includes_interviews_and_messages(employer_auth_client, job):
    resp = employer_auth_client.get('/api/v1/analytics/dashboard/')
    assert resp.status_code == 200
    data = resp.json()['data']
    assert 'interviews_today' in data
    assert 'unread_messages' in data


def test_analytics_jobs_overview_employer_scoped(employer_auth_client, job, other_employer_job):
    resp = employer_auth_client.get('/api/v1/analytics/jobs/')
    assert resp.status_code == 200
    rows = resp.json()['data']
    ids = [r['id'] for r in rows]
    assert str(job.id) in ids
    assert str(other_employer_job.id) not in ids


def test_analytics_application_trends(employer_auth_client, job, application):
    resp = employer_auth_client.get('/api/v1/analytics/application-trends/')
    assert resp.status_code == 200
    data = resp.json()['data']
    assert 'daily_applications' in data
    assert sum(d['count'] for d in data['daily_applications']) >= 1


def test_analytics_applications_employer_scope(employer_auth_client, job, application):
    resp = employer_auth_client.get('/api/v1/analytics/applications/')
    assert resp.status_code == 200
    data = resp.json()['data']
    assert 'funnel' in data
    assert 'locations' in data
    assert 'categories' in data


def test_analytics_applications_employee_forbidden(auth_client):
    resp = auth_client.get('/api/v1/analytics/applications/')
    assert resp.status_code == 403


def test_analytics_requires_authentication(api_client):
    assert api_client.get('/api/v1/analytics/dashboard/').status_code == 401
    assert api_client.get('/api/v1/analytics/jobs/').status_code == 401


# ---------------------------------------------------------------------------
# AI recommendations use real saved jobs
# ---------------------------------------------------------------------------

def test_job_recommendation_uses_saved_jobs(auth_client, employee_user, job):
    from users.models import EmployeeProfile
    EmployeeProfile.objects.create(user=employee_user, skills=['Python'])
    auth_client.post(f'/api/v1/jobs/{job.id}/save/')
    resp = auth_client.get('/api/v1/analytics/ai/job-recommendations/')
    assert resp.status_code == 200
    data = resp.json()['data']['recommendations']
    target = next((r for r in data if r['job_id'] == str(job.id)), None)
    assert target is not None
    assert any('saved' in reason.lower() for reason in target['reasons'])