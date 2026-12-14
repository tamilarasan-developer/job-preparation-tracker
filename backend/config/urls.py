"""
Root URL configuration for Job Preparation Tracker.
Serves API endpoints, Swagger docs, Django Admin, and the built React SPA.
"""
from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404, HttpResponse
from django.urls import include, path, re_path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView


def serve_react_app(_request):
    """Serve the built React SPA index.html for all frontend routes."""
    index_file = settings.FRONTEND_DIST_DIR / "index.html"
    if not index_file.exists():
        return HttpResponse(
            "Frontend build not found. Run `npm run build` inside frontend/.",
            status=503,
            content_type="text/plain",
        )
    return FileResponse(open(index_file, "rb"), content_type="text/html")


def serve_frontend_asset(request, path):
    """Serve static JS/CSS bundle files from frontend/dist/assets/."""
    assets_root = settings.FRONTEND_DIST_DIR / "assets"
    if not assets_root.exists():
        raise Http404("Frontend assets not built.")
    return serve(request, path, document_root=str(assets_root))


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("tracker.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    re_path(r"^assets/(?P<path>.*)$", serve_frontend_asset, name="frontend-assets"),
    re_path(r"^(?!api/|admin/|assets/).*$", serve_react_app, name="react-spa"),
]
