from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, mixins, permissions, serializers, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Complaint, ItemCategory, LostItem, SavedRoute, ServiceAlert, User, UserLostReport
from .serializers import SavedRouteSerializer, ServiceAlertSerializer, UserLostReportSerializer
from .views import MetroAdmin


class ActiveAlerts(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ServiceAlertSerializer

    def get_queryset(self):
        now = timezone.now()
        return ServiceAlert.objects.filter(enabled=True, starts_at__lte=now, ends_at__gt=now).order_by('-starts_at', '-pk')


class AdminAlerts(viewsets.ModelViewSet):
    queryset = ServiceAlert.objects.order_by('-starts_at', '-pk')
    serializer_class = ServiceAlertSerializer
    permission_classes = [MetroAdmin]


class SavedRoutes(mixins.ListModelMixin, mixins.CreateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    serializer_class = SavedRouteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SavedRoute.objects.filter(user=self.request.user).order_by('pk')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        route, created = SavedRoute.objects.get_or_create(user=request.user, **serializer.validated_data)
        return Response(self.get_serializer(route).data, status=201 if created else 200)


def station_key(value):
    value = ' '.join(value.lower().split())
    return value.removesuffix(' station').replace('shahbagh', 'shahbag')


def match_signals(report, item):
    reasons = []
    if report.category != ItemCategory.OTHER and report.category == item.category:
        reasons.append('Category')
    if report.location and station_key(report.location) == station_key(item.location):
        reasons.append('Station')
    if report.date and item.found_at:
        days = (timezone.localtime(item.found_at, timezone.get_fixed_timezone(360)).date() - report.date).days
        if 0 <= days <= 7:
            reasons.append('Date')
    return reasons


class MatchingQueue(APIView):
    permission_classes = [MetroAdmin]

    def get(self, request):
        items = list(LostItem.objects.filter(status='unclaimed').order_by('-found_at', '-pk'))
        reports = UserLostReport.objects.exclude(status='resolved').filter(matched_item__isnull=True).order_by('-submitted_at', '-pk')
        results = []
        for report in reports:
            candidates = []
            for item in items:
                reasons = match_signals(report, item)
                if len(reasons) >= 2:
                    candidates.append({'id': item.pk, 'title': item.title, 'location': item.location, 'reasons': reasons})
            if candidates:
                results.append({'report': UserLostReportSerializer(report).data,
                                'candidates': sorted(candidates, key=lambda candidate: -len(candidate['reasons']))[:5]})
        return Response(results)

    @transaction.atomic
    def post(self, request):
        data = MatchConfirmation(data=request.data)
        data.is_valid(raise_exception=True)
        item = generics.get_object_or_404(LostItem.objects.select_for_update(), pk=data.validated_data['item'])
        report = generics.get_object_or_404(UserLostReport.objects.select_for_update(), pk=data.validated_data['report'])
        if report.matched_item_id == item.pk and report.status == 'possible_match' and item.status == 'unclaimed':
            return Response(UserLostReportSerializer(report).data)
        if (report.status == 'resolved' or report.matched_item_id or item.status != 'unclaimed'
                or len(match_signals(report, item)) < 2):
            raise serializers.ValidationError('This candidate is no longer eligible.')
        report.status = 'possible_match'
        report.matched_item = item
        report.save(update_fields=['status', 'matched_item'])
        return Response(UserLostReportSerializer(report).data)


class MatchConfirmation(serializers.Serializer):
    report = serializers.IntegerField(min_value=1)
    item = serializers.IntegerField(min_value=1)


QUEUE_QUERIES = {
    'report': UserLostReport.objects.exclude(status='resolved'),
    'complaint': Complaint.objects.filter(status='open'),
    'item': LostItem.objects.filter(status='unclaimed'),
}


def active_staff():
    return User.objects.filter(is_active=True).filter(Q(is_admin=True) | Q(is_superuser=True))


class WorkAssignment(serializers.Serializer):
    kind = serializers.ChoiceField(choices=tuple(QUEUE_QUERIES))
    id = serializers.IntegerField(min_value=1)
    assigned_to = serializers.PrimaryKeyRelatedField(queryset=User.objects.none(), allow_null=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['assigned_to'].queryset = active_staff()


class WorkQueue(APIView):
    permission_classes = [MetroAdmin]

    def get(self, request):
        records = []
        for kind, queryset in QUEUE_QUERIES.items():
            for case in queryset.order_by('-pk'):
                records.append({'kind': kind, 'id': case.pk, 'title': case.title,
                                'location': case.location, 'status': case.status, 'description': case.description,
                                'assigned_to': case.assigned_to_id})
        return Response({'cases': records, 'staff': list(active_staff().order_by('name', 'id').values('id', 'name', 'email'))})

    def patch(self, request):
        data = WorkAssignment(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        assignee = values['assigned_to']
        updated = QUEUE_QUERIES[values['kind']].filter(pk=values['id']).update(assigned_to=assignee)
        if not updated:
            return Response({'detail': 'This case is no longer in the queue.'}, status=404)
        return Response({'assigned_to': assignee.pk if assignee else None})
