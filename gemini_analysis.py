"""
Gemini for DERMÉA, used in two places:

1. grade_skin(): sends the cleaned face photo and gets a grade for acne,
   wrinkles, pigmentation and texture (Table 3.2 categories).
2. write_feedback(): sends ONLY the scores (no photo) and gets the
   personalised feedback for the report.

The API key is read from the .env file in the project folder:
    GEMINI_API_KEY=your-key
The .env file is in .gitignore, so the key never goes to GitHub.
"""

import base64
import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent
API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

# Tried in order. Each model has its own free daily limit, so when one runs out
# (error 429) the next one is used. Override in .env, e.g.
#   GEMINI_MODELS=gemini-2.5-flash,gemini-3.5-flash-lite
DEFAULT_MODELS = "gemini-2.5-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite"
SKIP_ERRORS = {404, 429, 503}  # model removed, out of quota, overloaded
_exhausted = set()  # models that hit their limit since the server started

# Table 3.2, plus a healthy level so clear skin is not forced into "Mild".
LEVELS = {
    "acne": ["None", "Mild", "Moderate", "Severe"],
    "wrinkles": ["None", "Fine", "Moderate", "Deep"],
    "pigmentation": ["None", "Low", "Medium", "High"],
    "texture": ["Smooth", "Mild", "Moderate", "Rough"],
}

GRADING_PROMPT = """You are assisting a cosmetic (non-medical) skin assessment app.
The photo may be a full face or a close-up of skin.

First set is_skin_photo: true if the photo clearly shows human skin,
false if it shows something else (an object, animal, drawing, text, etc.).
Then grade each parameter from the visible skin.

Grade every parameter ON ITS OWN. A problem belongs to one parameter only:
acne spots are graded under acne (not texture or pigmentation), and lines are
graded under wrinkles (not texture). If a parameter is not clearly visible,
choose its healthy level (None / Smooth). Do not guess.

acne: red or white raised spots (papules, pustules, nodules).
  None = no active spots; Mild = a few small spots, little redness;
  Moderate = several spots with redness; Severe = many inflamed spots,
  nodules or large affected areas.
wrinkles: lines and folds in the skin.
  None = no visible lines; Fine = faint fine lines; Moderate = clearly
  visible lines at rest; Deep = deep folds and furrows.
pigmentation: BROWN or DARK flat marks only (dark spots, sun spots, melasma,
  brown post-acne marks). Red acne spots, redness, freckles, a few tiny faint
  marks and shadows do NOT count.
  None = even tone; Low = a few clearly visible dark spots;
  Medium = many dark spots or patches; High = widespread or very dark patches.
texture: the skin SURFACE only: enlarged pores, roughness, bumps, scars.
  Ignore acne spots (graded under acne) and lines, folds, creases or sagging
  of older skin (graded under wrinkles). Pores that are small or only visible
  up close are normal and count as Smooth.
  Smooth = even surface, pores small; Mild = a few enlarged pores in one small
  area; Moderate = clearly enlarged pores or rough patches over a large area
  (e.g. whole cheeks or nose); Rough = very uneven, bumpy or scarred surface.

Judge only what is visible. Ignore make-up, lighting and the background.
For each parameter give the level, your confidence (0-100) and a short reason."""

FEEDBACK_PROMPT = """You write the feedback section of a cosmetic skin report app.
These are the user's results (no photo is shared with you):

{results}

Write friendly, simple feedback for the user:
- summary: 2 sentences about their overall skin.
- tips: 3 to 5 short, general skin-care tips that match the results
  (cleansing, moisturising, sunscreen, sleep, diet etc.).
- see_dermatologist: true only if any parameter is Severe/Deep/High/Rough.
Do not diagnose diseases or recommend medicines. This is not medical advice."""


def _load_env():
    env_file = PROJECT_DIR / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_env()


class GeminiError(Exception):
    def __init__(self, message, code=None):
        super().__init__(message)
        self.code = code


def is_configured():
    return bool(os.environ.get("GEMINI_API_KEY"))


def models():
    names = os.environ.get("GEMINI_MODELS", DEFAULT_MODELS)
    return [name.strip() for name in names.split(",") if name.strip()]


def model_name():
    available = [m for m in models() if m not in _exhausted]
    return available[0] if available else models()[0]


def _call(parts, schema):
    """Try each model in turn; returns (answer, model used)."""
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise GeminiError("No GEMINI_API_KEY found. Add it to the .env file.")

    last_error = None
    for model in [m for m in models() if m not in _exhausted] or models():
        for attempt in range(4):
            try:
                return _call_model(model, key, parts, schema), model
            except GeminiError as error:
                if error.code not in SKIP_ERRORS:
                    raise
                # "Too many requests per minute": wait the time Google asks for and retry.
                wait = _per_minute_wait(error)
                if wait is not None and attempt < 3:
                    print(f"[Gemini] {model}: busy or per-minute limit ({error.code}), waiting {wait:.0f}s")
                    time.sleep(wait)
                    continue
                print(f"[Gemini] {model} unavailable ({error.code}), trying the next model")
                _exhausted.add(model)
                last_error = error
                break

    raise GeminiError(
        "All Gemini models have reached their free daily limit. "
        "Try again tomorrow, or enable billing in Google AI Studio. "
        f"(Last error: {last_error})"
    )


def _per_minute_wait(error):
    """
    Seconds to wait for a short, temporary problem (per-minute limit or "high demand"),
    otherwise None (e.g. the daily limit is used up: switch model instead).
    """
    message = str(error)
    if error.code == 503:
        return 20.0  # servers busy for a moment
    if error.code != 429 or "per minute" not in message.lower():
        return None
    match = re.search(r"retry in ([\d.]+)s", message)
    seconds = float(match.group(1)) if match else 10.0
    return min(seconds + 1, 65)


def _call_model(model, key, parts, schema):
    body = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0,  # same photo -> same answer as much as possible
            "responseMimeType": "application/json",
            "responseSchema": schema,
        },
    }
    request = urllib.request.Request(
        API_URL.format(model=model),
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            data = json.load(response)
    except urllib.error.HTTPError as error:
        try:
            message = json.load(error)["error"]["message"]
        except Exception:
            message = str(error)
        raise GeminiError(f"Gemini error {error.code}: {message}", error.code) from None
    except TimeoutError:
        raise GeminiError("Gemini took too long to answer.", 503) from None
    except urllib.error.URLError as error:
        raise GeminiError(f"Could not reach Gemini (internet?): {error.reason}") from None

    try:
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(text)
    except (KeyError, IndexError, json.JSONDecodeError):
        raise GeminiError("Gemini gave an empty or unreadable answer.") from None


def grade_skin(jpeg_bytes):
    """Grade acne, wrinkles, pigmentation and texture from a face photo."""
    item = lambda levels: {  # noqa: E731
        "type": "OBJECT",
        "properties": {
            "level": {"type": "STRING", "enum": levels},
            "confidence": {"type": "INTEGER"},
            "reason": {"type": "STRING"},
        },
        "required": ["level", "confidence", "reason"],
    }
    schema = {
        "type": "OBJECT",
        "properties": {
            "is_skin_photo": {"type": "BOOLEAN"},
            **{name: item(levels) for name, levels in LEVELS.items()},
        },
        "required": ["is_skin_photo", *LEVELS],
        "propertyOrdering": ["is_skin_photo", *LEVELS],
    }
    parts = [
        {"inline_data": {"mime_type": "image/jpeg",
                         "data": base64.b64encode(jpeg_bytes).decode()}},
        {"text": GRADING_PROMPT},
    ]
    answer, model = _call(parts, schema)
    answer["model"] = model
    return answer


def votes_per_scan():
    """How many independent checks each photo gets (GEMINI_VOTES in .env, default 3)."""
    try:
        return max(1, min(5, int(os.environ.get("GEMINI_VOTES", 3))))
    except ValueError:
        return 3


def grade_skin_votes(jpeg_bytes, votes=None):
    """
    Grade the same photo several times in parallel and combine the answers.
    For each parameter: the majority level, how many checks agreed, and the
    average confidence of the agreeing checks. Disagreement = less reliable.
    """
    from concurrent.futures import ThreadPoolExecutor

    votes = votes or votes_per_scan()
    with ThreadPoolExecutor(max_workers=votes) as pool:
        futures = [pool.submit(grade_skin, jpeg_bytes) for _ in range(votes)]
        answers, last_error = [], None
        for future in futures:
            try:
                answers.append(future.result())
            except GeminiError as error:
                last_error = error
    if not answers:
        raise last_error

    combined = {
        "is_skin_photo": sum(a.get("is_skin_photo", True) for a in answers) * 2 >= len(answers),
        "models": sorted({a["model"] for a in answers}),
        "model": answers[0]["model"],
        "checks": len(answers),
    }
    for name, options in LEVELS.items():
        levels = [a[name]["level"] for a in answers]
        counts = {level: levels.count(level) for level in levels}
        top = max(counts.values())
        # Tie: take the middle severity of the tied answers (no bias up or down).
        tied = sorted((options.index(l) for l, c in counts.items() if c == top))
        level = options[tied[len(tied) // 2]]
        agreeing = [a[name] for a in answers if a[name]["level"] == level]
        combined[name] = {
            "level": level,
            "agreement": top,
            "checks": len(answers),
            "confidence": round(sum(a["confidence"] for a in agreeing) / len(agreeing)),
            "reason": agreeing[0]["reason"],
            "all_levels": levels,
        }
    return combined


def write_feedback(results):
    """Feedback text from the scores only (the photo is NOT sent)."""
    schema = {
        "type": "OBJECT",
        "properties": {
            "summary": {"type": "STRING"},
            "tips": {"type": "ARRAY", "items": {"type": "STRING"}},
            "see_dermatologist": {"type": "BOOLEAN"},
        },
        "required": ["summary", "tips", "see_dermatologist"],
    }
    text = FEEDBACK_PROMPT.format(results=json.dumps(results, indent=2))
    answer, _ = _call([{"text": text}], schema)
    return answer


def basic_feedback(results):
    """Simple built-in feedback, used if Gemini can't write it (e.g. daily limit)."""
    levels = results["parameters"]
    severe = any(v in ("Severe", "Deep", "High", "Rough") for v in levels.values())
    tips = ["Cleanse your face gently twice a day.",
            "Use a moisturiser that suits your skin type.",
            "Apply broad-spectrum sunscreen every morning."]
    if levels.get("acne") not in (None, "None"):
        tips.append("Avoid touching or squeezing spots.")
    tips.append("Sleep well, drink water and eat a balanced diet.")
    return {
        "summary": f"Your skin health score is {results['skin_health_score']} out of 100.",
        "tips": tips,
        "see_dermatologist": severe,
    }
