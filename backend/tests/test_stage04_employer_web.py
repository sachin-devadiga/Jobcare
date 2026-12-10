"""Stage 04 — Employer website: backend capability & security tests.

Covers:
  1. Employer-wide applicant list (ownership-scoped, search/sort, no contact leak)
  2. Bulk status updates (ownership enforced, notification side-effects)
  3. Interview list / reschedule / cancel (notifications to candidate)
  4. Candidate discovery (strict consent gate + no contact-field leakage)
  5. Job duplicate / status-action transitions
  6. Role separation (employees and admins are rejected on employer endpoints)
"""
import pytest
from django.urls import reverse

from applications.models import Application
from jobs.models import Job
from users.models import EmployeeProfile
from notifications.models import Notification  # noqa: F401


@pytest.fixture
def employee_profile(employee_user):
    profile, _ = EmployeeProfile.objects.get_or_create(
        user=employee_user,
        defaults={
            'full_name': 'Ravi Kumar',
            'city': 'Bangalore',
            'state': 'Karnataka',
            'skills': ['Driving', 'Bike repair'],
            'experience_years': 3,
            'expected_salary': 22000,
            'discovery_consent': True,
        },
    )
    return profile


@pytest.fixture
def other_employee_profile(other_employer_job_unused=None, db=None):
    """Second employee with consent OFF — must never appear in discovery."""
    from django.contrib.auth import get_user_model
    User = get_user_model()
    user = User.objects.create_user(
        email='privatecand@example.com',
        password='Test@123456',
        name='Private Candidate',
        phone='+919999999991',
        role='employee',
        is_verified=True,
    )
    profile = EmployeeProfile.objects.create(
        user=user,
        full_name='Private Candidate',
        city='Mysore',
        skills=['Painting'],
        discovery_consent=False,
    )
    return profile


@pytest.fixture
def application(auth_client_employer, employee_user, job, employee_profile):
    return Application.objects.create(job=job, employee=employee_user, status='applied')


@pytest.mark.django_db
class TestEmployerApplicantList:
    def test_lists_only_own_applicants(self, auth_client_employer, application, other_employer_job):
        response = auth_client_employer.get(reverse('employer-applications'))
        assert response.status_code == 200, response.content
        results = response.data['data']['results']
        ids = [r['id'] for r in results]
        assert str(application.id) in ids
        assert all(r['job_details']['title'] != other_employer_job.title for r in results)

    def test_no_contact_fields_in_list(self, auth_client_employer, application):
        response = auth_client_employer.get(reverse('employer-applications'))
        candidate = response.data['data']['results'][0]['candidate']
        assert 'email' not in candidate
        assert 'phone' not in candidate
        assert 'aadhaar' not in str(candidate).lower()

    def test_search_by_candidate_name(self, auth_client_employer, application):
        response = auth_client_employer.get(reverse('employer-applications'), {'search': 'Ravi'})
        assert response.data['data']['results'], response.content

    def test_status_filter_and_counts(self, auth_client_employer, application):
        response = auth_client_employer.get(reverse('employer-applications'), {'status': 'applied'})
        assert response.status_code == 200
        counts = response.data['data']['status_counts']
        assert counts.get('applied', 0) >= 1

    def test_employee_cannot_access(self, api_client, employee_user, application):
        # Fresh client — auth_client would be hijacked by auth_client_employer
        # credentials set inside the `application` fixture (same APIClient).
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(employee_user)
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')
        response = api_client.get(reverse('employer-applications'))
        assert response.status_code == 403


@pytest.mark.django_db
class TestBulkStatus:
    def test_bulk_update_with_notification(self, auth_client_employer, application):
        response = auth_client_employer.post(
            reverse('employer-bulk-status'),
            {'ids': [str(application.id)], 'status': 'shortlisted'},
            format='json',
        )
        assert response.status_code == 200, response.content
        application.refresh_from_db()
        assert application.status == 'shortlisted'
        assert Notification.objects.filter(recipient=application.employee).exists()

    def test_skips_other_employers_applications(self, auth_client_employer, other_employer_job, employee_user):
        foreign = Application.objects.create(job=other_employer_job, employee=employee_user)
        response = auth_client_employer.post(
            reverse('employer-bulk-status'),
            {'ids': [str(foreign.id)], 'status': 'shortlisted'},
            format='json',
        )
        assert response.status_code == 200
        foreign.refresh_from_db()
        assert foreign.status == 'applied'

    def test_invalid_status_rejected(self, auth_client_employer, application):
        response = auth_client_employer.post(
            reverse('employer-bulk-status'),
            {'ids': [str(application.id)], 'status': 'teleported'},
            format='json',
        )
        assert response.status_code == 400


@pytest.mark.django_db
class TestInterviewManagement:
    def _schedule(self, auth_client_employer, application):
        response = auth_client_employer.patch(
            reverse('application-status', args=[application.id]),
            {'status': 'interview_scheduled'},
            format='json',
        )
        assert response.status_code == 200, response.content
        Application.objects.filter(pk=application.pk).update(
            interview_date='2026-01-20', interview_time='10:30', interview_type='call'
        )
        application.refresh_from_db()

    def test_list_interviews(self, auth_client_employer, application):
        self._schedule(auth_client_employer, application)
        response = auth_client_employer.get(reverse('employer-interviews'))
        assert response.status_code == 200
        titles = [r['job_details']['title'] for r in response.data['data']['results']]
        assert application.job.title in titles

    def test_reschedule_notifies_candidate(self, auth_client_employer, application):
        self._schedule(auth_client_employer, application)
        response = auth_client_employer.patch(
            reverse('interview-reschedule', args=[application.id]),
            {'interview_date': '2026-01-25', 'interview_time': '15:00'},
            format='json',
        )
        assert response.status_code == 200, response.content
        application.refresh_from_db()
        assert str(application.interview_date) == '2026-01-25'
        assert Notification.objects.filter(
            recipient=application.employee, notification_type='interview'
        ).exists()

    def test_cancel_reverts_to_shortlisted(self, auth_client_employer, application):
        self._schedule(auth_client_employer, application)
        response = auth_client_employer.post(reverse('interview-cancel', args=[application.id]), format='json')
        assert response.status_code == 200
        application.refresh_from_db()
        assert application.status == 'shortlisted'
        assert not application.interview_date

    def test_cancel_without_interview_rejected(self, auth_client_employer, application):
        response = auth_client_employer.post(reverse('interview-cancel', args=[application.id]), format='json')
        assert response.status_code == 400


@pytest.mark.django_db
class TestPipelineTransitionGuard:
    def test_terminal_state_is_locked(self, auth_client_employer, application):
        from notifications.models import Notification  # noqa: F401
        setattr(application, 'status', 'rejected')
        application.save()
        response = auth_client_employer.patch(
            reverse('application-status', args=[application.id]),
            {'status': 'shortlisted'}, format='json',
        )
        assert response.status_code == 400, response.content
        application.refresh_from_db()
        assert application.status == 'rejected'

    def test_forward_progression_allowed(self, auth_client_employer, application):
        response = auth_client_employer.patch(
            reverse('application-status', args=[application.id]),
            {'status': 'under_review'}, format='json',
        )
        assert response.status_code == 200, response.content


@pytest.mark.django_db
class TestCandidateDiscovery:
    def test_consent_gate(self, auth_client_employer, employee_profile, other_employee_profile):
        response = auth_client_employer.get(reverse('candidate-discovery'))
        assert response.status_code == 200
        names = [r['name'] for r in response.data['data']['results']]
        assert 'Ravi Kumar' in names
        assert 'Private Candidate' not in names

    def test_no_contact_fields_ever(self, auth_client_employer, employee_profile):
        response = auth_client_employer.get(reverse('candidate-discovery'))
        row = response.data['data']['results'][0]
        for forbidden in ('email', 'phone', 'resume_url', 'voice_resume_url', 'aadhaar', 'address'):
            assert forbidden not in row

    def test_filters(self, auth_client_employer, employee_profile):
        response = auth_client_employer.get(
            reverse('candidate-discovery'), {'city': 'bangalore', 'skills': 'driving', 'experience_min': 2}
        )
        assert response.status_code == 200
        assert response.data['data']['count'] >= 1

    def test_employee_blocked(self, api_client, employee_user):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(employee_user)
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')
        response = api_client.get(reverse('candidate-discovery'))
        assert response.status_code == 403


@pytest.mark.django_db
class TestJobOperations:
    def test_duplicate_creates_draft(self, auth_client_employer, job):
        response = auth_client_employer.post(reverse('job-duplicate', args=[job.id]), format='json')
        assert response.status_code == 201, response.content
        data = response.data['data']
        assert data['status'] == 'draft'
        assert '(Copy)' in data['title']
        assert data['id'] != str(job.id)

    def test_publish_from_draft(self, auth_client_employer, job):
        response = auth_client_employer.post(
            reverse('job-status-action', args=[job.id]), {'status': 'active'}, format='json'
        )
        assert response.status_code == 200
        job.refresh_from_db()
        assert job.status == 'active'

    def test_invalid_transition_blocked(self, auth_client_employer, job):
        job.status = 'closed'
        job.save()
        response = auth_client_employer.post(
            reverse('job-status-action', args=[job.id]), {'status': 'active'}, format='json'
        )
        assert response.status_code == 400
        job.refresh_from_db()
        assert job.status == 'closed'

    def test_cannot_operate_on_foreign_job(self, auth_client_employer, other_employer_job):
        response = auth_client_employer.post(
            reverse('job-status-action', args=[other_employer_job.id]), {'status': 'paused'}, format='json'
        )
        assert response.status_code == 403

    def test_other_employer_cannot_duplicate(self, auth_client_employer, other_employer_job):
        response = auth_client_employer.post(reverse('job-duplicate', args=[other_employer_job.id]), format='json')
        assert response.status_code == 403


@pytest.mark.django_db
class TestMyCompanyEndpoint:
    def test_get_my_company(self, auth_client_employer, company):
        response = auth_client_employer.get(reverse('company-mine'))
        assert response.status_code == 200, response.content
        assert response.data['data']['name'] == 'Test Corp'

    def test_employee_blocked(self, api_client, employee_user):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(employee_user)
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh.access_token}')
        response = api_client.get(reverse('company-mine'))
        assert response.status_code == 403


@pytest.mark.django_db
class TestEmployerJobListings:
    def test_search_filter(self, auth_client_employer, job):
        response = auth_client_employer.get(reverse('job-my-listings'), {'search': job.title[:6]})
        assert response.status_code == 200, response.content
        titles = [r['title'] for r in response.data['data']['results']]
        assert job.title in titles

    def test_no_foreign_jobs(self, auth_client_employer, other_employer_job):
        response = auth_client_employer.get(reverse('job-my-listings'))
        titles = [r['title'] for r in response.data['data']['results']]
        assert other_employer_job.title not in titles
