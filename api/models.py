from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import random
import datetime

class Profile(models.Model):
    ROLE_CHOICES = [
        ('hotel', 'Hotel'),
        ('ngo', 'Donation Bank'),
        ('industry', 'Oil Industry'),
        ('DONOR', 'Food Donor'),
        ('BANK', 'Food Donation Bank'),
        ('DONATION_BANK', 'Donation Bank'),
        ('OIL_LISTING', 'Oil Listing'),
        ('OIL_INDUSTRY', 'Oil Industry'),
    ]
    user = models.OneToOneField(User, related_name='profile', on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    
    # Hotel fields
    hotel_name = models.CharField(max_length=255, blank=True, null=True)
    owner_name = models.CharField(max_length=255, blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    pincode = models.CharField(max_length=10, blank=True, null=True)
    gps_location = models.CharField(max_length=255, blank=True, null=True)

    
    # Donation Bank fields
    org_name = models.CharField(max_length=255, blank=True, null=True)
    contact_person = models.CharField(max_length=255, blank=True, null=True)
    
    # Oil Industry fields
    full_name = models.CharField(max_length=255, blank=True, null=True)
    employee_id = models.CharField(max_length=50, blank=True, null=True)
    industry_name = models.CharField(max_length=255, blank=True, null=True)
    department = models.CharField(max_length=100, blank=True, null=True)
    job_role = models.CharField(max_length=100, blank=True, null=True)
    work_location = models.CharField(max_length=255, blank=True, null=True)
    
    # Oil Listing fields (as part of profile for simplicity)
    oil_type = models.CharField(max_length=100, blank=True, null=True)
    quantity = models.CharField(max_length=100, blank=True, null=True)
    condition = models.CharField(max_length=100, blank=True, null=True)
    pickup_address = models.TextField(blank=True, null=True)
    pickup_time = models.CharField(max_length=100, blank=True, null=True)
    price_per_liter = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=50, default='Requested', blank=True, null=True)

    otp = models.CharField(max_length=6, blank=True, null=True)
    otp_expiry = models.DateTimeField(blank=True, null=True)

    def generate_otp(self):
        self.otp = str(random.randint(100000, 999999))
        self.otp_expiry = timezone.now() + datetime.timedelta(minutes=10)
        self.save()
        return self.otp

    def __str__(self):
        return f"{self.user.username} - {self.role}"

class Donation(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('ACCEPTED', 'Accepted'),
        ('COLLECTED', 'Collected'),
        ('DELIVERED', 'Delivered'),
        ('REJECTED', 'Rejected'),
    ]
    donor = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='donations')
    accepted_by = models.ForeignKey(Profile, on_delete=models.SET_NULL, null=True, blank=True, related_name='accepted_pickups')
    
    item_name = models.CharField(max_length=100) # "enter" field
    food_type = models.CharField(max_length=100, blank=True, null=True)
    preparation_time = models.CharField(max_length=100, blank=True, null=True)
    expiry_time = models.CharField(max_length=100, blank=True, null=True)
    pickup_address = models.TextField(blank=True, null=True)
    contact_number = models.CharField(max_length=15, blank=True, null=True)
    
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)
    captured_name = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"{self.item_name} by {self.donor.user.username}"


class FoodReview(models.Model):
    donation = models.OneToOneField(Donation, on_delete=models.CASCADE, related_name='review')
    rating = models.IntegerField() # 1-5 stars
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Review for {self.donation.item_name} - {self.rating} stars"

class OilRequest(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('OFFER_RECEIVED', 'Offer Received'),
        ('CONFIRMED', 'Confirmed'),
        ('COMPLETED', 'Completed'),
        ('REJECTED', 'Rejected'),
    ]
    requester = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='oil_requests')
    industry_partner = models.ForeignKey(Profile, on_delete=models.SET_NULL, null=True, blank=True, related_name='partner_oil_deals')
    
    oil_type = models.CharField(max_length=100, blank=True, null=True)
    quantity = models.CharField(max_length=50, blank=True, null=True)
    condition = models.CharField(max_length=100, blank=True, null=True)
    pickup_address = models.TextField(blank=True, null=True)
    pickup_time = models.CharField(max_length=100, blank=True, null=True)
    expected_price = models.CharField(max_length=50, blank=True, null=True)
    
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)
    captured_name = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"Oil Request ({self.oil_type}) by {self.requester.user.username}"


class OilOffer(models.Model):
    oil_request = models.ForeignKey(OilRequest, on_delete=models.CASCADE, related_name='offers')
    industry_partner = models.ForeignKey(Profile, on_delete=models.CASCADE)
    price_offer = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=20, default='PENDING') # PENDING, ACCEPTED, REJECTED
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Offer of {self.price_offer} for {self.oil_request.oil_type}"

class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications', null=True, blank=True)
    title = models.CharField(max_length=255, blank=True, null=True)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    notification_type = models.CharField(max_length=50, blank=True, null=True)
    related_id = models.IntegerField(blank=True, null=True) # ID of the related object (Donation, OilRequest, etc.)

    def __str__(self):
        return f"{'Admin' if not self.user else self.user.username} - {self.message[:20]}"
