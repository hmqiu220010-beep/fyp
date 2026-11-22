
import argparse
import csv
import hashlib
import json
import os
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import cv2

PROJECT_DIR = Path(__file__).resolve().parent
OUT_DIR = PROJECT_DIR / "data" / "evaluation"
RESULTS_FILE = OUT_DIR / "results.json"
CACHE_FILE = OUT_DIR / "predictions.jsonl"
IMAGE_TYPES = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
SPLIT_SEED = 7
MIN_SECONDS_BETWEEN_CALLS = 4.5  # ~13 per minute, under the free tier's 15
_last_call = 0.0

# Report Table 4.1 targets.
TARGET_ACCURACY = 0.70
TARGET_F1 = 0.70

# Label words -> severity rank (0 = healthy ... 3 = severe).
SYNONYMS = {
    "0": 0, "none": 0, "clear": 0, "healthy": 0, "no": 0, "smooth": 0, "radiant": 0,
    "1": 1, "mild": 1, "low": 1, "fine": 1, "light": 1, "balanced": 1,
    "2": 2, "moderate": 2, "medium": 2, "dull": 2,
    "3": 3, "severe": 3, "high": 3, "deep": 3, "rough": 3, "heavy": 3,
}


# Detection mode: which parameter each GlowMix folder is labelled with.
FOLDER_TO_PARAMETER = {
    "acne": "acne",
    "dark_spots": "pigmentation", "dark spots": "pigmentation", "pigmentation": "pigmentation",
    "wrinkles": "wrinkles",
    "pores": "texture", "texture": "texture",
}


def rank_of(label):
    if label is None:
        return None
    key = str(label).strip().lower()
    return SYNONYMS.get(key) if key else None


# ---------------------------------------------------------------- predictions

def file_hash(path):
    return hashlib.sha1(Path(path).read_bytes()).hexdigest()[:16]


def load_cache():
    cache = {}
    if CACHE_FILE.exists():
        for line in CACHE_FILE.read_text(encoding="utf-8").splitlines():
            if line.strip():
                row = json.loads(line)
                cache[(row["model"], row.get("prompt", "v1"), row["hash"], row["run"])] = row["levels"]
    return cache


# --from-saved: rebuild a past test from saved answers only (no Gemini requests).
SAVED_PROMPT = None


class NotSaved(Exception):
    pass


def prompt_version(gemini):
    """Short id of the AI instructions, so answers from different instructions never mix."""
    if SAVED_PROMPT:
        return SAVED_PROMPT
    return hashlib.sha1(gemini.GRADING_PROMPT.encode("utf-8")).hexdigest()[:8]


def predict(path, run, model, cache, gemini, skin_analysis):
    """Grade one photo (cached). Returns {parameter: level}."""
    key = (model, prompt_version(gemini), file_hash(path), run)
    if key in cache:
        return cache[key]
    if SAVED_PROMPT:
        raise NotSaved(path)

    image = cv2.imread(str(path))
    if image is None:
        raise ValueError(f"Could not read image {path}")
    face, _ = skin_analysis.check_and_crop(image)

    # Stay under the free tier's limit of about 15 requests per minute.
    global _last_call
    wait = MIN_SECONDS_BETWEEN_CALLS - (time.monotonic() - _last_call)
    if wait > 0:
        time.sleep(wait)
    _last_call = time.monotonic()
    answer = gemini.grade_skin(skin_analysis.to_jpeg(face, skin_analysis.GEMINI_MAX_SIDE))
    if answer["model"] != model:
        raise RuntimeError(f"Expected model {model} but got {answer['model']}")

    levels = {name: answer[name]["level"] for name in gemini.LEVELS}
    cache[key] = levels
    with CACHE_FILE.open("a", encoding="utf-8") as f:
        f.write(json.dumps({"model": model, "prompt": key[1], "hash": key[2], "run": run,
                            "file": Path(path).name, "levels": levels}) + "\n")
    return levels


# -------------------------------------------------------------------- metrics

def metrics(pairs, classes):
    """pairs: list of (true_rank, predicted_rank). Returns accuracy, macro P/R/F1, matrix."""
    n = len(pairs)
    matrix = [[0] * len(classes) for _ in classes]
    for true, pred in pairs:
        matrix[true][pred] += 1

    precision, recall, f1 = [], [], []
    for c in range(len(classes)):
        tp = matrix[c][c]
        predicted = sum(matrix[r][c] for r in range(len(classes)))
        actual = sum(matrix[c])
        if actual == 0 and predicted == 0:
            continue  # level never appears at all: leave it out (same as scikit-learn)
        p = tp / predicted if predicted else 0.0
        r = tp / actual if actual else 0.0
        precision.append(p)
        recall.append(r)
        f1.append(2 * p * r / (p + r) if p + r else 0.0)

    average = lambda values: sum(values) / len(values) if values else 0.0  # noqa: E731
    return {
        "samples": n,
        "accuracy": round(sum(matrix[i][i] for i in range(len(classes))) / n, 4) if n else None,
        "precision": round(average(precision), 4),
        "recall": round(average(recall), 4),
        "f1": round(average(f1), 4),
        "classes": classes,
        "confusion_matrix": matrix,
    }


# ----------------------------------------------------------------------- main

def main():
    parser = argparse.ArgumentParser(description="Evaluate DERMÉA's skin grading.")
    parser.add_argument("--images", required=True, help="Folder with test photos")
    parser.add_argument("--labels", help="CSV with true labels (file,acne,wrinkles,pigmentation,texture)")
    parser.add_argument("--detect", action="store_true",
                        help="Folder names are the labels (acne/, dark_spots/, wrinkles/, pores/)")
    parser.add_argument("--split", choices=["all", "tuning", "test"], default="all",
                        help="--detect only: half of each folder for tuning, the other half for the "
                             "final test (fixed random split)")
    parser.add_argument("--present-from", default="",
                        help="--detect only: lowest level that counts as present, per parameter, "
                             "e.g. pigmentation=2,texture=2 (1 = Mild/Low/Fine, 2 = Moderate/Medium)")
    parser.add_argument("--dataset", default=None, help="Name shown on the accuracy page")
    parser.add_argument("--from-saved", default=None, metavar="VERSION",
                        help="Rebuild a past test from saved answers of that instruction version "
                             "(e.g. v1 = the first instructions). No Gemini requests.")
    parser.add_argument("--output", default="results.json",
                        help="Results file name in data/evaluation (e.g. first_version.json)")
    parser.add_argument("--model", default=None, help="Gemini model to test")
    parser.add_argument("--limit", type=int, default=None, help="Use at most this many labelled photos")
    parser.add_argument("--repeat", type=int, default=3, help="Analyses per photo for repeatability")
    parser.add_argument("--repeat-images", type=int, default=5, help="Photos used for repeatability")
    args = parser.parse_args()

    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(errors="replace")
        except Exception:
            pass

    import gemini_analysis as gemini
    import skin_analysis

    global SAVED_PROMPT, RESULTS_FILE
    SAVED_PROMPT = args.from_saved
    RESULTS_FILE = OUT_DIR / Path(args.output).name

    # Test ONE model only, so results are not a mix of models.
    model = args.model or gemini.models()[0]
    os.environ["GEMINI_MODELS"] = model

    images_dir = Path(args.images)
    photos = sorted(p for p in images_dir.iterdir() if p.suffix.lower() in IMAGE_TYPES)
    labelled = []  # (photo, parameter it is labelled with) for --detect
    if args.detect:
        for folder in sorted(p for p in images_dir.iterdir() if p.is_dir()):
            parameter = FOLDER_TO_PARAMETER.get(folder.name.lower())
            if not parameter:
                print(f"Skipping folder {folder.name} (not mapped to a parameter)")
                continue
            files = sorted(p for p in folder.iterdir() if p.suffix.lower() in IMAGE_TYPES)
            if args.split != "all":
                # Fixed random split: the same photos are always in the same half.
                random.Random(SPLIT_SEED).shuffle(files)
                half = len(files) // 2
                files = files[:half] if args.split == "tuning" else files[half:]
            labelled += [(p, parameter) for p in files[: args.limit or None]]
        photos = [p for p, _ in labelled]
    if not photos:
        sys.exit(f"No photos found in {images_dir}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    cache = load_cache()
    stopped_early = None

    def safe_predict(path, run):
        nonlocal stopped_early
        if stopped_early:
            return None
        try:
            return predict(path, run, model, cache, gemini, skin_analysis)
        except gemini.GeminiError as error:
            stopped_early = str(error)
            print(f"\nStopped: {error}\nRun the same command again later to continue.")
            return None
        except skin_analysis.PhotoRejected as error:
            print(f"  skipped {path.name}: {error}")
            return None
        except NotSaved:
            print(f"  no saved answer for {path.name}")
            return None

    # ---- Accuracy against labels
    accuracy = None
    if args.labels:
        rows = list(csv.DictReader(open(args.labels, encoding="utf-8-sig")))
        by_name = {p.name: p for p in photos}
        rows = [r for r in rows if r.get("file") in by_name]
        if args.limit:
            rows = rows[: args.limit]
        print(f"Accuracy test: {len(rows)} labelled photos with {model}")

        pairs = {name: [] for name in gemini.LEVELS}
        done = 0
        for i, row in enumerate(rows, 1):
            levels = safe_predict(by_name[row["file"]], 0)
            if levels is None:
                if stopped_early:
                    break
                continue
            done += 1
            for name, options in gemini.LEVELS.items():
                true = rank_of(row.get(name))
                if true is not None:
                    pairs[name].append((true, options.index(levels[name])))
            print(f"  {i}/{len(rows)} {row['file']}: {levels}")

        accuracy = {
            name: metrics(pairs[name], gemini.LEVELS[name])
            for name in gemini.LEVELS if pairs[name]
        }
        accuracy = {"photos_tested": done, "photos_total": len(rows), "parameters": accuracy}

    # ---- Detection accuracy against folder labels
    if args.detect:
        print(f"Detection test: {len(labelled)} labelled photos with {model}")
        present_from = {name: 1 for name in gemini.LEVELS}
        for item in filter(None, args.present_from.split(",")):
            name, level = item.split("=")
            present_from[name.strip()] = int(level)
        pairs = {name: [] for name in gemini.LEVELS}
        done = 0
        for i, (path, label) in enumerate(labelled, 1):
            levels = safe_predict(path, 0)
            if levels is None:
                if stopped_early:
                    break
                continue
            done += 1
            for name, options in gemini.LEVELS.items():
                truth = 1 if name == label else 0
                detected = 1 if options.index(levels[name]) >= present_from[name] else 0
                pairs[name].append((truth, detected))
            print(f"  {i}/{len(labelled)} [{label}] {path.name[:40]}: {levels}")

        parameters = {}
        for name, values in pairs.items():
            if not any(t for t, _ in values):
                continue  # no photos labelled with this parameter
            result = metrics(values, ["Not present", "Present"])
            positives = [d for t, d in values if t]
            result["detection_rate"] = round(sum(positives) / len(positives), 4)
            result["labelled_photos"] = len(positives)
            parameters[name] = result
        accuracy = {"mode": "detection", "model": model, "split": args.split,
                    "present_from": {name: gemini.LEVELS[name][level]
                                     for name, level in present_from.items()},
                    "prompt": prompt_version(gemini),
                    "photos_tested": done, "photos_total": len(labelled), "parameters": parameters}

    # ---- Repeatability (same photo several times)
    # Detection runs skip this (it would cost extra Gemini requests) and keep the saved one.
    repeat_photos = [] if args.detect else photos[: args.repeat_images]
    if repeat_photos:
        print(f"\nRepeatability: {len(repeat_photos)} photos x {args.repeat} runs with {model}")
    identical = {name: 0 for name in gemini.LEVELS}
    all_identical = 0
    tested = 0
    examples = []
    for path in repeat_photos:
        runs = [safe_predict(path, run) for run in range(args.repeat)]
        if any(r is None for r in runs):
            if stopped_early:
                break
            continue
        tested += 1
        same = {name: len({r[name] for r in runs}) == 1 for name in gemini.LEVELS}
        for name, ok in same.items():
            identical[name] += ok
        all_identical += all(same.values())
        examples.append({"file": path.name, "runs": runs})
        print(f"  {path.name}: " + ", ".join(f"{n}={'same' if ok else 'CHANGED'}" for n, ok in same.items()))

    repeatability = {
        "model": model,
        "photos": tested,
        "runs_per_photo": args.repeat,
        "fully_identical": round(all_identical / tested, 4) if tested else None,
        "parameters": {name: round(identical[name] / tested, 4) if tested else None
                       for name in gemini.LEVELS},
        "examples": examples,
    }

    previous = json.loads(RESULTS_FILE.read_text(encoding="utf-8")) if RESULTS_FILE.exists() else {}

    # A run that got no answers at all (e.g. daily limit already used up) must not
    # wipe out earlier results.
    if tested == 0 and not (accuracy and accuracy["photos_tested"]):
        print("\nNo new results (nothing was analysed), so the saved results were kept.")
        return

    # Keep the previous accuracy results if this run only measured repeatability.
    if accuracy is None and previous.get("accuracy"):
        accuracy = previous["accuracy"]
        dataset = previous.get("dataset")
    else:
        dataset = args.dataset or (images_dir.name if (args.labels or args.detect) else None)

    # Keep the previous repeatability results if this run did not measure it.
    if tested == 0 and previous.get("repeatability"):
        repeatability = previous["repeatability"]

    results = {
        "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "model": model,
        "dataset": dataset,
        "targets": {"accuracy": TARGET_ACCURACY, "f1": TARGET_F1},
        "accuracy": accuracy,
        "repeatability": repeatability,
        "complete": stopped_early is None,
        "note": stopped_early,
    }
    RESULTS_FILE.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"\nSaved {RESULTS_FILE.relative_to(PROJECT_DIR)}")


if __name__ == "__main__":
    main()
