from django.contrib import admin
from .models import FoodAlert, FoodReview

@admin.register(FoodAlert)
class FoodAlertAdmin(admin.ModelAdmin):
    list_display = ('restaurant_name', 'food_name', 'quantity', 'status', 'created_at')
    search_fields = ('restaurant_name', 'restaurant_email', 'food_name')
    list_filter = ('status', 'created_at')

@admin.register(FoodReview)
class FoodReviewAdmin(admin.ModelAdmin):
    list_display = ('alert', 'rating', 'comment')
    list_filter = ('rating',)
