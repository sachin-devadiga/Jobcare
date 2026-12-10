from django.urls import path
from . import views

urlpatterns = [
    path('', views.JobListCreateView.as_view(), name='job-list-create'),
    path('search/', views.JobSearchView.as_view(), name='job-search'),
    path('saved/', views.SavedJobListView.as_view(), name='job-saved-list'),
    path('recommended/', views.JobRecommendedView.as_view(), name='job-recommended'),
    path('trending-skills/', views.TrendingSkillsView.as_view(), name='job-trending-skills'),
    path('nearby/', views.NearbyJobsView.as_view(), name='job-nearby'),
    path('my-listings/', views.EmployerJobListView.as_view(), name='job-my-listings'),
    path('categories/', views.CategoryListView.as_view(), name='job-categories'),
    path('categories/<uuid:pk>/jobs/', views.CategoryJobsView.as_view(), name='category-jobs'),
    path('skills/', views.SkillListView.as_view(), name='job-skills'),
    path('cities/', views.CityListView.as_view(), name='job-cities'),
    path('<uuid:pk>/save/', views.JobSaveView.as_view(), name='job-save'),
    path('<uuid:pk>/report/', views.JobReportView.as_view(), name='job-report'),
    path('<uuid:pk>/applicants-count/', views.JobApplicantsCountView.as_view(), name='job-applicants-count'),
    path('<uuid:pk>/duplicate/', views.JobDuplicateView.as_view(), name='job-duplicate'),
    path('<uuid:pk>/status-action/', views.JobStatusActionView.as_view(), name='job-status-action'),
    path('<uuid:pk>/', views.JobDetailView.as_view(), name='job-detail'),
    path('<uuid:pk>/status/', views.JobStatusView.as_view(), name='job-status'),
]
