import os

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Create a superuser in the local SQLite test backend."

    def handle(self, *args, **options):
        if not settings.LOCAL_TEST:
            raise CommandError("This command is available only in the local SQLite test backend.")
        password = os.getenv("HUJJATPRO_TEST_ADMIN_PASSWORD")
        if not password:
            raise CommandError("Set HUJJATPRO_TEST_ADMIN_PASSWORD before running this command.")
        users = get_user_model().objects
        user = users.filter(username="admin").first()
        if user:
            if not user.is_superuser:
                raise CommandError("The existing admin user is not a superuser.")
            self.stdout.write("Test admin already exists.")
            return
        users.create_superuser(username="admin", password=password)
        self.stdout.write(self.style.SUCCESS("Test superuser admin was created."))
