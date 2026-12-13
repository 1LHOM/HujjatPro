import json
from io import BytesIO
from zipfile import ZipFile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase

from .models import Draft, ReferenceFile


def draft(identifier, title="Sinov hujjati"):
    return {
        "id": identifier, "kind": "coursepack", "title": title, "accent": "#356454",
        "step": 0, "parts": [{"text": "", "imports": []} for _ in range(8)],
    }


class WorkspaceTests(TestCase):
    def setUp(self):
        users = get_user_model()
        self.owner = users.objects.create_user("teacher", password="sample-password")
        self.other = users.objects.create_user("other", password="sample-password")

    def put_drafts(self, documents, revision):
        return self.client.put("/api/workspace/", {"revision": revision, "drafts": documents},
                               content_type="application/json")

    def test_guest_session_and_private_workspace(self):
        self.assertIsNone(self.client.get("/api/session/").json()["user"])
        self.assertEqual(self.client.get("/api/workspace/").status_code, 401)
        self.assertEqual(self.client.get("/api/references/").status_code, 401)

    def test_round_trip_revision_and_deletion(self):
        self.client.force_login(self.owner)
        first = draft("first")
        second = draft("second", "Ikkinchi hujjat")
        self.assertEqual(self.put_drafts([second, first], 0).json(), {"revision": 1})
        self.assertEqual(self.client.get("/api/workspace/").json()["drafts"], [second, first])
        self.assertEqual(self.put_drafts([first], 0).status_code, 409)
        self.assertEqual(self.put_drafts([first], 1).status_code, 200)
        self.assertEqual(list(Draft.objects.values_list("external_id", flat=True)), ["first"])

    def test_malformed_snapshot_leaves_saved_data_untouched(self):
        self.client.force_login(self.owner)
        self.assertEqual(self.put_drafts([draft("one")], 0).status_code, 200)
        self.assertEqual(self.put_drafts([draft("one"), draft("one")], 1).status_code, 400)
        self.assertEqual(self.put_drafts([{"id": "incomplete"}], 1).status_code, 400)
        self.assertEqual(Draft.objects.count(), 1)

    def test_guests_cannot_post_with_a_forged_session_request(self):
        csrf_client = Client(enforce_csrf_checks=True)
        csrf_client.force_login(self.owner)
        self.assertEqual(csrf_client.put("/api/workspace/", {"revision": 0, "drafts": [draft("one")]},
                                         content_type="application/json").status_code, 403)
        session = csrf_client.get("/api/session/").json()
        self.assertEqual(csrf_client.put("/api/workspace/", {"revision": 0, "drafts": [draft("one")]},
                                         content_type="application/json", headers={"X-CSRFToken": session["csrfToken"]}).status_code, 200)

    def test_users_cannot_see_each_others_drafts(self):
        self.client.force_login(self.owner)
        self.assertEqual(self.put_drafts([draft("one")], 0).status_code, 200)
        self.client.force_login(self.other)
        self.assertEqual(self.client.get("/api/workspace/").json()["drafts"], [])
        self.assertEqual(self.put_drafts([draft("one", "Other")], 0).status_code, 200)
        self.client.force_login(self.owner)
        self.assertEqual(self.client.get("/api/workspace/").json()["drafts"][0]["title"], "Sinov hujjati")

    def test_reference_upload_download_and_owner_checks(self):
        self.client.force_login(self.owner)
        contents = b"%PDF-1.4\n"
        meta = {"id": "program", "title": "Dastur", "lastModified": 1,
                "preview": {"cover": "data:image/png;base64,AA=="}}
        def upload():
            return self.client.post("/api/references/", {"meta": json.dumps(meta),
                "file": SimpleUploadedFile("program.pdf", contents, content_type="application/pdf")})
        response = upload()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(upload().status_code, 200)
        self.assertEqual(ReferenceFile.objects.count(), 1)
        url = response.json()["fileUrl"]
        self.assertEqual(b"".join(self.client.get(url).streaming_content), contents)
        self.client.force_login(self.other)
        self.assertEqual(self.client.get("/api/references/").json()["references"], [])
        self.assertEqual(self.client.get(url).status_code, 404)
        self.client.delete(url)
        self.assertEqual(ReferenceFile.objects.count(), 1)
        self.client.force_login(self.owner)
        self.assertEqual(self.client.delete(url).status_code, 200)
        self.assertEqual(ReferenceFile.objects.count(), 0)

    def test_docx_validation_and_download_headers(self):
        self.client.force_login(self.owner)
        buffer = BytesIO()
        with ZipFile(buffer, "w") as document:
            document.writestr("[Content_Types].xml", "<Types/>")
            document.writestr("word/document.xml", "<document/>")
        meta = {"id": "docx", "title": "Ma’ruza", "lastModified": 1, "preview": {"blocks": []}}
        response = self.client.post("/api/references/", {
            "meta": json.dumps(meta), "file": SimpleUploadedFile("lecture.docx", buffer.getvalue()),
        })
        self.assertEqual(response.status_code, 201)
        self.assertIn("attachment", self.client.get(response.json()["fileUrl"])["Content-Disposition"])
        rejected = self.client.post("/api/references/", {
            "meta": json.dumps(meta), "file": SimpleUploadedFile("forged.docx", b"<html>"),
        })
        self.assertEqual(rejected.status_code, 400)
