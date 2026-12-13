import os
import secrets
from pathlib import Path

import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent
ON_VERCEL = os.getenv("VERCEL") == "1"
DATABASE_URL = os.getenv("DATABASE_URL", "")
CONFIGURED_SECRET = os.getenv("DJANGO_SECRET_KEY", "")
LOCAL_TEST = not ON_VERCEL and not DATABASE_URL
BACKEND_READY = LOCAL_TEST or bool(CONFIGURED_SECRET and DATABASE_URL.startswith(("postgresql://", "postgres://")))
SECRET_KEY = CONFIGURED_SECRET or secrets.token_urlsafe(48)
DEBUG = LOCAL_TEST and os.getenv("DJANGO_DEBUG") == "1"

def csv_setting(name):
    return [value.strip() for value in os.getenv(name, "").split(",") if value.strip()]

ALLOWED_HOSTS = ["localhost", "127.0.0.1", "[::1]", *csv_setting("DJANGO_ALLOWED_HOSTS")]
for variable in ("VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
    if os.getenv(variable):
        ALLOWED_HOSTS.append(os.environ[variable])
CSRF_TRUSTED_ORIGINS = csv_setting("DJANGO_CSRF_TRUSTED_ORIGINS")
CSRF_TRUSTED_ORIGINS += [f"https://{host}" for host in ALLOWED_HOSTS if host.endswith(".vercel.app")]
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https") if ON_VERCEL or CSRF_TRUSTED_ORIGINS else None
SESSION_COOKIE_SECURE = not LOCAL_TEST
CSRF_COOKIE_SECURE = not LOCAL_TEST
SECURE_CONTENT_TYPE_NOSNIFF = True

INSTALLED_APPS = [
    "django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages", "django.contrib.staticfiles",
    "workspace_api",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
ROOT_URLCONF = "hujjatpro_backend.urls"
WSGI_APPLICATION = "hujjatpro_backend.wsgi.application"
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "DIRS": [BASE_DIR / "hujjatpro_backend" / "templates"],
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request", "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages",
    ]},
}]

if DATABASE_URL and BACKEND_READY:
    DATABASES = {"default": dj_database_url.parse(DATABASE_URL, conn_max_age=0)}
else:
    local_directory = BASE_DIR / ".local"
    if LOCAL_TEST:
        local_directory.mkdir(mode=0o700, exist_ok=True)
    DATABASES = {"default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": os.getenv("HUJJATPRO_SQLITE_PATH", str(local_directory / "db.sqlite3") if LOCAL_TEST else ":memory:"),
        "OPTIONS": {"timeout": 20},
    }}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": f"django.contrib.auth.password_validation.{validator}"}
    for validator in (
        "UserAttributeSimilarityValidator", "MinimumLengthValidator", "CommonPasswordValidator", "NumericPasswordValidator",
    )
]
LOGIN_URL = "/accounts/login/"
LOGIN_REDIRECT_URL = "/"
LANGUAGE_CODE = "uz"
TIME_ZONE = "Asia/Tashkent"
USE_I18N = True
USE_TZ = True
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
if ON_VERCEL:
    STATICFILES_DIRS = [("frontend", BASE_DIR / "dist")]
WHITENOISE_USE_FINDERS = LOCAL_TEST
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
DATA_UPLOAD_MAX_MEMORY_SIZE = 32 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 512 * 1024
