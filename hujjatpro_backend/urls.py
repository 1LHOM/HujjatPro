from django.conf import settings
from django.contrib import admin
from django.contrib.auth.views import LoginView
from django.http import FileResponse, JsonResponse
from django.shortcuts import redirect
from django.urls import path
from django.views.decorators.http import require_GET

from workspace_api import views


@require_GET
def home(request):
    if settings.ON_VERCEL:
        return redirect(settings.STATIC_URL + "frontend/index.html")
    index = settings.BASE_DIR / "dist" / "index.html"
    if not index.is_file():
        return JsonResponse({"error": "Frontendni yig‘ish uchun npm run build ni ishlating."}, status=503)
    return FileResponse(index.open("rb"), content_type="text/html; charset=utf-8")


@require_GET
def health(request):
    return JsonResponse({"framework": "Django", "ready": settings.BACKEND_READY})


urlpatterns = [
    path("", home, name="home"),
    path("api/health/", health, name="health"),
    path("api/session/", views.session, name="session"),
]
if settings.BACKEND_READY:
    urlpatterns += [
        path("accounts/login/", LoginView.as_view(), name="login"),
        path("api/logout/", views.sign_out, name="logout"),
        path("api/workspace/", views.workspace, name="workspace"),
        path("api/references/", views.references, name="references"),
        path("api/references/<slug:identifier>/file/", views.reference_file, name="reference-file"),
        path("admin/", admin.site.urls),
    ]
