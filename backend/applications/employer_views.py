"""Employer-side recruitment management endpoints (Stage 04).

All views are employer-scoped and ownership-checked:
  - Every applicant row belongs to a job posted by the requesting employer.
  - Candidate contact points are withheld from list payloads; the resume and
    in-app conversation remain the sanctioned contact channels.
  - Candidate DISCOVERY is served from users.candidate_views with strict
    opt-in consent; this module never leaks non-applicant profiles.
"""
from django.db.models import Q, Sum, Count
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiResponse

from authentication.permissions import IsEmployer
from notifications.models import Notification
from .models import Application
from .serializers import ApplicationDetailSerializer
from .employer_serializers import EmployerApplicantSerializer
from .repositories.application_repository import ApplicationRepository

repo = ApplicationRepository()


def _notify_employee(employee, notification_type, title, message, data=None):
    """Create an in-app notification for the candidate (best-effort)."""
    try:
        Notification.objects.create(
            recipient=employee,
            notification_type=notification_type,
            title=title,
            body=message,
            data=data or {},
        )
    except Exception:
        import logging
        logging.getLogger('jobcare').warning('Notification creation failed', exc_info=True)


def _employer_applications(user):
    return (
        Application.objects
        .filter(job__employer=user)
        .select_related('job', 'job__company', 'employee', 'employee__employee_profile')
    )


@extend_schema(tags=['Applications'])
class EmployerApplicationsView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        parameters=[
            OpenApiParameter(name='status', type=str),
            OpenApiParameter(name='job', type=str, description='Filter by job id'),
            OpenApiParameter(name='search', type=str, description='Candidate name / job title / skill'),
            OpenApiParameter(name='ordering', type=str, description='recent|ai_score|name'),
            OpenApiParameter(name='page', type=int),
            OpenApiParameter(name='per_page', type=int),
        ],
        responses={200: EmployerApplicantSerializer(many=True)},
        description='All applications across the employer\'s own jobs (recruitment hub)',
    )
    def get(self, request):
        qs = _employer_applications(request.user)

        status_filter = request.query_params.get('status')
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)

        job_filter = request.query_params.get('job')
        if job_filter:
            qs = qs.filter(job_id=job_filter)

        search = request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(employee__employee_profile__full_name__icontains=search)
                | Q(employee__employee_profile__skills__icontains=search)
                | Q(job__title__icontains=search)
            )

        ordering = request.query_params.get('ordering', 'recent')
        ordering_map = {
            'recent': '-created_at',
            'ai_score': '-ai_match_score',
            'name': 'employee__employee_profile__full_name',
            'oldest': 'created_at',
        }
        qs = qs.order_by(ordering_map.get(ordering, '-created_at'))

        from jobs.views import _paginated_response
        try:
            page = int(request.query_params.get('page', 1))
        except (TypeError, ValueError):
            page = 1
        try:
            per_page = int(request.query_params.get('per_page', 20))
        except (TypeError, ValueError):
            per_page = 20

        payload = _paginated_local(qs, page, per_page)
        payload['results'] = EmployerApplicantSerializer(payload['results'], many=True).data

        # Status breakdown for the filter chips
        status_counts = (
            _employer_applications(request.user)
            .values('status')
            .annotate(count=Count('id'))
        )
        payload['status_counts'] = {row['status']: row['count'] for row in status_counts}
        return Response({'success': True, 'data': payload}, status=status.HTTP_200_OK)


def _paginated_local(qs, page, per_page):
    total = qs.count()
    pages = max(1, (total + per_page - 1) // per_page)
    page = max(1, min(page, pages))
    offset = (page - 1) * per_page
    return {
        'results': list(qs[offset:offset + per_page]),
        'count': total,
        'page': page,
        'pages': pages,
        'per_page': per_page,
    }


@extend_schema(tags=['Applications'])
class EmployerBulkStatusView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        request={'application/json': {
            'type': 'object',
            'properties': {
                'ids': {'type': 'array', 'items': {'type': 'string'}},
                'status': {'type': 'string'},
                'rejection_reason': {'type': 'string'},
                'employer_notes': {'type': 'string'},
            },
            'required': ['ids', 'status'],
        }},
        responses={200: OpenApiResponse(description='Bulk status result')},
        description='Bulk-update application status (employer-owned applications only)',
    )
    def post(self, request):
        ids = request.data.get('ids') or []
        new_status = request.data.get('status')
        if not ids or not new_status:
            return Response(
                {'success': False, 'message': 'ids and status are required'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        valid_statuses = {c[0] for c in Application.Status.choices}
        if new_status not in valid_statuses:
            return Response(
                {'success': False, 'message': f'Invalid status. Valid: {sorted(valid_statuses)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(ids) > 50:
            return Response(
                {'success': False, 'message': 'Maximum 50 applications per bulk action'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        updated, skipped = [], []
        for application_id in ids:
            app = _employer_applications(request.user).filter(id=application_id).first()
            if not app:
                skipped.append(str(application_id))
                continue
            app.status = new_status
            if request.data.get('rejection_reason'):
                app.rejection_reason = request.data['rejection_reason']
            if request.data.get('employer_notes'):
                app.employer_notes = request.data['employer_notes']
            app.save()
            updated.append(str(app.id))
            _notify_employee(
                app.employee,
                Notification.NotificationType.APPLICATION,
                'Application update',
                f'Your application for {app.job.title} is now {app.get_status_display()}',
                {'application_id': str(app.id), 'status': new_status},
            )

        return Response(
            {
                'success': True,
                'message': f'{len(updated)} updated, {len(skipped)} skipped',
                'data': {'updated': updated, 'skipped': skipped, 'status': new_status},
            },
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Applications'])
class EmployerInterviewsView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        parameters=[
            OpenApiParameter(name='upcoming', type=str, description='true|false|all'),
            OpenApiParameter(name='job', type=str),
        ],
        responses={200: EmployerApplicantSerializer(many=True)},
        description='All interviews for the employer\'s jobs',
    )
    def get(self, request):
        qs = (
            _employer_applications(request.user)
            .filter(status=Application.Status.INTERVIEW_SCHEDULED)
            .exclude(interview_date__isnull=True)
        )
        job_filter = request.query_params.get('job')
        if job_filter:
            qs = qs.filter(job_id=job_filter)

        upcoming = request.query_params.get('upcoming', 'all')
        if upcoming in ('true', 'false'):
            from django.utils import timezone
            today = timezone.now().date()
            comprehensive = [a for a in qs]
            rows = []
            for application in comprehensive:
                interview_dt = _parse_interview_date(application)
                if interview_dt is None:
                    continue
                is_upcoming = interview_dt >= today
                if (upcoming == 'true' and is_upcoming) or (upcoming == 'false' and not is_upcoming):
                    rows.append(application)
            qs = rows
        else:
            qs = list(qs)

        serializer = EmployerApplicantSerializer(qs, many=True)
        return Response({'success': True, 'data': {'results': serializer.data, 'count': len(qs)}},
                        status=status.HTTP_200_OK)


def _parse_interview_date(application):
    from datetime import datetime
    value = application.interview_date
    if not value:
        return None
    if isinstance(value, str):
        try:
            return datetime.strptime(value[:10], '%Y-%m-%d').date()
        except ValueError:
            return None
    return value


@extend_schema(tags=['Applications'])
class InterviewRescheduleView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        responses={200: ApplicationDetailSerializer},
        description='Reschedule an interview (employer-owned application only)',
    )
    def patch(self, request, pk):
        app = _employer_applications(request.user).filter(id=pk).first()
        if not app:
            return Response({'success': False, 'message': 'Application not found'},
                            status=status.HTTP_404_NOT_FOUND)
        if app.status != Application.Status.INTERVIEW_SCHEDULED:
            return Response({'success': False, 'message': 'No interview scheduled for this application'},
                            status=status.HTTP_400_BAD_REQUEST)

        for field in ('interview_date', 'interview_time', 'interview_location', 'interview_type'):
            if field in request.data:
                setattr(app, field, request.data[field])
        app.save()

        _notify_employee(
            app.employee,
            Notification.NotificationType.INTERVIEW,
            'Interview rescheduled',
            f'Your interview for {app.job.title} was rescheduled to {app.interview_date} {app.interview_time}',
            {'application_id': str(app.id)},
        )
        return Response(
            {'success': True, 'message': 'Interview rescheduled', 'data': ApplicationDetailSerializer(app).data},
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Applications'])
class InterviewCancelView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        responses={200: ApplicationDetailSerializer},
        description='Cancel a scheduled interview (reverts to shortlisted)',
    )
    def post(self, request, pk):
        app = _employer_applications(request.user).filter(id=pk).first()
        if not app:
            return Response({'success': False, 'message': 'Application not found'},
                            status=status.HTTP_404_NOT_FOUND)
        if app.status != Application.Status.INTERVIEW_SCHEDULED:
            return Response({'success': False, 'message': 'No interview scheduled for this application'},
                            status=status.HTTP_400_BAD_REQUEST)

        app.interview_date = None
        app.interview_time = None
        app.interview_location = ''
        app.interview_type = ''
        app.status = Application.Status.SHORTLISTED
        app.save()

        _notify_employee(
            app.employee,
            Notification.NotificationType.INTERVIEW,
            'Interview cancelled',
            f'The interview for {app.job.title} was cancelled. You remain shortlisted.',
            {'application_id': str(app.id)},
        )
        return Response(
            {'success': True, 'message': 'Interview cancelled', 'data': ApplicationDetailSerializer(app).data},
            status=status.HTTP_200_OK,
        )
