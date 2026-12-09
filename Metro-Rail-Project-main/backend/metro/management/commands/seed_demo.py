from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from metro.models import Journey, LostItem, Payment, User, UserLostReport


class Command(BaseCommand):
    help = "Seed example accounts and records in a local development database."

    def add_arguments(self, parser):
        parser.add_argument("--password", required=True, help="Local password for newly seeded accounts")

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Demo data requires DJANGO_DEBUG=true.")
        password = options["password"]
        if len(password) < 8:
            raise CommandError("Use a demo password of at least eight characters.")

        def account(role, is_admin=False):
            email = f"demo-{role}@example.test"
            user, created = User.objects.get_or_create(
                username=email, defaults={"email": email, "name": f"Demo {role.title()}", "is_admin": is_admin},
            )
            if not created and (user.email != email or user.is_admin != is_admin):
                raise CommandError(f"The existing {role} account does not match the demo account.")
            if created:
                user.set_password(password)
                user.save(update_fields=["password"])
            return user

        rider = account("rider")
        admin = account("admin", is_admin=True)
        payment, _ = Payment.objects.get_or_create(
            user=rider, reference="DEMO-METRO-001", defaults={"method": "Card", "amount": "20.00"},
        )
        Journey.objects.get_or_create(payment=payment, user=rider, defaults={
            "route": "Farmgate to Shahbagh", "date": timezone.localdate(), "fare": "20.00",
        })
        LostItem.objects.get_or_create(posted_by=admin, title="Demo umbrella", defaults={
            "description": "Example record for local testing.", "location": "Farmgate",
            "status": "unclaimed", "found_at": timezone.now(),
        })
        UserLostReport.objects.get_or_create(user=rider, title="Demo notebook", defaults={
            "description": "Example report for local testing.", "location": "Shahbagh", "contact": "demo-rider@example.test",
        })
        self.stdout.write(self.style.SUCCESS("Demo accounts ready: demo-rider@example.test and demo-admin@example.test."))
