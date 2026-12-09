from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response

from .models import User, Journey, Payment, LostItem, UserLostReport, Feedback, Complaint, Suggestion
from .serializers import (
    UserSerializer, JourneySerializer, PaymentSerializer, LostItemSerializer,
    UserLostReportSerializer, FeedbackSerializer, ComplaintSerializer, SuggestionSerializer, AdminLostReportSerializer,
)


def is_metro_admin(user):
    return user.is_authenticated and (user.is_admin or user.is_superuser)


class MetroAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_metro_admin(request.user)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.order_by('name', 'id')
    serializer_class = UserSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        if is_metro_admin(self.request.user):
            return self.queryset
        return self.queryset.filter(pk=self.request.user.pk)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({
            'user': UserSerializer(user).data,
            'message': 'User created successfully',
        }, status=status.HTTP_201_CREATED)


class JourneyViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Journey.objects.select_related('user', 'payment').order_by('date', 'pk')
    serializer_class = JourneySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)


class AdminJourneyViewSet(viewsets.ModelViewSet):
    queryset = JourneyViewSet.queryset
    serializer_class = JourneySerializer
    permission_classes = [MetroAdmin]

    @transaction.atomic
    def perform_update(self, serializer):
        journey = serializer.save()
        if journey.payment and 'payment_status' in serializer.validated_data:
            payment_status = serializer.validated_data['payment_status']
            if payment_status:
                journey.payment.status = 'completed' if payment_status == 'paid' else payment_status
                journey.payment.save(update_fields=['status'])


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Payment.objects.prefetch_related('journey_set').order_by('timestamp', 'pk')
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)


class LostItemViewSet(viewsets.ModelViewSet):
    queryset = LostItem.objects.select_related('posted_by').order_by('-found_at', '-pk')
    serializer_class = LostItemSerializer

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [MetroAdmin()]

    def get_queryset(self):
        if is_metro_admin(self.request.user):
            return self.queryset
        return self.queryset.filter(status='unclaimed')

    def perform_create(self, serializer):
        serializer.save(posted_by=self.request.user, found_at=timezone.now())

    @transaction.atomic
    def perform_update(self, serializer):
        LostItem.objects.select_for_update().get(pk=serializer.instance.pk)
        item = serializer.save()
        if item.status == 'claimed':
            UserLostReport.objects.filter(matched_item=item, status=UserLostReport.Status.POSSIBLE_MATCH).update(
                matched_item=None, status=UserLostReport.Status.UNDER_REVIEW,
            )


class RiderSubmissionViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class UserLostReportViewSet(RiderSubmissionViewSet):
    queryset = UserLostReport.objects.select_related('matched_item').order_by('-submitted_at', '-pk')
    serializer_class = UserLostReportSerializer


class AdminLostReportList(generics.ListAPIView):
    queryset = UserLostReportViewSet.queryset
    serializer_class = UserLostReportSerializer
    permission_classes = [MetroAdmin]


class AdminLostReportStatus(generics.UpdateAPIView):
    queryset = UserLostReportViewSet.queryset
    serializer_class = AdminLostReportSerializer
    permission_classes = [MetroAdmin]
    http_method_names = ['patch', 'options']

    @transaction.atomic
    def perform_update(self, serializer):
        report = UserLostReport.objects.select_for_update().get(pk=serializer.instance.pk)
        serializer.instance = report
        if serializer.validated_data.get('status') in (
            UserLostReport.Status.SUBMITTED, UserLostReport.Status.UNDER_REVIEW,
        ):
            serializer.save(matched_item=None)
        else:
            serializer.save()


class FeedbackViewSet(RiderSubmissionViewSet):
    queryset = Feedback.objects.all()
    serializer_class = FeedbackSerializer


class ComplaintViewSet(RiderSubmissionViewSet):
    queryset = Complaint.objects.all()
    serializer_class = ComplaintSerializer


class SuggestionViewSet(RiderSubmissionViewSet):
    queryset = Suggestion.objects.all()
    serializer_class = SuggestionSerializer
