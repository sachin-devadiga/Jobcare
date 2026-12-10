from django.urls import path
from . import views
from .employer_views import (
    EmployerApplicationsView, EmployerBulkStatusView,
    EmployerInterviewsView, InterviewRescheduleView, InterviewCancelView,
)

urlpatterns = [
    path('apply/', views.ApplyForJobView.as_view(), name='application-apply'),
    path('my-applications/', views.MyApplicationsView.as_view(), name='application-my'),
    path('employer/all/', EmployerApplicationsView.as_view(), name='employer-applications'),
    path('employer/interviews/', EmployerInterviewsView.as_view(), name='employer-interviews'),
    path('bulk-status/', EmployerBulkStatusView.as_view(), name='employer-bulk-status'),
    path('<uuid:pk>/interview/reschedule/', InterviewRescheduleView.as_view(), name='interview-reschedule'),
    path('<uuid:pk>/interview/cancel/', InterviewCancelView.as_view(), name='interview-cancel'),
    path('<uuid:pk>/', views.ApplicationDetailView.as_view(), name='application-detail'),
    path('<uuid:pk>/status/', views.ApplicationStatusUpdateView.as_view(), name='application-status'),
    path('<uuid:pk>/interview/', views.ApplicationInterviewView.as_view(), name='application-interview'),
    path('<uuid:pk>/withdraw/', views.WithdrawApplicationView.as_view(), name='application-withdraw'),
    path('job/<uuid:job_id>/', views.JobApplicationsView.as_view(), name='application-job-list'),
]
