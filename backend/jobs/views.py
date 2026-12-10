import math

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiResponse

from authentication.permissions import IsEmployer, IsAdmin
from .models import Job, Category, Skill, City, SavedJob, JobReport
from .serializers import (
    JobListSerializer, JobDetailSerializer, JobCreateUpdateSerializer,
    CategorySerializer, SkillSerializer, CitySerializer,
)
from .repositories.job_repository import JobRepository
from django.db.models.expressions import RawSQL
from django.db.models import Q


def _distance_annotation(lat, lng):
    """Haversine distance (km) from the given coordinates — works on SQLite,
    PostgreSQL and MySQL (all provide SIN/COS/ASIN/SQRT/RADIANS)."""
    lat_rad = math.radians(float(lat))
    lng_rad = math.radians(float(lng))
    sql = (
        "6371 * 2 * ASIN(SQRT("
        "POWER(SIN(RADIANS(latitude) - %s) / 2, 2) + "
        "COS(%s) * COS(RADIANS(latitude)) * "
        "POWER(SIN(RADIANS(longitude) - %s) / 2, 2)))"
    )
    return RawSQL(sql, (lat_rad, math.cos(lat_rad), lng_rad))

repo = JobRepository()


@extend_schema(tags=['Jobs'])
class JobListCreateView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        parameters=[
            OpenApiParameter(name='search', description='Search by title, description, company, city', type=str),
            OpenApiParameter(name='job_type', description='Filter by job type', type=str),
            OpenApiParameter(name='city', description='Filter by city', type=str),
            OpenApiParameter(name='state', description='Filter by state', type=str),
            OpenApiParameter(name='category', description='Filter by category ID', type=str),
            OpenApiParameter(name='experience_min', description='Minimum experience', type=int),
            OpenApiParameter(name='salary_min', description='Minimum salary', type=int),
            OpenApiParameter(name='salary_max', description='Maximum salary', type=int),
            OpenApiParameter(name='is_featured', description='Featured jobs', type=bool),
            OpenApiParameter(name='ordering', description='Order by field', type=str),
            OpenApiParameter(name='page', description='Page number', type=int),
            OpenApiParameter(name='per_page', description='Items per page', type=int),
        ],
        responses={200: JobListSerializer(many=True)},
        description='List jobs with filtering, search, and pagination',
    )
    def get(self, request):
        queryset = repo.get_active_jobs()

        # This is an APIView, not a GenericAPIView: django-filter reads
        # filterset_fields from the view, so configure filters explicitly.
        params = request.query_params
        if params.get('job_type'):
            queryset = queryset.filter(job_type=params['job_type'])
        if params.get('city'):
            queryset = queryset.filter(city__icontains=params['city'])
        if params.get('state'):
            queryset = queryset.filter(state__icontains=params['state'])
        if params.get('category'):
            queryset = queryset.filter(category_id=params['category'])
        for flag in ('is_featured', 'is_urgent'):
            value = params.get(flag)
            if value is not None:
                queryset = queryset.filter(**{flag: value.lower() in ('true', '1', 'yes')})
        for field, lookup in (
            ('salary_min', 'gte'), ('salary_max', 'lte'),
            ('experience_min', 'gte'), ('experience_max', 'lte'),
        ):
            value = params.get(field)
            if value:
                try:
                    queryset = queryset.filter(**{f'{field}__{lookup}': float(value)})
                except (TypeError, ValueError):
                    pass
        if params.get('urgency'):
            queryset = queryset.filter(urgency=params['urgency'])
        if params.get('shift_timing'):
            queryset = queryset.filter(shift_timing=params['shift_timing'])

        # Apply search/ordering explicitly instead of relying on DRF backend
        # attributes: these are plain APIViews, so view.search_fields does not
        # exist and SearchFilter silently returned every row.
        search = (request.query_params.get('search') or '').strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(company__name__icontains=search)
                | Q(city__icontains=search)
                | Q(state__icontains=search)
            ).distinct()

        ordering = (request.query_params.get('ordering') or '').strip()
        allowed_ordering = {
            'created_at', 'salary_min', 'experience_min',
            'views_count', 'application_count',
        }
        if ordering.lstrip('-') in allowed_ordering:
            queryset = queryset.order_by(ordering)

        page = int(request.query_params.get('page', 1))
        per_page_raw = request.query_params.get('per_page') or request.query_params.get('limit')
        per_page = int(per_page_raw) if per_page_raw else 20
        result = repo.paginate(queryset, page=page, per_page=per_page)

        serializer = JobListSerializer(result['results'], many=True)
        result['results'] = serializer.data
        return Response({'success': True, 'data': result}, status=status.HTTP_200_OK)

    @extend_schema(
        request=JobCreateUpdateSerializer,
        responses={201: JobDetailSerializer},
        description='Create a new job posting',
    )
    def post(self, request):
        from authentication.permissions import get_active_role
        if not request.user.is_authenticated or get_active_role(request) != 'employer':
            return Response(
                {'success': False, 'message': 'Only employers can post jobs'},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = JobCreateUpdateSerializer(
            data=request.data,
            context={'request': request},
        )
        if not serializer.is_valid():
            return Response(
                {'success': False, 'message': 'Validation failed', 'errors': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer.save()
        return Response(
            {'success': True, 'message': 'Job posted successfully', 'data': serializer.data},
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=['Jobs'])
class JobDetailView(APIView):
    permission_classes = [AllowAny]

    def get_object(self, pk):
        return repo.get_by_id(pk)

    @extend_schema(
        responses={200: JobDetailSerializer},
        description='Get job details',
    )
    def get(self, request, pk):
        job = self.get_object(pk)
        if not job:
            return Response(
                {'success': False, 'message': 'Job not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        repo.increment_views(job.id)
        serializer = JobDetailSerializer(job)
        return Response({'success': True, 'data': serializer.data}, status=status.HTTP_200_OK)

    @extend_schema(
        request=JobCreateUpdateSerializer,
        responses={200: JobDetailSerializer},
        description='Update job posting',
    )
    def patch(self, request, pk):
        if not request.user.is_authenticated:
            return Response(
                {'success': False, 'message': 'Authentication required'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        job = self.get_object(pk)
        if not job:
            return Response(
                {'success': False, 'message': 'Job not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        if request.user != job.employer and not request.user.is_admin_user:
            return Response(
                {'success': False, 'message': 'Not authorized to edit this job'},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = JobCreateUpdateSerializer(
            job, data=request.data, partial=True,
            context={'request': request},
        )
        if not serializer.is_valid():
            return Response(
                {'success': False, 'message': 'Validation failed', 'errors': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer.save()
        return Response(
            {'success': True, 'message': 'Job updated', 'data': serializer.data},
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        responses={200: OpenApiResponse(description='Job deleted')},
        description='Delete job posting',
    )
    def delete(self, request, pk):
        if not request.user.is_authenticated:
            return Response(
                {'success': False, 'message': 'Authentication required'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        job = self.get_object(pk)
        if not job:
            return Response(
                {'success': False, 'message': 'Job not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        if request.user != job.employer and not request.user.is_admin_user:
            return Response(
                {'success': False, 'message': 'Not authorized to delete this job'},
                status=status.HTTP_403_FORBIDDEN,
            )
        job.delete()
        return Response(
            {'success': True, 'message': 'Job deleted'},
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Jobs'])
class JobDuplicateView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        responses={201: JobDetailSerializer},
        description='Duplicate an employer-owned job as a DRAFT copy',
    )
    def post(self, request, pk):
        job = repo.get_by_id(pk)
        if not job:
            return Response(
                {'success': False, 'message': 'Job not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        if request.user != job.employer and not request.user.is_admin_user:
            return Response(
                {'success': False, 'message': 'Not authorized to duplicate this job'},
                status=status.HTTP_403_FORBIDDEN,
            )

        import uuid as _uuid
        from django.db.models.fields import Field

        exclude = {'id', 'slug', 'created_at', 'updated_at', 'views_count',
                   'application_count', 'save_count'}
        clone = Job()
        for field in job._meta.concrete_fields:
            if field.primary_key or field.name in exclude:
                continue
            setattr(clone, field.name, getattr(job, field.name))
        clone.title = f'{job.title} (Copy)'
        clone.slug = f'{job.slug}-copy-{_uuid.uuid4().hex[:8]}'
        clone.status = Job.Status.DRAFT
        clone.views_count = 0
        clone.application_count = 0
        clone.save()
        return Response(
            {'success': True, 'message': 'Job duplicated as draft',
             'data': JobDetailSerializer(clone).data},
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=['Jobs'])
class JobStatusActionView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    VALID_TRANSITIONS = {
        Job.Status.DRAFT: {Job.Status.ACTIVE},
        Job.Status.ACTIVE: {Job.Status.PAUSED, Job.Status.CLOSED},
        Job.Status.PAUSED: {Job.Status.ACTIVE, Job.Status.CLOSED},
        Job.Status.CLOSED: set(),
    }

    @extend_schema(
        request={'application/json': {
            'type': 'object', 'properties': {'status': {'type': 'string'}},
            'required': ['status'],
        }},
        responses={200: JobDetailSerializer},
        description='Publish / pause / close an employer-owned job via validated transitions',
    )
    def post(self, request, pk):
        job = repo.get_by_id(pk)
        if not job:
            return Response(
                {'success': False, 'message': 'Job not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        if request.user != job.employer and not request.user.is_admin_user:
            return Response(
                {'success': False, 'message': 'Not authorized to change this job'},
                status=status.HTTP_403_FORBIDDEN,
            )
        new_status = request.data.get('status')
        valid_statuses = [c[0] for c in Job.Status.choices]
        if new_status not in valid_statuses:
            return Response(
                {'success': False, 'message': f'Invalid status. Valid: {valid_statuses}'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        allowed = self.VALID_TRANSITIONS.get(job.status, set())
        if new_status != job.status and new_status not in allowed:
            return Response(
                {'success': False,
                 'message': f'Cannot move job from {job.status} to {new_status}. Allowed: {sorted(allowed) or "none"}'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        job.status = new_status
        job.save(update_fields=['status', 'updated_at'])
        return Response(
            {'success': True, 'message': f'Job status set to {new_status}',
             'data': JobDetailSerializer(job).data},
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Jobs'])
class NearbyJobsView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        parameters=[
            OpenApiParameter(name='latitude', required=True, type=float),
            OpenApiParameter(name='longitude', required=True, type=float),
            OpenApiParameter(name='radius', description='Radius in km (default: 25)', type=float),
        ],
        responses={200: JobListSerializer(many=True)},
        description='Find jobs near a location',
    )
    def get(self, request):
        try:
            latitude = float(request.query_params.get('latitude', 0))
            longitude = float(request.query_params.get('longitude', 0))
            radius_raw = request.query_params.get('radius') or request.query_params.get('radius_km')
            radius = float(radius_raw) if radius_raw else 25.0

            if not latitude or not longitude:
                return Response(
                    {'success': False, 'message': 'Latitude and longitude are required'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            jobs = repo.get_nearby_jobs(latitude, longitude, radius)
            page = int(request.query_params.get('page', 1))
            per_page_raw = request.query_params.get('per_page') or request.query_params.get('limit')
            per_page = int(per_page_raw) if per_page_raw else 20
            result = repo.paginate(jobs, page=page, per_page=per_page)
            serializer = JobListSerializer(result['results'], many=True)
            result['results'] = serializer.data
            return Response({'success': True, 'data': result}, status=status.HTTP_200_OK)
        except (ValueError, TypeError):
            return Response(
                {'success': False, 'message': 'Invalid coordinates'},
                status=status.HTTP_400_BAD_REQUEST,
            )


@extend_schema(tags=['Jobs'])
class EmployerJobListView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        parameters=[
            OpenApiParameter(name='search', type=str, description='Title / city match'),
            OpenApiParameter(name='status', type=str),
            OpenApiParameter(name='job_type', type=str),
            OpenApiParameter(name='page', type=int),
            OpenApiParameter(name='per_page', type=int),
        ],
        responses={200: JobListSerializer(many=True)},
        description='List jobs posted by current employer (Stage 04: search/status/type filters)',
    )
    def get(self, request):
        jobs = repo.get_by_employer(request.user.id)

        search = request.query_params.get('search')
        if search:
            from django.db.models import Q
            jobs_query = jobs.filter(
                Q(title__icontains=search) | Q(city__icontains=search) | Q(location__icontains=search)
            )
        else:
            jobs_query = jobs

        status_filter = request.query_params.get('status')
        if status_filter:
            jobs_query = jobs_query.filter(status=status_filter)

        job_type = request.query_params.get('job_type')
        if job_type:
            jobs_query = jobs_query.filter(job_type=job_type)

        try:
            page = int(request.query_params.get('page', 1))
        except (TypeError, ValueError):
            page = 1
        try:
            per_page = int(request.query_params.get('per_page', 20))
        except (TypeError, ValueError):
            per_page = 20
        result = repo.paginate(jobs_query, page=page, per_page=per_page)
        serializer = JobListSerializer(result['results'], many=True)
        result['results'] = serializer.data
        return Response({'success': True, 'data': result}, status=status.HTTP_200_OK)


@extend_schema(tags=['Jobs'])
class JobStatusView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer]

    @extend_schema(
        request=None,
        responses={200: OpenApiResponse(description='Job status updated')},
        description='Update job status (active/paused/closed/filled)',
    )
    def patch(self, request, pk):
        job = repo.get_by_id(pk)
        if not job:
            return Response(
                {'success': False, 'message': 'Job not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        if request.user != job.employer:
            return Response(
                {'success': False, 'message': 'Not authorized'},
                status=status.HTTP_403_FORBIDDEN,
            )
        new_status = request.data.get('status')
        if new_status not in ['draft', 'active', 'paused', 'closed', 'filled']:
            return Response(
                {'success': False, 'message': 'Invalid status'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        job.status = new_status
        job.save(update_fields=['status'])
        return Response(
            {'success': True, 'message': f'Job status updated to {new_status}'},
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Jobs'])
class CategoryListView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        responses={200: CategorySerializer(many=True)},
        description='List all job categories',
    )
    def get(self, request):
        categories = Category.objects.filter(is_active=True).order_by('sort_order', 'name')
        serializer = CategorySerializer(categories, many=True)
        return Response({'success': True, 'data': serializer.data}, status=status.HTTP_200_OK)


@extend_schema(tags=['Jobs'])
class SkillListView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        responses={200: SkillSerializer(many=True)},
        description='List all skills',
    )
    def get(self, request):
        skills = Skill.objects.filter(is_active=True)
        category_id = request.query_params.get('category')
        if category_id:
            skills = skills.filter(category_id=category_id)
        serializer = SkillSerializer(skills, many=True)
        return Response({'success': True, 'data': serializer.data}, status=status.HTTP_200_OK)


@extend_schema(tags=['Jobs'])
class CityListView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        responses={200: CitySerializer(many=True)},
        description='List all cities',
    )
    def get(self, request):
        cities = City.objects.filter(is_active=True)
        state = request.query_params.get('state')
        if state:
            cities = cities.filter(state__iexact=state)
        serializer = CitySerializer(cities, many=True)
        return Response({'success': True, 'data': serializer.data}, status=status.HTTP_200_OK)




# =============================================================================
# Saved jobs, search, recommendations, trending skills, reports, category jobs
# (Stage 01 integration repair - additive endpoints matching mobile/web calls)
# =============================================================================

def _get_per_page(request, default=20):
    """Accept both `per_page` (backend convention) and `limit` (mobile client)."""
    raw = request.query_params.get('per_page') or request.query_params.get('limit')
    try:
        value = int(raw) if raw is not None else default
    except (TypeError, ValueError):
        return default
    return max(1, min(value, 100))


def _get_page(request):
    try:
        return max(1, int(request.query_params.get('page', 1)))
    except (TypeError, ValueError):
        return 1


def _paginated_response(queryset, request, serializer_class):
    page = _get_page(request)
    per_page = _get_per_page(request)
    result = repo.paginate(queryset, page=page, per_page=per_page)
    result['results'] = serializer_class(result['results'], many=True).data
    return Response({'success': True, 'data': result}, status=status.HTTP_200_OK)


@extend_schema(tags=['Jobs'], responses={200: JobListSerializer(many=True)},
               description='List jobs saved by the authenticated user')
class SavedJobListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        saved = (
            SavedJob.objects.filter(user=request.user)
            .select_related('job', 'job__company', 'job__category')
            .order_by('-created_at')
        )
        page = _get_page(request)
        per_page = _get_per_page(request)
        result = repo.paginate(saved, page=page, per_page=per_page)
        # Serialize the related Job objects, not the SavedJob rows.
        jobs = [row.job for row in result['results']]
        result['results'] = JobListSerializer(jobs, many=True).data
        return Response({'success': True, 'data': result}, status=status.HTTP_200_OK)


@extend_schema(tags=['Jobs'],
               responses={201: OpenApiResponse(description='Job saved'), 200: OpenApiResponse(description='Already saved')},
               description='Save (bookmark) a job for the authenticated user')
class JobSaveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        job = repo.get_by_id(pk)
        if not job:
            return Response({'success': False, 'message': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)
        saved, created = SavedJob.objects.get_or_create(user=request.user, job=job)
        if created:
            repo.increment_saves(job.id)
            return Response(
                {'success': True, 'message': 'Job saved', 'data': {'is_saved': True}},
                status=status.HTTP_201_CREATED,
            )
        return Response(
            {'success': True, 'message': 'Job already saved', 'data': {'is_saved': True}},
            status=status.HTTP_200_OK,
        )

    @extend_schema(responses={200: OpenApiResponse(description='Job unsaved')},
                   description="Remove a job from the authenticated user's saved jobs")
    def delete(self, request, pk):
        job = repo.get_by_id(pk)
        if not job:
            return Response({'success': False, 'message': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)
        deleted, _ = SavedJob.objects.filter(user=request.user, job=job).delete()
        if deleted:
            job.save_count = max(0, job.save_count - 1)
            job.save(update_fields=['save_count'])
        return Response(
            {'success': True, 'message': 'Job removed from saved', 'data': {'is_saved': False}},
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Jobs'],
               parameters=[
                   OpenApiParameter(name='query', description='Search query', type=str),
                   OpenApiParameter(name='category', description='Category ID', type=str),
                   OpenApiParameter(name='location', description='City or state', type=str),
                   OpenApiParameter(name='job_type', description='Job type', type=str),
                   OpenApiParameter(name='ordering', description='latest|salary_high|salary_low|relevant', type=str),
               ],
               responses={200: JobListSerializer(many=True)},
               description='Search active jobs by query and filters')
class JobSearchView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        from django.db.models import Q

        queryset = repo.get_active_jobs()

        query = request.query_params.get('query') or request.query_params.get('search') or ''
        if query.strip():
            queryset = repo.search(query.strip(), queryset)

        category = request.query_params.get('category')
        if category:
            queryset = queryset.filter(category_id=category)

        location = request.query_params.get('location')
        if location:
            queryset = queryset.filter(
                Q(city__icontains=location) | Q(state__icontains=location) | Q(location__icontains=location)
            )

        job_type = request.query_params.get('job_type')
        if job_type:
            queryset = queryset.filter(job_type=job_type)

        # Salary range (annual/monthly numbers as stored on the job)
        salary_min = request.query_params.get('salary_min')
        if salary_min:
            try:
                queryset = queryset.filter(salary_max__gte=float(salary_min))
            except (TypeError, ValueError):
                pass
        salary_max = request.query_params.get('salary_max')
        if salary_max:
            try:
                queryset = queryset.filter(salary_min__lte=float(salary_max))
            except (TypeError, ValueError):
                pass

        # Experience: jobs open to a candidate with this many years of experience
        experience = request.query_params.get('experience')
        if experience not in (None, ''):
            try:
                years = float(experience)
                queryset = queryset.filter(experience_min__lte=years)
            except (TypeError, ValueError):
                pass

        # Education: match value inside the education_required JSON list
        education = request.query_params.get('education')
        if education:
            queryset = queryset.filter(education_required__icontains=education)

        # Fresher-friendly: jobs that accept zero experience
        fresher = request.query_params.get('fresher')
        if fresher in ('true', '1'):
            queryset = queryset.filter(experience_min=0)

        # Work from home
        remote = request.query_params.get('remote') or request.query_params.get('wfh')
        if remote in ('true', '1'):
            queryset = queryset.filter(is_remote=True)

        # Urgent hiring
        urgent = request.query_params.get('urgent')
        if urgent in ('true', '1'):
            from jobs.models import Job as JobModel
            queryset = queryset.filter(
                Q(is_urgent=True) | Q(urgency=JobModel.Urgency.HIGH)
            )

        ordering = request.query_params.get('ordering') or request.query_params.get('sort_by')
        if ordering == 'distance':
            # Sort by straight-line distance from the caller's coordinates
            lat = request.query_params.get('latitude')
            lng = request.query_params.get('longitude')
            if lat and lng:
                try:
                    lat_f, lng_f = float(lat), float(lng)
                    queryset = queryset.filter(latitude__isnull=False, longitude__isnull=False).annotate(
                        distance_km=_distance_annotation(lat_f, lng_f)
                    ).order_by('distance_km')
                except (TypeError, ValueError):
                    pass
        allowed_ordering = {
            'latest': '-created_at',
            'salary_high': '-salary_min',
            'salary_low': 'salary_min',
            'relevant': '-is_featured',
            'distance': None,  # handled above
        }
        if ordering in allowed_ordering and allowed_ordering[ordering]:
            queryset = queryset.order_by(allowed_ordering[ordering])

        return _paginated_response(queryset, request, JobListSerializer)


@extend_schema(tags=['Jobs'], responses={200: JobListSerializer(many=True)},
               description='Personalized job recommendations for the authenticated employee')
class JobRecommendedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        limit = _get_per_page(request, default=10)
        user_profile = {}
        employee_profile = getattr(request.user, 'employee_profile', None)
        if employee_profile:
            user_profile = {
                'skills': employee_profile.skills or [],
                'preferred_job_categories': employee_profile.preferred_job_categories or [],
                'preferred_locations': employee_profile.preferred_locations or [],
                'city': employee_profile.city or '',
            }

        from analytics.ai_services import JobRecommendationEngine

        saved_jobs = [
            sj.job for sj in
            SavedJob.objects.filter(user=request.user).select_related('job')[:20]
        ]
        recommendations = JobRecommendationEngine.recommend_jobs(user_profile, None, saved_jobs)

        if recommendations:
            jobs_by_id = {
                str(job.id): job
                for job in repo.get_active_jobs().select_related('company', 'category')
            }
            ordered = [jobs_by_id[r['job_id']] for r in recommendations if r['job_id'] in jobs_by_id]
        else:
            ordered = list(
                repo.get_active_jobs().select_related('company', 'category').order_by('-created_at')[:limit]
            )

        return Response(
            {
                'success': True,
                'data': {
                    'results': JobListSerializer(ordered, many=True).data,
                    'count': len(ordered),
                },
            },
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Jobs'], responses={200: OpenApiResponse(description='Trending skills across active jobs')},
               description='Most in-demand skills across active job postings')
class TrendingSkillsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        from collections import Counter

        counter = Counter()
        for skills in repo.get_active_jobs().values_list('skills_required', flat=True):
            if isinstance(skills, (list, tuple)):
                counter.update(s.strip() for s in skills if isinstance(s, str) and s.strip())

        limit = _get_per_page(request, default=15)
        most_common = counter.most_common(limit)
        return Response(
            {
                'success': True,
                'data': {
                    'skills': [name for name, _ in most_common],
                    'detailed': [{'skill': name, 'count': count} for name, count in most_common],
                },
            },
            status=status.HTTP_200_OK,
        )


@extend_schema(tags=['Jobs'], responses={201: OpenApiResponse(description='Report submitted')},
               description='Report a job posting for moderation')
class JobReportView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        job = repo.get_by_id(pk)
        if not job:
            return Response({'success': False, 'message': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)

        payload = request.data or {}
        reason = payload.get('reason', 'other')
        allowed_reasons = {choice for choice, _ in JobReport.Reason.choices}
        if reason not in allowed_reasons:
            return Response(
                {
                    'success': False,
                    'message': 'Invalid report reason',
                    'errors': {'reason': ['Must be one of: ' + ', '.join(sorted(allowed_reasons))]},
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        report, created = JobReport.objects.get_or_create(
            job=job,
            reported_by=request.user,
            defaults={'reason': reason, 'details': payload.get('details', '')},
        )
        if not created:
            return Response(
                {'success': True, 'message': 'You have already reported this job'},
                status=status.HTTP_200_OK,
            )
        return Response(
            {'success': True, 'message': 'Job reported. Our team will review it.'},
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=['Jobs'], responses={200: JobListSerializer(many=True)},
               description='List active jobs in a category')
class CategoryJobsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, pk):
        try:
            category = Category.objects.get(id=pk)
        except Category.DoesNotExist:
            return Response({'success': False, 'message': 'Category not found'}, status=status.HTTP_404_NOT_FOUND)
        queryset = (
            repo.get_by_category(category.id)
            .filter(status='active')
            .select_related('company', 'category')
        )
        return _paginated_response(queryset, request, JobListSerializer)


@extend_schema(tags=['Jobs'], responses={200: OpenApiResponse(description='Applicant count for a job')},
               description='Number of applications received for a job')
class JobApplicantsCountView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, pk):
        job = repo.get_by_id(pk)
        if not job:
            return Response({'success': False, 'message': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)
        real_count = job.applications.count()
        return Response(
            {'success': True, 'data': {'count': real_count}},
            status=status.HTTP_200_OK,
        )
