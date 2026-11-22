"""
DERMÉA analysis API.

POST /api/analyze runs the full analysis (skin_analysis.py): quality check,
her preprocessing and feature extraction, Gemini grading, the weighted skin
health score, estimated skin age and Gemini feedback.

The React app (PWA/src) is served by Vite during development and forwards
/api calls here. After `npm run build`, this server also serves the built app
from PWA/dist.

You don't run this file yourself. From the project folder run:
    npm run dev

Online (e.g. Render) it is configured with environment variables:
    GEMINI_API_KEY       the Gemini key
    ALLOWED_ORIGINS      the app's address, e.g. https://dermea.vercel.app
    SUPABASE_URL +
    SUPABASE_ANON_KEY    only signed-in DERMÉA users may run an analysis
"""

import base64
import json
import os
import sys
import tempfile
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

PWA_DIR = Path(__file__).resolve().parent
STATIC_DIR = PWA_DIR / "dist"  # the built React app (npm run build)
PROJECT_DIR = PWA_DIR.parent  # her code + skin_analysis.py live here
sys.path.append(str(PROJECT_DIR))

import gemini_analysis  # noqa: E402
import skin_analysis  # noqa: E402

# Some Windows consoles cannot print characters like "É"; don't crash on them.
for stream in (sys.stdout, sys.stderr):
    try:
        stream.reconfigure(errors="replace")
    except Exception:
        pass

MAX_UPLOAD_BYTES = 15 * 1024 * 1024
# Locally npm run dev sets API_PORT; hosts like Render set PORT.
PORT = int(os.environ.get("API_PORT") or os.environ.get("PORT") or 8001)
HOST = "0.0.0.0" if os.environ.get("PORT") and not os.environ.get("API_PORT") else "127.0.0.1"
# Websites allowed to call this server from the browser (the deployed app).
ALLOWED_ORIGINS = {o.strip().rstrip("/") for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()}
SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.environ.get("SUPABASE_ANON_KEY", "")

CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/manifest+json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
}


def data_url(jpeg_bytes):
    return "data:image/jpeg;base64," + base64.b64encode(jpeg_bytes).decode()


def signed_in(auth_header):
    """True if the request comes from a signed-in DERMÉA user (checked with Supabase).
    When Supabase is not configured (local development) everyone is allowed."""
    if not (SUPABASE_URL and SUPABASE_ANON_KEY):
        return True
    if not auth_header.startswith("Bearer "):
        return False
    request = urllib.request.Request(
        SUPABASE_URL + "/auth/v1/user",
        headers={"apikey": SUPABASE_ANON_KEY, "Authorization": auth_header},
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status == 200
    except (urllib.error.URLError, TimeoutError):
        return False


class Handler(BaseHTTPRequestHandler):
    def end_headers(self):
        # Let the deployed app (another website address) read the answers.
        origin = self.headers.get("Origin", "").rstrip("/")
        if origin and origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        super().end_headers()

    def do_OPTIONS(self):
        # The browser asks first whether it may send the photo.
        self.send_response(204)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Max-Age", "86400")
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/accuracy":
            # Results written by evaluate.py (repeatability + accuracy on labelled photos).
            results_file = PROJECT_DIR / "data" / "evaluation" / "results.json"
            if not results_file.exists():
                return self.send_json(200, {"available": False})
            data = json.loads(results_file.read_text(encoding="utf-8"))
            data["available"] = True
            # The first version's test (before the AI instructions were improved), if saved.
            first_file = results_file.with_name("first_version.json")
            if first_file.exists():
                first = json.loads(first_file.read_text(encoding="utf-8"))
                data["first_version"] = {"accuracy": first.get("accuracy"),
                                         "dataset": first.get("dataset"),
                                         "generated": first.get("generated")}
            return self.send_json(200, data)
        if path == "/api/status":
            return self.send_json(200, {
                "gemini": gemini_analysis.is_configured(),
                "model": gemini_analysis.model_name(),
            })
        if path == "/api/health":
            return self.send_json(200, {"ok": True})
        if path == "/":
            path = "/index.html"

        if not STATIC_DIR.is_dir():
            # Shown if someone opens this port directly (e.g. a forwarded 8001 link).
            # Sent as a web page, not JSON, so phones show it instead of downloading it.
            body = (
                "<!doctype html><meta charset='utf-8'>"
                "<meta name='viewport' content='width=device-width, initial-scale=1'>"
                "<title>DERMÉA</title>"
                "<body style='font-family:system-ui,sans-serif;background:#F2EDE3;"
                "color:#45483F;padding:32px;line-height:1.5'>"
                "<h1 style='color:#58765B'>Wrong link</h1>"
                "<p>This is DERMÉA's private analysis server, not the app.</p>"
                "<p>Open the link for <b>port 8000</b> instead.</p></body>"
            ).encode("utf-8")
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        file_path = (STATIC_DIR / path.lstrip("/")).resolve()
        if STATIC_DIR.resolve() not in file_path.parents or not file_path.is_file():
            self.send_error(404)
            return

        body = file_path.read_bytes()
        self.send_response(200)
        self.send_header(
            "Content-Type",
            CONTENT_TYPES.get(file_path.suffix, "application/octet-stream"),
        )
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != "/api/analyze":
            self.send_error(404)
            return
        if not signed_in(self.headers.get("Authorization", "")):
            return self.send_json(401, {"error": "Please log in again to analyse a photo."})

        age = None
        age_text = parse_qs(url.query).get("age", [""])[0]
        if age_text:
            if not age_text.isdigit() or not 5 <= int(age_text) <= 120:
                return self.send_json(400, {"error": "Please enter a real age (5-120)."})
            age = int(age_text)

        length = int(self.headers.get("Content-Length", 0))
        if length == 0:
            return self.send_json(400, {"error": "No image was uploaded."})
        if length > MAX_UPLOAD_BYTES:
            return self.send_json(413, {"error": "Image is too large (max 15 MB)."})

        data = self.rfile.read(length)
        suffix = ".png" if "png" in self.headers.get("Content-Type", "") else ".jpg"

        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(data)
            image_path = tmp.name

        try:
            result = skin_analysis.analyse(image_path, age)
            result["face_image"] = data_url(result.pop("face_jpeg"))
            result["processed_image"] = data_url(result.pop("processed_jpeg"))
            self.send_json(200, result)
        except skin_analysis.PhotoRejected as error:
            self.send_json(422, {"error": str(error), "rejected": True})
        except gemini_analysis.GeminiError as error:
            self.send_json(502, {"error": str(error)})
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
        except Exception as error:  # keep the server running, show the reason
            print("[PWA] Analysis failed:", repr(error))
            self.send_json(500, {"error": f"Analysis failed: {error}"})
        finally:
            os.remove(image_path)

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        print("[PWA]", format % args)


if __name__ == "__main__":
    print(f"DERMÉA analysis API running at http://{HOST}:{PORT}")
    if not gemini_analysis.is_configured():
        print("WARNING: no GEMINI_API_KEY in .env, analysis will not work.")
    print("Press Ctrl+C to stop.")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
