from django.contrib import admin
from .models import Profile, Donation, OilRequest, FoodReview, OilOffer

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'phone_number', 'city')
    search_fields = ('user__username', 'role', 'hotel_name', 'org_name')
    list_filter = ('role', 'status')

@admin.register(Donation)
class DonationAdmin(admin.ModelAdmin):
    list_display = ('item_name', 'donor', 'food_type', 'status', 'created_at')
    list_filter = ('status', 'created_at')

@admin.register(FoodReview)
class FoodReviewAdmin(admin.ModelAdmin):
    list_display = ('donation', 'rating', 'created_at')

@admin.register(OilRequest)
class OilRequestAdmin(admin.ModelAdmin):
    list_display = ('requester', 'oil_type', 'quantity', 'status', 'created_at')
    list_filter = ('status', 'created_at')

@admin.register(OilOffer)
class OilOfferAdmin(admin.ModelAdmin):
    list_display = ('oil_request', 'industry_partner', 'price_offer', 'status')
