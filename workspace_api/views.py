import io
import json
import re
from zipfile import BadZipFile, ZipFile

from django.conf import settings
from django.contrib.auth import logout
from django.core.exceptions import RequestDataTooBig
from django.db import transaction
from django.db.models import F
from django.http import FileResponse, Http404, JsonResponse
from django.middleware.csrf import get_token
from django.urls import reverse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .models import Draft, ReferenceFile, Workspace

ID_PATTERN = re.compile(r"[A-Za-z0-9_-]{1,80}")
UPLOAD_LIMIT = 10 * 1024 * 1024


def problem(message, status):
    return JsonResponse({"error": message}, status=status)


@never_cache
@require_GET
def session(request):
    if not settings.BACKEND_READY:
        return JsonResponse({"available": False, "user": None}, status=503)
    user = request.user
    return JsonResponse({
        "available": True,
        "csrfToken": get_token(request),
        "user": {"username": user.get_username(), "staff": user.is_staff} if user.is_authenticated else None,
    })


@never_cache
@require_POST
def sign_out(request):
    logout(request)
    return JsonResponse({"ok": True})


def permitted(request):
    if not settings.BACKEND_READY:
        return problem("Backend sozlanmoqda.", 503)
    if not request.user.is_authenticated:
        return problem("Avval hisobingizga kiring.", 401)
    return None


def draft_is_valid(draft):
    if not isinstance(draft, dict):
        return False
    identifier = draft.get("id")
    title = draft.get("title")
    step = draft.get("step")
    if not isinstance(identifier, str) or not ID_PATTERN.fullmatch(identifier):
        return False
    if not isinstance(title, str) or len(title) > 120 or type(step) is not int:
        return False
    if not isinstance(draft.get("accent"), str):
        return False
    if draft.get("kind") == "coursepack":
        parts = draft.get("parts")
        return (
            isinstance(parts, list) and len(parts) == 8 and 0 <= step < 8
            and all(isinstance(p, dict) and isinstance(p.get("text"), str)
                    and isinstance(p.get("imports"), list) for p in parts)
        )
    sections = draft.get("sections")
    return (
        draft.get("template") in ("report", "course", "practice")
        and isinstance(sections, list) and len(sections) == 5 and 0 <= step < 6
        and all(isinstance(draft.get(key), str) for key in ("author", "organization", "city", "date"))
        and all(isinstance(section, dict) and isinstance(section.get("title"), str)
                and isinstance(section.get("blocks"), list) for section in sections)
    )


@never_cache
@require_http_methods(["GET", "PUT"])
def workspace(request):
    rejected = permitted(request)
    if rejected:
        return rejected
    space, _ = Workspace.objects.get_or_create(owner=request.user)
    if request.method == "GET":
        # Take the same workspace row lock used by writes so the documents and
        # revision come from one snapshot on Postgres.
        with transaction.atomic():
            space = Workspace.objects.select_for_update().get(pk=space.pk)
            drafts = list(space.drafts.values_list("payload", flat=True))
        return JsonResponse({"revision": space.revision, "drafts": drafts})
    try:
        incoming = json.loads(request.body)
        revision = incoming["revision"]
        drafts = incoming["drafts"]
        if type(revision) is not int or not 0 <= revision < 2**53:
            raise ValueError("Invalid workspace revision")
        if not isinstance(drafts, list) or not all(draft_is_valid(draft) for draft in drafts):
            raise ValueError("Invalid draft data")
        ids = [draft["id"] for draft in drafts]
        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate draft identifiers")
    except RequestDataTooBig:
        return problem("Hujjatlar hajmi server chegarasidan oshdi.", 413)
    except (ValueError, KeyError, TypeError):
        return problem("Hujjat ma’lumotlari yaroqsiz.", 400)

    with transaction.atomic():
        updated = Workspace.objects.filter(pk=space.pk, revision=revision).update(revision=F("revision") + 1)
        if not updated:
            return problem("Hujjat boshqa oynada o‘zgargan. U yerdagi o‘zgarishlarni tekshiring.", 409)
        space.drafts.exclude(external_id__in=ids).delete()
        Draft.objects.bulk_create([
            Draft(workspace=space, external_id=draft["id"], title=draft["title"], position=index, payload=draft)
            for index, draft in enumerate(drafts)
        ], update_conflicts=True, unique_fields=["workspace", "external_id"],
            update_fields=["title", "position", "payload", "updated_at"])
    return JsonResponse({"revision": revision + 1})


def describe_reference(document):
    return {
        "id": document.external_id,
        "title": document.title,
        "type": "PDF" if document.content_type == "application/pdf" else "DOCX",
        "file": {"name": document.filename, "size": document.size, "lastModified": document.last_modified},
        "fileUrl": reverse("reference-file", kwargs={"identifier": document.external_id}),
        **document.preview,
    }


def reference_type(file):
    if file.name.lower().endswith(".pdf") and file.read(5) == b"%PDF-":
        file.seek(0)
        return "application/pdf"
    if not file.name.lower().endswith(".docx"):
        return None
    try:
        with ZipFile(file) as package:
            if {"[Content_Types].xml", "word/document.xml"} <= set(package.namelist()):
                return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    except (BadZipFile, OSError):
        pass
    finally:
        file.seek(0)
    return None


@never_cache
@require_http_methods(["GET", "POST"])
def references(request):
    rejected = permitted(request)
    if rejected:
        return rejected
    if request.method == "GET":
        rows = ReferenceFile.objects.filter(owner=request.user).defer("data")
        return JsonResponse({"references": [describe_reference(row) for row in rows]})
    upload = request.FILES.get("file")
    if not upload:
        return problem("PDF yoki DOCX faylini tanlang.", 400)
    if upload.size > UPLOAD_LIMIT:
        return problem("Fayl hajmi 10 MB dan oshmasligi kerak.", 413)
    try:
        meta = json.loads(request.POST["meta"])
        identifier = meta["id"]
        title = meta["title"]
        last_modified = meta["lastModified"]
        preview = meta.get("preview", {})
        if not isinstance(identifier, str) or not ID_PATTERN.fullmatch(identifier):
            raise ValueError("Invalid reference identifier")
        if not isinstance(title, str) or not 0 < len(title.strip()) <= 255:
            raise ValueError("Invalid reference title")
        if type(last_modified) is not int or not 0 <= last_modified < 2**53:
            raise ValueError("Invalid modification time")
        if not isinstance(preview, dict):
            raise ValueError("Invalid preview metadata")
    except (ValueError, KeyError, TypeError, AttributeError):
        return problem("Fayl ma’lumotlari yaroqsiz.", 400)
    content_type = reference_type(upload)
    if not content_type:
        return problem("PDF yoki DOCX faylini tanlang.", 400)
    if content_type == "application/pdf":
        cover = preview.get("cover")
        if not isinstance(cover, str) or not cover.startswith(("data:image/webp;base64,", "data:image/png;base64,")):
            return problem("PDF muqovasini o‘qib bo‘lmadi.", 400)
        preview = {"cover": cover}
    else:
        blocks = preview.get("blocks")
        if not isinstance(blocks, list) or any(not isinstance(block, dict) for block in blocks):
            return problem("DOCX tarkibini o‘qib bo‘lmadi.", 400)
        preview = {"blocks": blocks}
    document, created = ReferenceFile.objects.update_or_create(
        owner=request.user, external_id=identifier,
        defaults={"title": title.strip(), "filename": upload.name, "content_type": content_type,
                  "size": upload.size, "last_modified": last_modified, "preview": preview, "data": upload.read()},
    )
    return JsonResponse(describe_reference(document), status=201 if created else 200)


@never_cache
@require_http_methods(["GET", "HEAD", "DELETE"])
def reference_file(request, identifier):
    rejected = permitted(request)
    if rejected:
        return rejected
    owned = ReferenceFile.objects.filter(owner=request.user, external_id=identifier)
    if request.method == "DELETE":
        owned.delete()
        return JsonResponse({"ok": True})
    document = owned.first()
    if not document:
        raise Http404
    return FileResponse(io.BytesIO(document.data), filename=document.filename,
                        as_attachment=document.content_type != "application/pdf", content_type=document.content_type)
