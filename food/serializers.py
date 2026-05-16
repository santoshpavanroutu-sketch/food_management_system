from rest_framework import serializers
from .models import FoodAlert, FoodReview

class FoodAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodAlert
        fields = '__all__'


class FoodReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodReview
        fields = '__all__'