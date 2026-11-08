"""
DERMÉA test interface (PWA).

Runs the CURRENT models exactly as they are (no changes to the project code)
and explains in a simple sentence why the result is not accurate.

You don't run this file yourself. From the PWA folder run:
    npm run dev
which installs the Python libraries, starts this file and opens the browser.
"""

import importlib
import json
import os
import sys
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PWA_DIR = Path(__file__).resolve().parent
STATIC_DIR = PWA_DIR / "static"
PROJECT_DIR = PWA_DIR.parent

# The project scripts use relative paths like "model/..." so we run from the
# project folder. The folder is added at the END of sys.path so the stray
# typing_extensions.py in the project does not replace the installed one.
os.chdir(PROJECT_DIR)
sys.path.append(str(PROJECT_DIR))

# Some Windows consoles cannot print characters like "É"; don't crash on them.
for stream in (sys.stdout, sys.stderr):
    try:
        stream.reconfigure(errors="replace")
    except Exception:
        pass

MAX_UPLOAD_BYTES = 15 * 1024 * 1024
PORT = int(os.environ.get("PORT", 8000))

# (module name, function name, display name)
PREDICTORS = [
    ("acne_predict", "predict_acne", "Acne"),
    ("pigmentation_predict", "predict_pigmentation", "Pigmentation"),
    ("texture_predict", "predict_texture", "Texture"),
    ("wrinkles_predict", "predict_wrinkles", "Wrinkles"),
    ("radiance_predict", "predict_radiance", "Radiance"),
]

CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/manifest+json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
}


def run_predictor(module_name, function_name, display_name, image_path):
    """Run one of the existing predict functions without changing it."""
    try:
        module = importlib.import_module(module_name)
    except Exception as error:  # e.g. tensorflow not installed
        return {
            "parameter": display_name,
            "status": "error",
            "error": f"Could not load {module_name}.py: {error}",
        }

    model_path = getattr(module, "MODEL_PATH", None)
    if model_path and not Path(model_path).exists():
        return {
            "parameter": display_name,
            "status": "missing_model",
            "error": f"Model file not found: {model_path}",
        }

    try:
        result = getattr(module, function_name)(image_path)
        result["status"] = "ok"
        return result
    except Exception as error:
        return {
            "parameter": display_name,
            "status": "error",
            "error": str(error),
        }


def photo_info(image_path):
    """Basic facts about the photo, used to explain the accuracy problems."""
    try:
        from PIL import Image, ImageStat

        with Image.open(image_path) as image:
            width, height = image.size
            brightness = ImageStat.Stat(image.convert("L")).mean[0]
        return {"width": width, "height": height, "brightness": brightness}
    except Exception:
        return None


def explain_accuracy(results, info):
    """Build one simple sentence about why the result is not accurate."""
    reasons = []
    by_name = {r["parameter"]: r for r in results}

    missing = [r["parameter"].lower() for r in results
               if r["status"] == "missing_model"]
    if missing:
        reasons.append("the model files for " + join_words(missing) + " are missing")

    failed = [r["parameter"].lower() for r in results if r["status"] == "error"]
    if failed:
        reasons.append(join_words(failed) + " could not run on this computer")

    acne = by_name.get("Acne")
    if acne and acne["status"] == "ok":
        reasons.append("the acne model has no \"clear skin\" option so it always finds acne")

    reasons.append("the photo is not cropped to one skin area like the models were trained on")

    if info:
        ratio = info["width"] / info["height"]
        if ratio < 0.85 or ratio > 1.15:
            reasons.append("the photo gets stretched into a square")

        if info["brightness"] < 80:
            reasons.append("the photo is too dark, which lowers the radiance score")
        elif info["brightness"] > 190:
            reasons.append("the photo is too bright, which raises the radiance score")

    radiance = by_name.get("Radiance")
    if radiance and radiance["status"] == "ok" and not any(
        "radiance" in reason for reason in reasons
    ):
        reasons.append("radiance only measures the photo's lighting, not the skin")

    unsure = [r["parameter"].lower() for r in results
              if r["status"] == "ok" and r.get("confidence") is not None
              and r["confidence"] < 60]
    if unsure:
        reasons.append("the model was unsure about " + join_words(unsure))

    # Keep it to one simple sentence: the three most important reasons.
    return "This result is not accurate because " + join_words(reasons[:3]) + "."


def join_words(items):
    if len(items) == 1:
        return items[0]
    return ", ".join(items[:-1]) + " and " + items[-1]


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/":
            path = "/index.html"

        file_path = (STATIC_DIR / path.lstrip("/")).resolve()
        if STATIC_DIR not in file_path.parents or not file_path.is_file():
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
        if self.path != "/api/analyze":
            self.send_error(404)
            return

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
            if photo_info(image_path) is None:
                return self.send_json(400, {"error": "That file is not a valid image."})

            results = [
                run_predictor(module, function, name, image_path)
                for module, function, name in PREDICTORS
            ]
            info = photo_info(image_path)
            self.send_json(200, {
                "results": results,
                "explanation": explain_accuracy(results, info),
            })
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
    print(f"DERMÉA test interface running at http://127.0.0.1:{PORT}")
    print("Press Ctrl+C to stop.")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
