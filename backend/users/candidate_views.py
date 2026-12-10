"""Candidate discovery (Stage 04) — STRICT consent and privacy model.

Employers may only search candidates who opted in via
`EmployeeProfile.discovery_consent = True`. Returned payloads deliberately
exclude every direct-contact field: email, phone, address, pincode, resume
URL and voice-resume URL are never serialized here. Contact happens through
JobCare's in-app messaging after a candidate engages with the employer's job.
"""
from django.db.models import Q
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiParameter

from authentication.permissions import IsEmployer
from .models import EmployeeProfile


class CandidateDiscoveryView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        parameters=[
            OpenApiParameter(name='q', type=str, description='Name or skill search'),
            OpenApiParameter(name='city', type=str),
            OpenApiParameter(name='skills', type=str, description='Comma-separated skills'),
            OpenApiParameter(name='experience_min', type=float),
            OpenApiParameter(name='experience_max', type=float),
            OpenApiParameter(name='education', type=str),
            OpenApiParameter(name='availability', type=str,
                             description='immediate|notice_period|not_available'),
            OpenApiParameter(name='salary_max', type=str,
                             description='Candidates expecting at most this monthly salary'),
            OpenApiParameter(name='page', type=int),
            OpenApiParameter(name='per_page', type=int),
        ],
        description='Search opt-in candidates. Consent-gated; no contact details returned.',
    )
    def get(self, request):
        qs = (
            EmployeeProfile.objects
            .filter(discovery_consent=True, user__is_active=True)
            .select_related('user')
        )

        q = request.query_params.get('q')
        if q:
            qs = qs.filter(
                Q(full_name__icontains=q) | Q(skills__icontains=q)
            )

        city = request.query_params.get('city')
        if city:
            qs = qs.filter(Q(city__icontains=city) | Q(state__icontains=city))

        skills = request.query_params.get('skills')
        if skills:
            skill_terms = [s.strip() for s in skills.split(',') if s.strip()]
            for term in skill_terms:
                qs = qs.filter(skills__icontains=term)

        def _float(name):
            try:
                return float(request.query_params.get(name))
            except (TypeError, ValueError):
                return None

        exp_min = _float('experience_min')
        if exp_min is not None:
            qs = qs.filter(experience_years__gte=exp_min)
        exp_max = _float('experience_max')
        if exp_max is not None:
            qs = qs.filter(experience_years__lte=exp_max)

        education = request.query_params.get('education')
        if education:
            qs = qs.filter(education__icontains=education)

        availability = request.query_params.get('availability')
        if availability:
            qs = qs.filter(availability=availability)

        salary_max = _float('salary_max')
        if salary_max is not None:
            qs = qs.filter(expected_salary__isnull=False, expected_salary__lte=salary_max)

        try:
            page = max(1, int(request.query_params.get('page', 1)))
        except (TypeError, ValueError):
            page = 1
        try:
            per_page = min(50, max(1, int(request.query_params.get('per_page', 20))))
        except (TypeError, ValueError):
            per_page = 20

        total = qs.count()
        offset = (page - 1) * per_page
        rows = qs.order_by('-profile_completion_score', '-updated_at')[offset:offset + per_page]

        results = []
        for p in rows:
            results.append({
                'id': str(p.id),
                'name': p.full_name,
                'avatar': p.avatar.url if p.avatar else None,
                'city': p.city,
                'state': p.state,
                'skills': p.skills or [],
                'experience_years': float(p.experience_years or 0),
                'education': p.education or [],
                'languages': [
                    (l.get('name', '') if isinstance(l, dict) else str(l))
                    for l in (p.languages or [])
                ],
                'expected_salary': float(p.expected_salary) if p.expected_salary else None,
                'availability': p.availability,
                'profile_completion_score': p.profile_completion_score,
                # Explicit consent marker; contact fields are never included.
                'consented': True,
            })
        return Response(
            {
                'success': True,
                'data': {
                    'results': results,
                    'count': total,
                    'page': page,
                    'per_page': per_page,
                },
            },
            status=status.HTTP_200_OK,
        )
