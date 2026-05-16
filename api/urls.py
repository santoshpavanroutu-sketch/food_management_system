from django.urls import path
from .views import (
    api_root, RegisterView, LoginView, SendOTPView, VerifyOTPView, DashboardView, ResetPasswordView,
    DonationListView, DonationDetailView, DonationActionView, FoodReviewView,
    OilRequestListView, OilRequestDetailView, OilOfferView, OilActionView,
    UpdateProfileView, DeleteAccountView,
    NotificationListView, NotificationReadView, NotificationDeleteView, NotificationClearAllView, TimesheetView
)

urlpatterns = [
    path('', api_root, name='api-root'),
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('send-otp/', SendOTPView.as_view(), name='send-otp'),
    path('verify-otp/', VerifyOTPView.as_view(), name='verify-otp'),
    path('reset-password/', ResetPasswordView.as_view(), name='reset-password'),
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
    
    # Food Alerts
    path('donations/', DonationListView.as_view(), name='donation-list'),
    path('donations/<int:pk>/', DonationDetailView.as_view(), name='donation-detail'),
    path('donations/<int:pk>/action/', DonationActionView.as_view(), name='donation-action'),
    path('donations/<int:donation_id>/review/', FoodReviewView.as_view(), name='food-review'),
    
    # Oil Requests
    path('oil-requests/', OilRequestListView.as_view(), name='oil-request-list'),
    path('oil-requests/<int:pk>/', OilRequestDetailView.as_view(), name='oil-request-detail'),
    path('oil-requests/<int:request_id>/offer/', OilOfferView.as_view(), name='oil-offer'),
    path('oil-requests/<int:request_id>/action/', OilActionView.as_view(), name='oil-action'),

    # Profile
    path('profile/update/', UpdateProfileView.as_view(), name='profile-update'),
    path('profile/delete/', DeleteAccountView.as_view(), name='profile-delete'),

    # Notifications & Timesheet
    path('notifications/', NotificationListView.as_view(), name='notification-list'),
    path('notifications/<int:pk>/read/', NotificationReadView.as_view(), name='notification-read'),
    path('notifications/<int:pk>/', NotificationDeleteView.as_view(), name='notification-delete'),
    path('notifications/clear-all/', NotificationClearAllView.as_view(), name='notification-clear-all'),
    path('timesheet/', TimesheetView.as_view(), name='timesheet'),
]
