from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Profile, Donation, OilRequest, FoodReview, OilOffer, Notification

class UserSerializer(serializers.ModelSerializer):
    role = serializers.CharField(write_only=True)
    phone_number = serializers.CharField(write_only=True, required=False, allow_blank=True)
    address = serializers.CharField(write_only=True, required=False, allow_blank=True)
    hotel_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    owner_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    city = serializers.CharField(write_only=True, required=False, allow_blank=True)
    pincode = serializers.CharField(write_only=True, required=False, allow_blank=True)
    gps_location = serializers.CharField(write_only=True, required=False, allow_blank=True)
    org_name = serializers.CharField(write_only=True, required=False, allow_blank=True)

    contact_person = serializers.CharField(write_only=True, required=False, allow_blank=True)
    full_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    employee_id = serializers.CharField(write_only=True, required=False, allow_blank=True)
    industry_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    department = serializers.CharField(write_only=True, required=False, allow_blank=True)
    job_role = serializers.CharField(write_only=True, required=False, allow_blank=True)
    work_location = serializers.CharField(write_only=True, required=False, allow_blank=True)
    oil_type = serializers.CharField(write_only=True, required=False, allow_blank=True)
    quantity = serializers.CharField(write_only=True, required=False, allow_blank=True)
    condition = serializers.CharField(write_only=True, required=False, allow_blank=True)
    pickup_address = serializers.CharField(write_only=True, required=False, allow_blank=True)
    pickup_time = serializers.CharField(write_only=True, required=False, allow_blank=True)
    price_per_liter = serializers.CharField(write_only=True, required=False, allow_blank=True)
    status = serializers.CharField(write_only=True, required=False, allow_blank=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'password', 'role', 'phone_number', 'address',
            'hotel_name', 'owner_name', 'city', 'pincode', 'gps_location', 'org_name', 'contact_person',
            'full_name', 'employee_id', 'industry_name', 'department', 'job_role', 'work_location',
            'oil_type', 'quantity', 'condition', 'pickup_address', 'pickup_time', 'price_per_liter', 'status'
        ]
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        role = validated_data.pop('role')
        # Extract all profile fields
        profile_data = {
            'phone_number': validated_data.pop('phone_number', ''),
            'address': validated_data.pop('address', ''),
            'hotel_name': validated_data.pop('hotel_name', ''),
            'owner_name': validated_data.pop('owner_name', ''),
            'city': validated_data.pop('city', ''),
            'pincode': validated_data.pop('pincode', ''),
            'gps_location': validated_data.pop('gps_location', ''),
            'org_name': validated_data.pop('org_name', ''),
            'contact_person': validated_data.pop('contact_person', ''),
            'full_name': validated_data.pop('full_name', ''),
            'employee_id': validated_data.pop('employee_id', ''),
            'industry_name': validated_data.pop('industry_name', ''),
            'department': validated_data.pop('department', ''),
            'job_role': validated_data.pop('job_role', ''),
            'work_location': validated_data.pop('work_location', ''),
            'oil_type': validated_data.pop('oil_type', ''),
            'quantity': validated_data.pop('quantity', ''),
            'condition': validated_data.pop('condition', ''),
            'pickup_address': validated_data.pop('pickup_address', ''),
            'pickup_time': validated_data.pop('pickup_time', ''),
            'price_per_liter': validated_data.pop('price_per_liter', ''),
            'status': validated_data.pop('status', 'Requested'),
        }
        user = User.objects.create_user(**validated_data)
        Profile.objects.create(user=user, role=role, **profile_data)
        return user

    def update(self, instance, validated_data):
        # Handle password update if provided
        password = validated_data.pop('password', None)
        if password:
            instance.set_password(password)
        
        # Update User fields
        instance.username = validated_data.get('username', instance.username)
        instance.email = validated_data.get('email', instance.email)
        instance.save()
        
        # Update Profile fields
        profile = instance.profile
        role = validated_data.pop('role', profile.role)
        profile.role = role
        
        for attr, value in validated_data.items():
            if hasattr(profile, attr):
                setattr(profile, attr, value)
        profile.save()
        
        return instance

class ProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'username', 'email', 'display_name', 'role', 'phone_number', 'address',
            'hotel_name', 'org_name', 'industry_name', 'full_name', 'owner_name',
            'city', 'pincode', 'work_location', 'contact_person'
        ]

    def get_display_name(self, obj):
        return obj.hotel_name or obj.org_name or obj.industry_name or obj.full_name or obj.user.username

class FoodReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodReview
        fields = ['id', 'rating', 'comment', 'created_at']

class DonationSerializer(serializers.ModelSerializer):
    donor_name = serializers.CharField(source='donor.user.username', read_only=True)
    hotel_name = serializers.CharField(source='donor.hotel_name', read_only=True)
    display_name = serializers.SerializerMethodField()
    accepted_by_name = serializers.CharField(source='accepted_by.org_name', read_only=True)
    review = FoodReviewSerializer(read_only=True)
    
    class Meta:
        model = Donation
        fields = [
            'id', 'donor_name', 'hotel_name', 'display_name', 'captured_name', 'accepted_by_name', 
            'item_name', 'food_type', 'preparation_time', 'expiry_time', 
            'pickup_address', 'latitude', 'longitude', 'contact_number', 'status', 'created_at', 'review'
        ]


    def get_display_name(self, obj):
        if obj.captured_name:
            return obj.captured_name
        p = obj.donor
        return p.hotel_name or p.org_name or p.industry_name or p.full_name or p.user.username


class OilOfferSerializer(serializers.ModelSerializer):
    industry_name = serializers.CharField(source='industry_partner.industry_name', read_only=True)
    
    class Meta:
        model = OilOffer
        fields = ['id', 'industry_name', 'price_offer', 'status', 'created_at']

class OilRequestSerializer(serializers.ModelSerializer):
    requester_name = serializers.CharField(source='requester.user.username', read_only=True)
    hotel_name = serializers.CharField(source='requester.hotel_name', read_only=True)
    display_name = serializers.SerializerMethodField()
    industry_name = serializers.CharField(source='requester.industry_name', read_only=True)
    offers = OilOfferSerializer(many=True, read_only=True)
    
    class Meta:
        model = OilRequest
        fields = [
            'id', 'requester_name', 'hotel_name', 'display_name', 'captured_name', 'industry_name', 'oil_type', 'quantity', 
            'condition', 'pickup_address', 'latitude', 'longitude', 'pickup_time', 'expected_price', 'status', 'created_at', 'offers'
        ]


    def get_display_name(self, obj):
        if obj.captured_name:
            return obj.captured_name
        p = obj.requester
        return p.hotel_name or p.org_name or p.industry_name or p.full_name or p.user.username


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'title', 'message', 'is_read', 'created_at', 'notification_type', 'related_id']

