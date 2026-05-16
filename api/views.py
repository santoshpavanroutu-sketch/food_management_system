from rest_framework.decorators import api_view, permission_classes
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from .models import Profile, Donation, OilRequest, FoodReview, OilOffer, Notification
from .serializers import (
    UserSerializer, ProfileSerializer, DonationSerializer, OilRequestSerializer, 
    FoodReviewSerializer, OilOfferSerializer, NotificationSerializer
)
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings

@api_view(['GET'])
def api_root(request):
    return Response({
        "message": "Welcome to FoodBridge API",
        "endpoints": {
            "register": "/api/register/",
            "login": "/api/login/",
            "dashboard": "/api/dashboard/",
            "food": "/api/food/"
        }
    })

def send_otp_email(user, otp, email=None):
    profile = user.profile
    role = (profile.role or "").lower()
    
    # Identify display name (use registered business/org name if available, otherwise username)
    display_name = user.username
    if role in ['hotel', 'donor']:
        display_name = profile.hotel_name or user.username
    elif role in ['ngo', 'donation_bank', 'bank']:
        display_name = profile.org_name or user.username
    elif role in ['industry', 'oil_industry', 'oil_listing']:
        display_name = profile.industry_name or user.username
    
    subject = f'Your FoodBridge Verification Code - {user.username}'
    message = f'Hi {display_name},\n\nYour OTP is: {otp}\n\nThis code will expire in 10 minutes.'
    email_from = settings.EMAIL_HOST_USER
    recipient_list = [email or user.email]
    try:
        send_mail(subject, message, email_from, recipient_list)
        return True
    except Exception as e:
        print(f"[EMAIL FAILED] {e}")
        return False

def send_welcome_email(user):
    profile = user.profile
    role = (profile.role or "").lower()
    email_from = settings.EMAIL_HOST_USER
    recipient_list = [user.email]
    subject = 'Welcome to FoodBridge!'
    
    # Identify display name
    display_name = user.username
    if role in ['hotel', 'donor']:
        display_name = profile.hotel_name or user.username
    elif role in ['ngo', 'donation_bank', 'bank']:
        display_name = profile.org_name or user.username
    elif role in ['industry', 'oil_industry', 'oil_listing']:
        display_name = profile.industry_name or user.username

    message = ""
    
    if role in ['hotel', 'donor']:
        message = f"""Dear {display_name},

Welcome to FoodBridge!

Thank you for registering as a Food Donor. Your contribution can help reduce food waste and feed people in need.

You can now:
• Add surplus food details
• Send donation alerts to nearby NGOs
• Track pickup status
• View your donation impact

Together, we can make a difference!

Regards,
FoodBridge Team
support@foodbridge.com"""

    elif role in ['ngo', 'donation_bank', 'bank']:
        message = f"""Dear {display_name},

Welcome to FoodBridge!

Thank you for registering as a Donation Partner. You are now part of a mission to fight hunger and food wastage.

You can now:
• Receive food donation alerts from nearby hotels
• Accept or reject requests
• Manage food distribution
• Track incoming donations

Thank you for helping the community!

Regards,
FoodBridge Team
support@foodbridge.com"""

    elif role in ['industry', 'oil_industry', 'oil_listing']:
        message = f"""Dear {display_name},

Welcome to FoodBridge!

Thank you for registering as an Oil Recycling Partner.

You can now:
• Receive used cooking oil requests from hotels
• Send price quotations
• Schedule pickups
• Track oil processing records

Let’s work together for a sustainable environment.

Regards,
FoodBridge Team
support@foodbridge.com"""

    if not message:
        # Fallback message
        message = f"""Dear {display_name},

Welcome to FoodBridge!

Thank you for joining our community. Together, we can make a difference in reducing waste and helping those in need.

Regards,
FoodBridge Team
support@foodbridge.com"""

    if message:
        try:
            print(f"[DEBUG] Attempting to send welcome email to: {user.email} (Role: {role})")
            if not user.email:
                print("[DEBUG] User email is empty! Cannot send email.")
                return False
            send_mail(subject, message, email_from, recipient_list)
            print(f"[WELCOME EMAIL SENT] Role: {role} | Recipient: {user.email}")
            return True
        except Exception as e:
            print(f"[WELCOME EMAIL FAILED] Error: {e}")
            return False
    else:
        print(f"[DEBUG] No welcome message generated for role: {role}")
    return False

class RegisterView(APIView):
    def post(self, request):
        username = request.data.get('username')
        email = request.data.get('email')
        print(f"[DEBUG] Register request for username: {username}, email: {email}")
        user = User.objects.filter(username=username).first()
        if not user and email:
            user = User.objects.filter(email=email).first()
        is_new_user = user is None
        print(f"[DEBUG] is_new_user: {is_new_user}")
        if not is_new_user:
            serializer = UserSerializer(user, data=request.data, partial=True)
        else:
            serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            profile = user.profile
            
            # Send welcome email
            send_welcome_email(user)
            
            # Create in-app welcome notification
            Notification.objects.create(
                user=user,
                title="Welcome to FoodBridge!",
                message=f"Hi {user.username}, thank you for joining our mission to reduce waste and fight hunger. Let's make a difference together!",
                notification_type="WELCOME"
            )

            # Auto-create OilRequest from profile data for OIL_LISTING hotels at registration
            if is_new_user and profile.role in ['OIL_LISTING', 'oil_listing', 'hotel', 'HOTEL']:
                if profile.oil_type or profile.quantity:
                    profile_display_name = profile.hotel_name or profile.org_name or profile.industry_name or profile.full_name or user.username
                    OilRequest.objects.create(
                        requester=profile,
                        oil_type=profile.oil_type or '',
                        quantity=profile.quantity or '',
                        condition=profile.condition or '',
                        pickup_address=profile.pickup_address or profile.address or '',
                        pickup_time=profile.pickup_time or '',
                        status='PENDING',
                        captured_name=profile_display_name
                    )
                    print(f"[AUTO OIL REQUEST] Created OilRequest for {user.username} ({profile.role}) with captured_name: {profile_display_name}")

                
            token, _ = Token.objects.get_or_create(user=user)
            response_data = serializer.data
            response_data['token'] = token.key
            response_data['role'] = profile.role
            return Response(response_data, status=status.HTTP_201_CREATED if is_new_user else status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LoginView(APIView):
    def post(self, request):
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')
        
        user = None
        # Try authenticate with username/password
        if username:
            user = authenticate(username=username, password=password)
            if not user and '@' in username:
                user_obj = User.objects.filter(email=username).first()
                if user_obj:
                    user = authenticate(username=user_obj.username, password=password)
        
        # If still not found and email is provided separately
        if not user and email:
            user_obj = User.objects.filter(email=email).first()
            if user_obj:
                user = authenticate(username=user_obj.username, password=password)
        
        if user:
            # Security: If email was provided, it MUST match the user's email
            if email and user.email.lower() != email.lower():
                return Response({"error": "The provided email does not match the account for this username."}, status=status.HTTP_401_UNAUTHORIZED)
            
            # If username was provided, and it was actually an email, ensure it matches
            if username and '@' in username and user.email.lower() != username.lower():
                # This case is handled by authenticate usually, but good to be safe
                pass

            send_to_email = email or user.email
            profile = user.profile
            otp = profile.generate_otp()
            email_sent = send_otp_email(user, otp, send_to_email)
            
            print(f"[LOGIN] User: {user.username} | Email: {send_to_email} | OTP: {otp}")
            
            return Response({
                "message": f"OTP sent to {send_to_email}" if email_sent else "Failed to send email. Check console.",
                "username": user.username,
                "email": user.email,
                "otp_dev": otp,
                "email_sent": email_sent
            }, status=status.HTTP_200_OK)
        
        return Response({"error": "Invalid username, email, or password."}, status=status.HTTP_401_UNAUTHORIZED)

class SendOTPView(APIView):
    def post(self, request):
        email = request.data.get('email')
        username = request.data.get('username')
        user = User.objects.filter(email=email).first() or User.objects.filter(username=username).first()
        if not user:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        profile = user.profile
        otp = profile.generate_otp()
        email_sent = send_otp_email(user, otp, email)
        return Response({"message": "OTP sent.", "otp_dev": otp, "email_sent": email_sent}, status=status.HTTP_200_OK)

class VerifyOTPView(APIView):
    def post(self, request):
        username = request.data.get('username')
        otp = request.data.get('otp')
        mode = request.data.get('mode')
        user = User.objects.filter(username=username).first() or User.objects.filter(email=username).first()
        if not user:
            return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)
        profile = user.profile
        if profile.otp == otp:
            if mode == 'reset':
                return Response({"message": "OTP verified."}, status=status.HTTP_200_OK)
            profile.otp = None
            profile.save()
            token, _ = Token.objects.get_or_create(user=user)
            return Response({"token": token.key, "username": user.username, "role": profile.role}, status=status.HTTP_200_OK)
        return Response({"error": "Invalid OTP"}, status=status.HTTP_400_BAD_REQUEST)

class ResetPasswordView(APIView):
    def post(self, request):
        email = request.data.get('email')
        otp = request.data.get('otp')
        new_password = request.data.get('new_password')
        user = User.objects.filter(email=email).first()
        if user and user.profile.otp == otp:
            user.set_password(new_password)
            user.save()
            return Response({"message": "Password reset successful."})
        return Response({"error": "Invalid OTP"}, status=status.HTTP_400_BAD_REQUEST)

class DonationListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if request.user.profile.role in ['ngo', 'DONATION_BANK', 'BANK']:
            donations = Donation.objects.filter(status='PENDING')
        else:
            donations = Donation.objects.filter(donor=request.user.profile)
        return Response(DonationSerializer(donations, many=True).data)

    def post(self, request):
        serializer = DonationSerializer(data=request.data)
        if serializer.is_valid():
            profile = request.user.profile
            captured_name = profile.hotel_name or profile.org_name or profile.industry_name or profile.full_name or request.user.username
            donation = serializer.save(donor=profile, captured_name=captured_name)

            # Notify all NGO / Donation Bank users about the new food alert
            ngo_profiles = Profile.objects.filter(role__in=['ngo', 'DONATION_BANK', 'BANK'])
            for ngo_profile in ngo_profiles:
                Notification.objects.create(
                    user=ngo_profile.user,
                    title="New Food Donation",
                    message=f"A new food donation '{donation.item_name}' is available from {request.user.profile.hotel_name or request.user.username}.",
                    notification_type="FOOD_DONATED",
                    related_id=donation.id
                )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class DonationDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get_object(self, pk, user):
        try:
            # Only allow access if the user is the donor or if they are staff
            if user.is_staff:
                return Donation.objects.get(pk=pk)
            return Donation.objects.get(pk=pk, donor=user.profile)
        except Donation.DoesNotExist:
            return None

    def get(self, request, pk):
        donation = self.get_object(pk, request.user)
        if not donation:
            return Response({"error": "Not found or permission denied"}, status=status.HTTP_404_NOT_FOUND)
        return Response(DonationSerializer(donation).data)

    def put(self, request, pk):
        donation = self.get_object(pk, request.user)
        if not donation:
            return Response({"error": "Not found or permission denied"}, status=status.HTTP_404_NOT_FOUND)
        
        # Only allow updates if status is PENDING
        if donation.status != 'PENDING' and not request.user.is_staff:
            return Response({"error": "Can only update pending donations"}, status=status.HTTP_400_BAD_REQUEST)

        serializer = DonationSerializer(donation, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        donation = self.get_object(pk, request.user)
        if not donation:
            return Response({"error": "Not found or permission denied"}, status=status.HTTP_404_NOT_FOUND)
        donation.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

class DonationActionView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, pk):
        donation = Donation.objects.get(pk=pk)
        action = request.data.get('action')
        profile = request.user.profile

        if action == 'accept' and profile.role in ['ngo', 'DONATION_BANK', 'BANK']:
            donation.status = 'ACCEPTED'
            donation.accepted_by = profile
            Notification.objects.create(
                user=donation.donor.user,
                title="Donation Accepted",
                message=f"Your food donation '{donation.item_name}' was accepted by {profile.org_name or profile.user.username}.",
                notification_type="FOOD_ACCEPTED",
                related_id=donation.id
            )
        elif action == 'deliver' and donation.accepted_by == profile:
            donation.status = 'DELIVERED'
            Notification.objects.create(
                user=donation.donor.user,
                title="Donation Delivered",
                message=f"Your food donation '{donation.item_name}' has been successfully marked as delivered.",
                notification_type="FOOD_DELIVERED",
                related_id=donation.id
            )
        elif action == 'reject':
            donation.status = 'REJECTED'
        
        donation.save()
        return Response(DonationSerializer(donation).data)

class FoodReviewView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, donation_id):
        donation = Donation.objects.get(pk=donation_id)
        if donation.status != 'DELIVERED':
            return Response({"error": "Can only review delivered food."}, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = FoodReviewSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(donation=donation)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class OilRequestListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if request.user.profile.role in ['industry', 'OIL_INDUSTRY']:
            requests = OilRequest.objects.all()
        else:
            requests = OilRequest.objects.filter(requester=request.user.profile)
        return Response(OilRequestSerializer(requests, many=True).data)

    def post(self, request):
        serializer = OilRequestSerializer(data=request.data)
        if serializer.is_valid():
            profile = request.user.profile
            captured_name = profile.hotel_name or profile.org_name or profile.industry_name or profile.full_name or request.user.username
            oil_req = serializer.save(requester=profile, captured_name=captured_name)

            # Notify all Oil Industry users about the new oil request
            industry_profiles = Profile.objects.filter(role__in=['industry', 'OIL_INDUSTRY'])
            for ind_profile in industry_profiles:
                Notification.objects.create(
                    user=ind_profile.user,
                    title="New Oil Request",
                    message=f"New oil recycling request from {request.user.profile.hotel_name or request.user.username}: {oil_req.oil_type} ({oil_req.quantity}L).",
                    notification_type="OIL_REQUESTED",
                    related_id=oil_req.id
                )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class OilRequestDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get_object(self, pk, user):
        try:
            if user.is_staff:
                return OilRequest.objects.get(pk=pk)
            return OilRequest.objects.get(pk=pk, requester=user.profile)
        except OilRequest.DoesNotExist:
            return None

    def get(self, request, pk):
        oil_request = self.get_object(pk, request.user)
        if not oil_request:
            return Response({"error": "Not found or permission denied"}, status=status.HTTP_404_NOT_FOUND)
        return Response(OilRequestSerializer(oil_request).data)

    def put(self, request, pk):
        oil_request = self.get_object(pk, request.user)
        if not oil_request:
            return Response({"error": "Not found or permission denied"}, status=status.HTTP_404_NOT_FOUND)
        
        # Only allow updates if status is PENDING
        if oil_request.status != 'PENDING' and not request.user.is_staff:
            return Response({"error": "Can only update pending oil requests"}, status=status.HTTP_400_BAD_REQUEST)

        serializer = OilRequestSerializer(oil_request, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        oil_request = self.get_object(pk, request.user)
        if not oil_request:
            return Response({"error": "Not found or permission denied"}, status=status.HTTP_404_NOT_FOUND)
        oil_request.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

class OilOfferView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, request_id):
        oil_request = OilRequest.objects.get(pk=request_id)
        serializer = OilOfferSerializer(data=request.data)
        if serializer.is_valid():
            offer = serializer.save(oil_request=oil_request, industry_partner=request.user.profile)
            oil_request.status = 'OFFER_RECEIVED'
            oil_request.save()
            Notification.objects.create(
                user=oil_request.requester.user,
                title="New Price Offer",
                message=f"You received an offer of ₹{offer.price_offer} for your {oil_request.oil_type} recycling request.",
                notification_type="OIL_OFFER",
                related_id=oil_request.id
            )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class OilActionView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, request_id):
        oil_request = OilRequest.objects.get(pk=request_id)
        action = request.data.get('action')
        offer_id = request.data.get('offer_id')

        if action == 'confirm':
            offer = OilOffer.objects.get(pk=offer_id)
            offer.status = 'ACCEPTED'
            offer.save()
            oil_request.status = 'CONFIRMED'
            oil_request.industry_partner = offer.industry_partner
            # Notify the industry partner that their offer was confirmed
            Notification.objects.create(
                user=offer.industry_partner.user,
                title="Offer Confirmed",
                message=f"Your offer of ₹{offer.price_offer} was confirmed by {oil_request.requester.hotel_name or oil_request.requester.user.username}.",
                notification_type="OIL_CONFIRMED",
                related_id=oil_request.id
            )
            # Notify the hotel requester that the deal is confirmed
            Notification.objects.create(
                user=oil_request.requester.user,
                title="Deal Confirmed!",
                message=f"{offer.industry_partner.industry_name or offer.industry_partner.user.username} will collect your oil at ₹{offer.price_offer}/L. Please prepare for pickup.",
                notification_type="OIL_CONFIRMED",
                related_id=oil_request.id
            )
        elif action == 'complete':
            oil_request.status = 'COMPLETED'
            Notification.objects.create(
                user=oil_request.requester.user,
                title="Request Completed",
                message=f"Your oil recycling request has been marked as completed. Thank you for using FoodBridge!",
                notification_type="OIL_COMPLETED",
                related_id=oil_request.id
            )
            # Also notify the industry partner
            if oil_request.industry_partner:
                Notification.objects.create(
                    user=oil_request.industry_partner.user,
                    title="Collection Completed",
                    message=f"Oil collection from {oil_request.requester.hotel_name or oil_request.requester.user.username} has been successfully completed.",
                    notification_type="OIL_COMPLETED",
                    related_id=oil_request.id
                )
        
        oil_request.save()
        return Response(OilRequestSerializer(oil_request).data)

class DashboardView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if not request.user.is_authenticated:
            return Response({"error": "Authentication required"}, status=status.HTTP_401_UNAUTHORIZED)
        
        profile = request.user.profile
        display_name = profile.hotel_name or profile.org_name or profile.industry_name or request.user.username

        data = {
            "role": profile.role,
            "display_name": display_name,
            "profile": ProfileSerializer(profile).data,
            "stats": {}
        }
        
        role_lower = profile.role.lower()
        if role_lower in ['hotel', 'donor']:
            donations = Donation.objects.filter(donor=profile)
            oil_reqs = OilRequest.objects.filter(requester=profile)
            data["donations"] = DonationSerializer(donations, many=True).data
            data["oil_requests"] = OilRequestSerializer(oil_reqs, many=True).data
            data["stats"] = {
                "total_donations": donations.count(),
                "delivered": donations.filter(status='DELIVERED').count(),
                "active_oil": oil_reqs.filter(status='PENDING').count()
            }
        elif role_lower in ['oil_listing']:
            # OIL_LISTING hotels: show their own oil requests
            oil_reqs = OilRequest.objects.filter(requester=profile)
            data["oil_requests"] = OilRequestSerializer(oil_reqs, many=True).data
            data["stats"] = {
                "total_oil_requests": oil_reqs.count(),
                "active_oil": oil_reqs.filter(status='PENDING').count(),
                "confirmed_deals": oil_reqs.filter(status='CONFIRMED').count()
            }
        elif role_lower in ['ngo', 'donation_bank', 'bank']:
            available = Donation.objects.filter(status='PENDING')
            my_pickups = Donation.objects.filter(accepted_by=profile)
            data["available_food"] = DonationSerializer(available, many=True).data
            data["my_pickups"] = DonationSerializer(my_pickups, many=True).data
            data["stats"] = {
                "available_near": available.count(),
                "total_collected": my_pickups.filter(status='DELIVERED').count()
            }
        elif role_lower in ['industry', 'oil_industry']:
            # Show ALL oil requests (from hotels of any role)
            available_oil = OilRequest.objects.all().order_by('-created_at')
            my_deals = OilRequest.objects.filter(industry_partner=profile)
            data["available_oil"] = OilRequestSerializer(available_oil, many=True).data
            data["my_deals"] = OilRequestSerializer(my_deals, many=True).data
            data["stats"] = {
                "pending_requests": available_oil.filter(status='PENDING').count(),
                "confirmed_deals": my_deals.filter(status='CONFIRMED').count()
            }
            
        return Response(data)

class UpdateProfileView(APIView):
    permission_classes = [IsAuthenticated]
    def put(self, request):
        user = request.user
        serializer = UserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(ProfileSerializer(user.profile).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]
    def delete(self, request):
        user = request.user
        user.delete()
        return Response({"message": "Account deleted successfully."}, status=status.HTTP_204_NO_CONTENT)

class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if request.user.is_staff:
            # Admin/Staff can see all notifications to monitor the system
            notifications = Notification.objects.all().order_by('-created_at')
        else:
            # Regular users only see their own
            notifications = Notification.objects.filter(user=request.user).order_by('-created_at')
        return Response(NotificationSerializer(notifications, many=True).data)

class NotificationReadView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, pk):
        try:
            if request.user.is_staff:
                notification = Notification.objects.get(pk=pk)
            else:
                notification = Notification.objects.get(pk=pk, user=request.user)
            notification.is_read = True
            notification.save()
            return Response({"message": "Marked as read."})
        except Notification.DoesNotExist:
            return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)

class NotificationDeleteView(APIView):
    permission_classes = [IsAuthenticated]
    def delete(self, request, pk):
        try:
            if request.user.is_staff:
                notification = Notification.objects.get(pk=pk)
            else:
                notification = Notification.objects.get(pk=pk, user=request.user)
            notification.delete()
            return Response({"message": "Notification deleted."}, status=status.HTTP_204_NO_CONTENT)
        except Notification.DoesNotExist:
            return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)

class NotificationClearAllView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        if request.user.is_staff:
            notifications = Notification.objects.all()
        else:
            notifications = Notification.objects.filter(user=request.user)
        notifications.update(is_read=True)
        return Response({"message": "All notifications cleared."})

from django.db.models import Sum, Count
from django.db.models.functions import TruncDate

class TimesheetView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        # We will aggregate donations and oil requests per date
        # Food Donated: count or static kg
        # Oil Collected: sum of quantity
        # Revenue: sum of expected_price * quantity
        
        timesheet_data = {}
        
        # Determine the user role context for timesheet
        profile = request.user.profile
        role_lower = profile.role.lower()

        # If user is admin/staff, they see all
        if request.user.is_staff:
            donations = Donation.objects.all()
            oil_reqs = OilRequest.objects.all()
        else:
            # Users see their own
            if role_lower in ['hotel', 'donor', 'oil_listing']:
                donations = Donation.objects.filter(donor=profile)
                oil_reqs = OilRequest.objects.filter(requester=profile)
            elif role_lower in ['ngo', 'donation_bank', 'bank']:
                donations = Donation.objects.filter(accepted_by=profile)
                oil_reqs = OilRequest.objects.none()
            elif role_lower in ['industry', 'oil_industry']:
                donations = Donation.objects.none()
                oil_reqs = OilRequest.objects.filter(industry_partner=profile)
            else:
                donations = Donation.objects.none()
                oil_reqs = OilRequest.objects.none()

        for d in donations:
            date_str = d.created_at.date().isoformat()
            if date_str not in timesheet_data:
                timesheet_data[date_str] = {'date': date_str, 'food_donated_kg': 0, 'oil_collected_l': 0, 'revenue': 0}
            # Approximate each donation as 5 kg if no exact field
            timesheet_data[date_str]['food_donated_kg'] += 5 
        
        for o in oil_reqs:
            date_str = o.created_at.date().isoformat()
            if date_str not in timesheet_data:
                timesheet_data[date_str] = {'date': date_str, 'food_donated_kg': 0, 'oil_collected_l': 0, 'revenue': 0}
            
            try:
                qty = float(o.quantity) if o.quantity else 0
                price = float(o.expected_price) if o.expected_price else 0
                timesheet_data[date_str]['oil_collected_l'] += qty
                if o.status in ['CONFIRMED', 'COMPLETED']:
                    # Use offer price if available and confirmed? We'll just use expected_price or related offer
                    if o.offers.filter(status='ACCEPTED').exists():
                        offer = o.offers.filter(status='ACCEPTED').first()
                        price = float(offer.price_offer) if offer.price_offer else price
                    timesheet_data[date_str]['revenue'] += (qty * price)
            except ValueError:
                pass

        # Sort by date descending
        sorted_data = sorted(timesheet_data.values(), key=lambda x: x['date'], reverse=True)
        
        summary = {
            'total_oil_year': sum(item['oil_collected_l'] for item in sorted_data),
            'total_revenue_year': sum(item['revenue'] for item in sorted_data),
            'total_food_year': sum(item['food_donated_kg'] for item in sorted_data)
        }
        
        return Response({
            'timesheet': sorted_data,
            'summary': summary
        })
