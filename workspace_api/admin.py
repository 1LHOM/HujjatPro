from django.contrib import admin
from django.db.models import F

from .models import Draft, ReferenceFile, Workspace


@admin.register(Workspace)
class WorkspaceAdmin(admin.ModelAdmin):
    list_display = ("owner", "revision")
    readonly_fields = ("owner", "revision")

    def has_add_permission(self, request):
        return False


@admin.register(Draft)
class DraftAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "updated_at")
    list_select_related = ("workspace__owner",)
    search_fields = ("title", "workspace__owner__username")
    readonly_fields = ("workspace", "external_id", "title", "position", "payload", "updated_at")

    @admin.display(description="Egasi")
    def owner(self, draft):
        return draft.workspace.owner

    def has_add_permission(self, request):
        return False

    def delete_model(self, request, obj):
        self.advance_revision([obj.workspace_id])
        super().delete_model(request, obj)

    def delete_queryset(self, request, queryset):
        self.advance_revision(list(queryset.values_list("workspace_id", flat=True).distinct()))
        super().delete_queryset(request, queryset)

    @staticmethod
    def advance_revision(workspace_ids):
        Workspace.objects.filter(pk__in=workspace_ids).update(revision=F("revision") + 1)


@admin.register(ReferenceFile)
class ReferenceFileAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "content_type", "size", "created_at")
    search_fields = ("title", "filename", "owner__username")
    list_filter = ("content_type",)
    exclude = ("preview",)
    readonly_fields = ("external_id", "owner", "filename", "content_type", "size", "last_modified", "created_at")

    def has_add_permission(self, request):
        return False
