
from django.db import models
from django.contrib.auth.models import AbstractUser

STATIONS = (
    "Uttara North", "Uttara Center", "Uttara South", "Pallabi", "Mirpur 11", "Mirpur 10",
    "Kazipara", "Shewrapara", "Agargaon", "Bijoy Sarani", "Farmgate", "Karwan Bazar",
    "Shahbagh", "Dhaka University", "Bangladesh Secretariat", "Motijheel",
)

class ItemCategory(models.TextChoices):
    ELECTRONICS = "electronics", "Electronics"
    BAGS = "bags", "Bags and wallets"
    CLOTHING = "clothing", "Clothing and accessories"
    DOCUMENTS = "documents", "Documents and books"
    OTHER = "other", "Other"

class User(AbstractUser):
    name = models.CharField(max_length=255)
    email = models.EmailField(unique=True)
    is_admin = models.BooleanField(default=False)

class Journey(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    route = models.CharField(max_length=255)
    date = models.DateField()
    fare = models.DecimalField(max_digits=10, decimal_places=2)
    payment = models.ForeignKey('Payment', on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=12, choices=[
        ('completed', 'Completed'), ('cancelled', 'Cancelled'), ('in-progress', 'In progress'),
    ], default='completed')
    payment_method = models.CharField(max_length=10, choices=[
        ('card', 'Card'), ('mobile', 'Mobile banking'),
    ], blank=True, default='')
    payment_status = models.CharField(max_length=10, choices=[
        ('paid', 'Paid'), ('pending', 'Pending'), ('failed', 'Failed'),
    ], blank=True, default='')

    def __str__(self):
        return f"{self.user.name}'s journey on {self.date}"

class Payment(models.Model):
    PAYMENT_METHODS = [
        ('bKash', 'bKash'),
        ('Nagad', 'Nagad'),
        ('Rocket', 'Rocket'),
        ('Card', 'Card'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    method = models.CharField(max_length=10, choices=PAYMENT_METHODS)
    reference = models.CharField(max_length=255)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    timestamp = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=10, choices=[
        ('completed', 'Completed'), ('pending', 'Pending'), ('failed', 'Failed'),
    ], default='completed')

    def __str__(self):
        return f"{self.user.name}'s payment of {self.amount}"

class LostItem(models.Model):
    category = models.CharField(max_length=16, choices=ItemCategory.choices, default=ItemCategory.OTHER)
    assigned_to = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    title = models.CharField(max_length=255)
    description = models.TextField()
    image_url = models.ImageField(upload_to='lost_items/', null=True, blank=True)
    location = models.CharField(max_length=255)
    status = models.CharField(max_length=10, choices=[('claimed', 'Claimed'), ('unclaimed', 'Unclaimed')])
    found_at = models.DateTimeField(null=True, blank=True)
    posted_by = models.ForeignKey(User, on_delete=models.CASCADE)

    def __str__(self):
        return self.title

class UserLostReport(models.Model):
    category = models.CharField(max_length=16, choices=ItemCategory.choices, default=ItemCategory.OTHER)
    assigned_to = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    matched_item = models.ForeignKey(LostItem, null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    class Status(models.TextChoices):
        SUBMITTED = 'submitted', 'Submitted'
        UNDER_REVIEW = 'under_review', 'Under review'
        POSSIBLE_MATCH = 'possible_match', 'Possible match'
        RESOLVED = 'resolved', 'Resolved'

    status = models.CharField(max_length=16, choices=Status.choices, default=Status.SUBMITTED)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    title = models.CharField(max_length=255)
    description = models.TextField()
    location = models.CharField(max_length=255, blank=True, default='')
    date = models.DateField(null=True, blank=True)
    contact = models.CharField(max_length=255)
    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.name}'s lost report: {self.title}"

class Feedback(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    rating = models.IntegerField()
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.name}'s feedback"

class Complaint(models.Model):
    location = models.CharField(max_length=255, blank=True, default='')
    assigned_to = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    URGENCY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    ]
    
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('closed', 'Closed'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    title = models.CharField(max_length=255)
    description = models.TextField()
    urgency = models.CharField(max_length=10, choices=URGENCY_CHOICES)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='open')
    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.name}'s complaint: {self.title}"

class Suggestion(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    title = models.CharField(max_length=255)
    description = models.TextField()
    submitted_at = models.DateTimeField(auto_now_add=True)

class ServiceAlert(models.Model):
    class Kind(models.TextChoices):
        CLOSURE = "closure", "Closure"
        DELAY = "delay", "Delay"
        HOLIDAY = "holiday", "Holiday schedule"

    title = models.CharField(max_length=120)
    message = models.TextField(max_length=1000)
    kind = models.CharField(max_length=12, choices=Kind.choices)
    stations = models.JSONField(default=list, blank=True)
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    enabled = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.CheckConstraint(check=models.Q(ends_at__gt=models.F("starts_at")), name="alert_end_after_start"),
        ]


class SavedRoute(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    origin = models.CharField(max_length=32, choices=[(station, station) for station in STATIONS])
    destination = models.CharField(max_length=32, choices=[(station, station) for station in STATIONS])

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "origin", "destination"], name="one_saved_route_per_direction"),
            models.CheckConstraint(check=~models.Q(origin=models.F("destination")), name="saved_route_distinct_stations"),
        ]
