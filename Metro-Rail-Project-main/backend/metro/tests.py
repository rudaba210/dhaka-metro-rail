from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import Complaint, Feedback, Journey, LostItem, Payment, Suggestion, UserLostReport


class MetroWorkflowTests(APITestCase):
    def setUp(self):
        users = get_user_model().objects
        self.rider = users.create_user(username="rider", name="Rider", email="rider@example.test", password="unused-demo-password")
        self.other = users.create_user(username="other", email="other@example.test")
        self.admin = users.create_user(username="admin", email="admin@example.test", is_admin=True)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {Token.objects.create(user=self.rider).key}")

    def test_submissions_are_persisted_under_authenticated_rider(self):
        submissions = [
            ("lost-reports", {"title": "Umbrella", "description": "Black", "location": "Farmgate", "date": "2026-12-01", "contact": "test contact"}, UserLostReport),
            ("feedback", {"rating": 5, "comment": ""}, Feedback),
            ("complaints", {"title": "Issue", "description": "Test complaint", "urgency": "high"}, Complaint),
            ("suggestions", {"title": "Idea", "description": "Test suggestion"}, Suggestion),
        ]
        for path, data, model in submissions:
            with self.subTest(path=path):
                response = self.client.post(f"/api/{path}/", {**data, "user": self.other.pk}, format="json")
                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(model.objects.get().user, self.rider)
        report = UserLostReport.objects.get()
        self.assertEqual(report.location, "Farmgate")
        self.assertEqual(report.date.isoformat(), "2026-12-01")
        self.assertEqual(self.client.get("/api/admin/lost-reports/").status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get("/api/admin/lost-reports/").data[0]["id"], report.pk)

    def test_admin_found_item_is_saved_and_claimed_item_leaves_public_listing(self):
        data = {"title": "Notebook", "description": "Blue", "location": "Farmgate", "status": "unclaimed"}
        self.assertEqual(self.client.post("/api/lost-items/", data, format="json").status_code, 403)
        self.client.force_authenticate(self.admin)
        image_data = BytesIO()
        Image.new("RGB", (12, 12)).save(image_data, format="PNG")
        upload = SimpleUploadedFile("notebook.png", image_data.getvalue(), content_type="image/png")
        with TemporaryDirectory() as media, override_settings(MEDIA_ROOT=media):
            response = self.client.post("/api/lost-items/", {**data, "image_url": upload}, format="multipart")
            self.assertEqual(response.status_code, 201, response.data)
            self.assertIn("/media/lost_items/", response.data["image_url"])
            saved_photo = LostItem.objects.get().image_url
            self.assertTrue(saved_photo.storage.exists(saved_photo.name))
        self.assertEqual(response.status_code, 201, response.data)
        item = LostItem.objects.get()
        self.assertEqual(item.posted_by, self.admin)
        self.assertIsNotNone(item.found_at)
        self.assertEqual(self.client.patch(f"/api/lost-items/{item.pk}/", {"status": "claimed"}, format="json").status_code, 200)
        item.refresh_from_db()
        self.assertEqual(item.status, "claimed")
        self.client.force_authenticate(self.rider)
        self.assertEqual(self.client.get("/api/lost-items/").data, [])

    def test_admin_journey_changes_and_linked_payments_are_visible_to_owner(self):
        payment = Payment.objects.create(user=self.rider, method="Card", reference="test-reference", amount=65)
        Payment.objects.create(user=self.other, method="Card", reference="another-reference", amount=120)
        data = {"user": self.rider.pk, "route": "Farmgate to Shahbagh", "date": "2026-12-01",
                "fare": "65.00", "status": "in-progress", "payment": payment.pk}
        self.assertEqual(self.client.post("/api/admin/journeys/", data, format="json").status_code, 403)
        self.client.force_authenticate(self.admin)
        response = self.client.post("/api/admin/journeys/", data, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        journey = Journey.objects.get()
        response = self.client.patch(f"/api/admin/journeys/{journey.pk}/", {"status": "completed", "payment_status": "failed"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["payment_status_label"], "failed")
        payment.refresh_from_db()
        journey.refresh_from_db()
        self.assertEqual(payment.status, "failed")
        self.assertEqual(journey.status, "completed")
        self.client.force_authenticate(self.rider)
        records = self.client.get("/api/payments/").data
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["routes"], ["Farmgate to Shahbagh"])
        self.assertEqual(self.client.get("/api/journeys/").data[0]["status"], "completed")


class MetroOperationsTests(APITestCase):
    def setUp(self):
        users = get_user_model().objects
        self.rider = users.create_user(username="rider", email="rider@example.test")
        self.other = users.create_user(username="other", email="other@example.test")
        self.admin = users.create_user(username="admin", email="admin@example.test", is_admin=True)

    def test_scheduled_alerts_publish_only_within_window(self):
        from datetime import timedelta
        from django.utils import timezone

        now = timezone.now()
        data = {"title": "Delay", "message": "Use extra time", "kind": "delay", "stations": ["Farmgate"],
                "starts_at": now - timedelta(minutes=1), "ends_at": now + timedelta(minutes=5)}
        self.client.force_authenticate(self.rider)
        self.assertEqual(self.client.post("/api/admin/service-alerts/", data, format="json").status_code, 403)
        self.client.force_authenticate(self.admin)
        active = self.client.post("/api/admin/service-alerts/", data, format="json")
        self.assertEqual(active.status_code, 201, active.data)
        for start, end in ((now + timedelta(minutes=1), now + timedelta(minutes=5)),
                           (now - timedelta(minutes=5), now - timedelta(minutes=1))):
            response = self.client.post("/api/admin/service-alerts/", {**data, "starts_at": start, "ends_at": end}, format="json")
            self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(self.client.post("/api/admin/service-alerts/", {**data, "ends_at": now - timedelta(minutes=5)}, format="json").status_code, 400)
        self.client.force_authenticate(None)
        self.assertEqual([alert["id"] for alert in self.client.get("/api/service-alerts/").data], [active.data["id"]])

    def test_saved_routes_are_unique_and_private(self):
        self.client.force_authenticate(self.rider)
        data = {"origin": "Farmgate", "destination": "Motijheel"}
        route = self.client.post("/api/saved-routes/", data, format="json")
        self.assertEqual(route.status_code, 201, route.data)
        self.assertEqual(self.client.post("/api/saved-routes/", data, format="json").status_code, 200)
        self.assertEqual(len(self.client.get("/api/saved-routes/").data), 1)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get("/api/saved-routes/").data, [])
        self.assertEqual(self.client.delete(f"/api/saved-routes/{route.data['id']}/").status_code, 404)

    def test_staff_confirm_matches_and_assign_cases(self):
        from django.utils import timezone

        item = LostItem.objects.create(title="Notebook", description="Blue", location="Farmgate", category="documents",
                                       status="unclaimed", found_at=timezone.now(), posted_by=self.admin)
        report = UserLostReport.objects.create(user=self.rider, title="Book", description="Blue", location="Farmgate Station",
                                               category="documents", contact="test only")
        complaint = Complaint.objects.create(user=self.rider, title="Delay", description="A complaint", location="Farmgate")
        self.client.force_authenticate(self.rider)
        self.assertEqual(self.client.get("/api/admin/work-queue/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/lost-matches/").status_code, 403)
        self.client.force_authenticate(self.admin)
        result = self.client.get("/api/admin/lost-matches/").data[0]
        self.assertEqual(result["candidates"][0]["reasons"], ["Category", "Station"])
        confirmed = self.client.post("/api/admin/lost-matches/", {"report": report.pk, "item": item.pk}, format="json")
        self.assertEqual(confirmed.status_code, 200, confirmed.data)
        for kind, record in (("report", report), ("item", item), ("complaint", complaint)):
            response = self.client.patch("/api/admin/work-queue/", {"kind": kind, "id": record.pk, "assigned_to": self.admin.pk}, format="json")
            self.assertEqual(response.status_code, 200, response.data)
            record.refresh_from_db()
            self.assertEqual(record.assigned_to, self.admin)
        self.client.force_authenticate(self.rider)
        notice = self.client.get("/api/lost-reports/").data[0]
        self.assertEqual((notice["status"], notice["match_station"]), ("possible_match", "Farmgate"))
        self.client.force_authenticate(self.admin)
        self.client.patch(f"/api/lost-items/{item.pk}/", {"status": "claimed"}, format="json")
        report.refresh_from_db()
        self.assertEqual((report.status, report.matched_item), ("under_review", None))
