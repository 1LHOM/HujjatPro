from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Apply migrations to the configured Vercel Postgres database."

    def handle(self, *args, **options):
        if settings.ON_VERCEL and settings.BACKEND_READY:
            call_command("migrate", interactive=False)
