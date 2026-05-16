from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import FoodAlert, FoodReview
from .serializers import FoodAlertSerializer, FoodReviewSerializer


# 1. RESTAURANT SEND ALERT
@api_view(['POST'])
def send_food_alert(request):
    serializer = FoodAlertSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response({"message": "Food Alert Sent"})
    
    return Response(serializer.errors)


# 2. FOOD BANK VIEW ALERTS
@api_view(['GET'])
def get_food_alerts(request):
    alerts = FoodAlert.objects.filter(status='pending')
    serializer = FoodAlertSerializer(alerts, many=True)
    return Response(serializer.data)


# 3. ACCEPT ALERT
@api_view(['POST'])
def accept_alert(request):
    alert_id = request.data.get('id')
    bank_email = request.data.get('bank_email')

    try:
        alert = FoodAlert.objects.get(id=alert_id)
        alert.status = 'accepted'
        alert.bank_email = bank_email
        alert.save()

        return Response({"message": "Alert Accepted"})
    except:
        return Response({"error": "Alert not found"})


# 4. UPDATE STATUS
@api_view(['POST'])
def update_status(request):
    alert_id = request.data.get('id')
    status = request.data.get('status')

    try:
        alert = FoodAlert.objects.get(id=alert_id)
        alert.status = status
        alert.save()

        return Response({"message": f"Status updated to {status}"})
    except:
        return Response({"error": "Alert not found"})


# 5. ADD REVIEW
@api_view(['POST'])
def add_review(request):
    serializer = FoodReviewSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response({"message": "Review Added"})

    return Response(serializer.errors)