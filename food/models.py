from django.db import models

class FoodAlert(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('picked', 'Picked'),
        ('delivered', 'Delivered'),
    ]

    restaurant_email = models.EmailField()
    restaurant_name = models.CharField(max_length=100)

    food_name = models.CharField(max_length=100)
    quantity = models.IntegerField()
    expiry_time = models.DateTimeField()

    address = models.TextField()

    # Date and month with time for pickup scheduling
    pickup_time = models.DateTimeField(null=True, blank=True)
    food_image = models.FileField(upload_to='food/', null=True, blank=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    bank_email = models.EmailField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)


class FoodReview(models.Model):
    alert = models.ForeignKey(FoodAlert, on_delete=models.CASCADE)
    rating = models.IntegerField()
    comment = models.TextField()