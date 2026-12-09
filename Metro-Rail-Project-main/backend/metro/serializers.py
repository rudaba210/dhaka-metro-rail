from rest_framework import serializers
from decimal import Decimal
from .models import User, Journey, Payment, LostItem, UserLostReport, Feedback, Complaint, Suggestion, ServiceAlert, SavedRoute, STATIONS

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'password', 'is_admin')
        extra_kwargs = {'password': {'write_only': True}, 'is_admin': {'read_only': True}}
    
    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

class JourneySerializer(serializers.ModelSerializer):
    fare = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal('0'))
    user_name = serializers.CharField(source='user.name', read_only=True)
    payment_method_label = serializers.SerializerMethodField()
    payment_status_label = serializers.SerializerMethodField()

    class Meta:
        model = Journey
        fields = '__all__'

    def get_payment_method_label(self, journey):
        if journey.payment:
            return 'card' if journey.payment.method == 'Card' else 'mobile'
        return journey.payment_method

    def get_payment_status_label(self, journey):
        if journey.payment:
            return 'paid' if journey.payment.status == 'completed' else journey.payment.status
        return journey.payment_status or 'pending'

    def validate(self, attrs):
        user = attrs.get('user', getattr(self.instance, 'user', None))
        payment = attrs.get('payment', getattr(self.instance, 'payment', None))
        if payment and payment.user != user:
            raise serializers.ValidationError({'payment': 'Select a payment belonging to the rider.'})
        return attrs


class PaymentSerializer(serializers.ModelSerializer):
    routes = serializers.SlugRelatedField(source='journey_set', slug_field='route', many=True, read_only=True)

    class Meta:
        model = Payment
        fields = '__all__'


class LostItemSerializer(serializers.ModelSerializer):
    posted_by_name = serializers.CharField(source='posted_by.name', read_only=True)

    class Meta:
        model = LostItem
        fields = ('id', 'title', 'description', 'image_url', 'location', 'status', 'found_at', 'posted_by_name', 'category')
        read_only_fields = ('found_at',)

    def validate_image_url(self, image):
        if image and (image.size > 5 * 1024 * 1024 or image.image.format not in {'JPEG', 'PNG', 'WEBP'}):
            raise serializers.ValidationError('Select a JPEG, PNG, or WebP image up to 5 MB.')
        return image


class UserLostReportSerializer(serializers.ModelSerializer):
    reference = serializers.SerializerMethodField()
    match_station = serializers.SerializerMethodField()

    def get_match_station(self, report):
        if report.status == UserLostReport.Status.POSSIBLE_MATCH and report.matched_item:
            return report.matched_item.location
        return None

    def get_reference(self, report):
        return f'LF-{report.pk:06d}'

    class Meta:
        model = UserLostReport
        fields = ('id', 'user', 'title', 'description', 'location', 'date', 'contact', 'category', 'status', 'submitted_at', 'reference', 'match_station')
        read_only_fields = ('user', 'status', 'submitted_at')


class AdminLostReportSerializer(UserLostReportSerializer):
    class Meta(UserLostReportSerializer.Meta):
        read_only_fields = ('user', 'title', 'description', 'location', 'date', 'contact', 'category', 'submitted_at')


class FeedbackSerializer(serializers.ModelSerializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(allow_blank=True, required=False, default='')

    class Meta:
        model = Feedback
        fields = '__all__'
        read_only_fields = ('user', 'created_at')


class ComplaintSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        exclude = ('assigned_to',)
        read_only_fields = ('user', 'status', 'submitted_at')


class SuggestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Suggestion
        fields = '__all__'
        read_only_fields = ('user', 'submitted_at')

class ServiceAlertSerializer(serializers.ModelSerializer):
    stations = serializers.ListField(child=serializers.ChoiceField(choices=STATIONS), required=False, max_length=len(STATIONS))

    class Meta:
        model = ServiceAlert
        fields = '__all__'

    def validate(self, data):
        start = data.get('starts_at', getattr(self.instance, 'starts_at', None))
        end = data.get('ends_at', getattr(self.instance, 'ends_at', None))
        if start and end and end <= start:
            raise serializers.ValidationError({'ends_at': 'End time must be after start time.'})
        if 'stations' in data:
            data['stations'] = list(dict.fromkeys(data['stations']))
        return data


class SavedRouteSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedRoute
        fields = ('id', 'origin', 'destination')

    def validate(self, data):
        if data['origin'] == data['destination']:
            raise serializers.ValidationError('Select two different stations.')
        return data
