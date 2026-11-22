"""
DERMÉA full analysis pipeline:

    Photo -> quality check + face crop
          -> image_preprocessing.py (her code) -> feature_extraction.py (her code)
          -> radiance from brightness + uniformity (her own measurement)
          -> Gemini grades acne, wrinkles, pigmentation, texture (clean photo)
          -> weighted skin health score + estimated skin age (scoring.py)
          -> Gemini writes feedback from the scores only (no photo)
"""

import os
import tempfile

import cv2
import numpy as np

import gemini_analysis
import scoring
from feature_extraction import extract_features
from image_preprocessing import preprocess_image

GEMINI_MAX_SIDE = 768  # big enough to see skin detail, small enough to upload fast

# Quality limits (Table 4.1: reject photos with no face or bad lighting).
MIN_BRIGHTNESS, MAX_BRIGHTNESS = 50, 215
MIN_SHARPNESS = 20

_face_detector = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)
_eye_detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye.xml")

# The face detector sometimes mistakes an ear or cheek for a face. A detection
# is only trusted if eyes are found in it, or if it fills a big part of the photo.
MIN_FACE_WIDTH_NO_EYES = 0.45


def _is_real_face(small_gray, box):
    x, y, w, h = box
    if w / small_gray.shape[1] >= MIN_FACE_WIDTH_NO_EYES:
        return True
    upper_face = small_gray[y:y + int(h * 0.65), x:x + w]
    return len(_eye_detector.detectMultiScale(upper_face, 1.1, 5)) > 0


class PhotoRejected(Exception):
    pass


def check_and_crop(image):
    """
    Crop to the largest face if one is found, otherwise use the whole photo
    (close-ups of skin are allowed). Lighting and blur problems are returned
    as warnings instead of blocking the photo.
    """
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    warnings = []

    brightness = float(gray.mean())
    if brightness < MIN_BRIGHTNESS:
        warnings.append("The photo is quite dark, so results may be less accurate.")
    elif brightness > MAX_BRIGHTNESS:
        warnings.append("The photo is very bright, so results may be less accurate.")

    small = cv2.resize(gray, (512, round(512 * gray.shape[0] / gray.shape[1])))
    faces = _face_detector.detectMultiScale(small, scaleFactor=1.1, minNeighbors=5,
                                            minSize=(80, 80))
    faces = [box for box in faces if _is_real_face(small, box)]
    if faces:
        scale = gray.shape[1] / 512
        x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
        x, y, w, h = (int(v * scale) for v in (x, y, w, h))
        margin = int(0.15 * max(w, h))
        top, bottom = max(0, y - margin), min(image.shape[0], y + h + margin)
        left, right = max(0, x - margin), min(image.shape[1], x + w + margin)
        face = image[top:bottom, left:right]
        face_found = True
    else:
        face = image
        face_found = False
        warnings.append("Close-up photo: the whole photo was analysed.")

    face_gray = cv2.cvtColor(cv2.resize(face, (512, 512)), cv2.COLOR_BGR2GRAY)
    sharpness = float(cv2.Laplacian(face_gray, cv2.CV_64F).var())
    if sharpness < MIN_SHARPNESS:
        warnings.append("The photo looks blurry, so fine details may be missed.")

    return face, {"brightness": round(brightness, 1), "sharpness": round(sharpness, 1),
                  "face_found": face_found, "warnings": warnings}


def measure_radiance(face):
    """
    Radiance from brightness and uniformity (Sections 2.8 / 3.5).
    Uses the face crop BEFORE CLAHE, because CLAHE changes the brightness.
    The cut-offs below are first guesses: set them properly using the dataset.
    """
    face = cv2.resize(face, (224, 224))
    lightness = cv2.cvtColor(face, cv2.COLOR_BGR2LAB)[:, :, 0].astype(np.float64)

    # Only measure skin pixels (skip hair, eyes, lips edges and background).
    # Standard YCrCb skin-colour range (Chai & Ngan, 1999).
    ycrcb = cv2.cvtColor(face, cv2.COLOR_BGR2YCrCb)
    skin = cv2.inRange(ycrcb, (0, 133, 77), (255, 173, 127)) > 0
    skin_values = lightness[skin]
    if skin_values.size < 0.1 * skin.size:  # too little skin found: use the centre
        skin_values = lightness[40:184, 40:184].ravel()

    brightness = skin_values.mean() / 255 * 100
    uniformity = max(0.0, 100 - skin_values.std() / 255 * 100 * 2)
    value = 0.6 * brightness + 0.4 * uniformity

    if value >= 70:
        level = "Radiant"
    elif value >= 50:
        level = "Balanced"
    else:
        level = "Dull"
    return {"level": level, "brightness": round(brightness, 1),
            "uniformity": round(uniformity, 1), "value": round(value, 1)}


def result_reliability(answer):
    """
    How reliable one AI result is (0-100): the share of independent checks that
    agreed, times the AI's own certainty. 3/3 agree at 90% -> 90; 2/3 at 85% -> 57.
    """
    return round(answer["agreement"] / answer["checks"] * answer["confidence"])


# Photo problems that make results less reliable (close-ups are fine).
QUALITY_PENALTIES = {"dark": 10, "bright": 10, "blurry": 10}


def confidence_label(value):
    if value >= 80:
        return "High"
    if value >= 60:
        return "Medium"
    return "Low"


def overall_confidence(parameters, quality):
    """Confidence for the whole scan: average of the AI results, minus photo problems."""
    ai = [p["reliability"] for p in parameters.values() if "reliability" in p]
    value = sum(ai) / len(ai)
    penalties = []
    for warning in quality.get("warnings", []):
        for word, points in QUALITY_PENALTIES.items():
            if word in warning:
                value -= points
                penalties.append({"reason": warning, "points": points})
    value = max(0, min(100, round(value)))
    checks = max(p.get("checks", 1) for p in parameters.values())
    return {"value": value, "label": confidence_label(value), "checks": checks,
            "penalties": penalties}


def to_jpeg(image, max_side=None, quality=90):
    if max_side:
        h, w = image.shape[:2]
        factor = max_side / max(h, w)
        if factor < 1:
            image = cv2.resize(image, (round(w * factor), round(h * factor)),
                               interpolation=cv2.INTER_AREA)
    ok, jpeg = cv2.imencode(".jpg", image, [cv2.IMWRITE_JPEG_QUALITY, quality])
    if not ok:
        raise ValueError("Could not encode image")
    return jpeg.tobytes()


def her_features(face):
    """Run her preprocessing + feature extraction on the face crop."""
    paths = []
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".png") as tmp:
            paths.append(tmp.name)
        cv2.imwrite(paths[0], face)
        processed = preprocess_image(paths[0])

        with tempfile.NamedTemporaryFile(delete=False, suffix=".png") as tmp:
            paths.append(tmp.name)
        cv2.imwrite(paths[1], processed)
        features = extract_features(paths[1])
    finally:
        for path in paths:
            os.remove(path)
    return processed, features


def analyse(image_path, real_age):
    image = cv2.imread(str(image_path))
    if image is None:
        raise ValueError("That file is not a valid image.")

    face, quality = check_and_crop(image)
    processed, features = her_features(face)
    radiance = measure_radiance(face)

    # The AI checks the photo several times; agreement between checks = reliability.
    gemini = gemini_analysis.grade_skin_votes(to_jpeg(face, GEMINI_MAX_SIDE))
    if not gemini.get("is_skin_photo", True):
        raise PhotoRejected("This photo doesn't seem to show human skin. "
                            "Please upload a photo of your face or skin.")

    parameters = {}
    for name, levels in gemini_analysis.LEVELS.items():
        level = gemini[name]["level"]
        position = levels.index(level)
        answer = gemini[name]
        parameters[name] = {
            "level": level,
            "condition": scoring.CONDITION_NAMES[position],
            "score": scoring.parameter_score(position),
            "confidence": answer["confidence"],
            "reason": answer["reason"],
            "source": "Gemini",
            "agreement": answer["agreement"],
            "checks": answer["checks"],
            "reliability": result_reliability(answer),
        }

    position = scoring.RADIANCE_LEVELS.index(radiance["level"])
    parameters["radiance"] = {
        "level": radiance["level"],
        "condition": scoring.CONDITION_NAMES[position],
        "score": scoring.parameter_score(position),
        "reason": f"Brightness {radiance['brightness']} / 100, "
                  f"uniformity {radiance['uniformity']} / 100",
        "source": "Image processing",
    }

    confidence = overall_confidence(parameters, quality)

    score = scoring.skin_health_score({k: v["score"] for k, v in parameters.items()})
    age = scoring.skin_age(real_age, score) if real_age else None

    summary = {
        "skin_health_score": score,
        "estimated_skin_age": age and age["estimated_age"],
        "real_age": real_age,
        "parameters": {k: v["level"] for k, v in parameters.items()},
    }
    try:
        feedback = gemini_analysis.write_feedback(summary)
        feedback["source"] = "Gemini"
    except gemini_analysis.GeminiError as error:
        print("[Gemini] Feedback failed, using basic tips:", error)
        feedback = gemini_analysis.basic_feedback(summary)
        feedback["source"] = "Built-in tips (Gemini unavailable)"

    blue, green, red = features["color_features"]
    return {
        "parameters": parameters,
        "score": score,
        "score_label": scoring.score_label(score),
        "skin_age": age,
        "feedback": feedback,
        "model": gemini["model"],
        "models": gemini["models"],
        "confidence": confidence,
        "quality": quality,
        "face_jpeg": to_jpeg(face, 400, 85),
        "processed_jpeg": to_jpeg(processed),
        "features": {
            "colour": {"red": red, "green": green, "blue": blue},
            "glcm": features["glcm_features"],
            "lbp_histogram": features["lbp_histogram"],
        },
    }
