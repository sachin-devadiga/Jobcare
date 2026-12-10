from django.urls import path, include
from . import views

urlpatterns = [
    path('dashboard/', views.DashboardStatsView.as_view(), name='analytics-dashboard'),
    path('jobs/<uuid:pk>/', views.JobAnalyticsView.as_view(), name='analytics-job'),
    path('jobs/', views.EmployerJobsOverviewView.as_view(), name='analytics-jobs-overview'),
    path('applications/', views.ApplicationAnalyticsView.as_view(), name='analytics-applications'),
    path('application-trends/', views.EmployerApplicationTrendsView.as_view(), name='analytics-application-trends'),
]

urlpatterns += [
    path('ai/', include('analytics.ai_urls')),
]
