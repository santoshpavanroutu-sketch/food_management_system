from django.urls import path
from .views import send_food_alert, get_food_alerts, accept_alert, update_status, add_review

urlpatterns = [
    path('', get_food_alerts, name='food-root'),
    path('send/', send_food_alert, name='send-alert'),
    path('list/', get_food_alerts, name='get-alerts'),
    path('accept/', accept_alert, name='accept-alert'),
    path('status/', update_status, name='update-status'),
    path('review/', add_review, name='add-review'),
]

