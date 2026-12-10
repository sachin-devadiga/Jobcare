"""Employer-facing applicant serializer (Stage 04).

Privacy policy:
 - The employer sees the candidate's APPLICATION context (name, profile
   summary, resume links) for candidates who applied to their own jobs.
 - Phone numbers are NEVER exposed. Email is not included here either; the
   existing /applications/{id}/ detail payload is the only place the
   applicant's email surfaces, and only for owned jobs.
"""
from rest_framework import serializers

from .models import Application


class EmployerApplicantSerializer(serializers.ModelSerializer):
    job_details = serializers.SerializerMethodField()
    candidate = serializers.SerializerMethodField()

    class Meta:
        model = Application
        fields = [
            'id', 'job', 'job_details', 'candidate',
            'status', 'ai_match_score', 'cover_letter',
            'resume_url', 'voice_resume_url',
            'employer_notes', 'rejection_reason',
            'interview_date', 'interview_time', 'interview_location', 'interview_type',
            'created_at', 'updated_at',
        ]

    def get_job_details(self, obj):
        job = obj.job
        return {
            'id': str(job.id),
            'title': job.title,
            'city': job.city,
            'company_name': job.company.name if job.company else '',
            'salary_min': job.salary_min,
            'salary_max': job.salary_max,
        }

    def get_candidate(self, obj):
        profile = getattr(obj.employee, 'employee_profile', None)
        candidate = {
            'id': str(obj.employee.id),
            'name': profile.full_name if profile else obj.employee.name,
            'avatar': (profile.avatar.url if profile and profile.avatar else None) if profile else None,
            'city': profile.city if profile else '',
            'state': profile.state if profile else '',
            'skills': profile.skills if profile else [],
            'experience_years': float(profile.experience_years) if profile and profile.experience_years is not None else 0,
            'education': profile.education if profile else [],
            'expected_salary': profile.expected_salary if profile else None,
            'availability': profile.availability if profile else '',
            'resume_url': profile.resume_url if profile else '',
            'profile_completion_score': profile.profile_completion_score if profile else 0,
        }
        # Deliberately omitted: email, phone, aadhaar, address, pincode.
        return candidate
