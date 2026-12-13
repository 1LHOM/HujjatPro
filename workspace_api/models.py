from django.conf import settings
from django.db import models


class Workspace(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    revision = models.PositiveBigIntegerField(default=0)

    def __str__(self):
        return str(self.owner)


class Draft(models.Model):
    workspace = models.ForeignKey(Workspace, on_delete=models.CASCADE, related_name="drafts")
    external_id = models.CharField(max_length=80)
    title = models.CharField(max_length=120, blank=True)
    position = models.PositiveIntegerField()
    payload = models.JSONField()
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["position", "pk"]
        constraints = [
            models.UniqueConstraint(fields=["workspace", "external_id"], name="unique_draft_in_workspace"),
        ]

    def __str__(self):
        return self.title or "Nomsiz hujjat"


class ReferenceFile(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    external_id = models.CharField(max_length=80)
    title = models.CharField(max_length=255)
    filename = models.CharField(max_length=255)
    content_type = models.CharField(max_length=100)
    size = models.PositiveIntegerField()
    last_modified = models.PositiveBigIntegerField(default=0)
    preview = models.JSONField(default=dict)
    data = models.BinaryField(editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-pk"]
        constraints = [
            models.UniqueConstraint(fields=["owner", "external_id"], name="unique_reference_for_owner"),
        ]

    def __str__(self):
        return self.title
