import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
os.environ["DJANGO_SETTINGS_MODULE"] = "metro_project.settings"
os.environ["DJANGO_DEBUG"] = "true"
os.environ["DJANGO_ALLOWED_HOSTS"] = "127.0.0.1"
os.environ["DJANGO_CORS_ORIGINS"] = "http://127.0.0.1:4181"

import django
from django.conf import settings
from django.core.management import call_command

with TemporaryDirectory(prefix="metro-e2e-") as directory:
    os.environ["DJANGO_DB_PATH"] = str(Path(directory) / "metro.sqlite3")
    settings.MEDIA_ROOT = str(Path(directory) / "media")
    django.setup()
    call_command("migrate", interactive=False, verbosity=0)
    call_command("seed_demo", password="demo-test-only-2026")
    call_command("runserver", "127.0.0.1:8181", use_reloader=False)
