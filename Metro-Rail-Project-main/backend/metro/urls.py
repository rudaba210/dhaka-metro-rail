from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views, operations

router = DefaultRouter()
router.register(r'users', views.UserViewSet)
router.register(r'journeys', views.JourneyViewSet)
router.register(r'admin/journeys', views.AdminJourneyViewSet, basename='admin-journey')
router.register(r'payments', views.PaymentViewSet)
router.register(r'lost-items', views.LostItemViewSet)
router.register(r'lost-reports', views.UserLostReportViewSet)
router.register(r'feedback', views.FeedbackViewSet)
router.register(r'complaints', views.ComplaintViewSet)

router.register(r'suggestions', views.SuggestionViewSet)

router.register(r'saved-routes', operations.SavedRoutes, basename='saved-route')
router.register(r'admin/service-alerts', operations.AdminAlerts, basename='admin-service-alert')

urlpatterns = [
    path('service-alerts/', operations.ActiveAlerts.as_view()),
    path('admin/lost-matches/', operations.MatchingQueue.as_view()),
    path('admin/work-queue/', operations.WorkQueue.as_view()),
    path('admin/lost-reports/', views.AdminLostReportList.as_view()),
    path('admin/lost-reports/<int:pk>/', views.AdminLostReportStatus.as_view()),
    path('', include(router.urls)),
]
