from django.urls import path
from . import views
from .candidate_views import CandidateDiscoveryView

urlpatterns = [
    path('profile/', views.EmployeeProfileView.as_view(), name='user-profile'),
    path('profile/avatar/', views.ProfileAvatarUploadView.as_view(), name='user-profile-avatar'),
    path('profile/voice-resume/', views.ProfileVoiceResumeUploadView.as_view(), name='user-profile-voice-resume'),
    path('profile/<uuid:pk>/', views.EmployeeProfileDetailView.as_view(), name='user-profile-detail'),
    path('profile/completion-score/', views.ProfileCompletionView.as_view(), name='user-profile-completion'),
    path('profile/resume-pdf/', views.ProfileResumePDFView.as_view(), name='user-profile-resume-pdf'),
    path('candidates/search/', CandidateDiscoveryView.as_view(), name='candidate-discovery'),
]
