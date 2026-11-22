"""
Skin health score and estimated skin age (report Section 3.10).

Score per parameter follows Table 3.3 (middle of each range):
    Healthy 90-100 -> 95,  Mild 70-89 -> 80,  Moderate 40-69 -> 55,  Severe 0-39 -> 20

Weights follow Table 3.4:
    S = 0.30A + 0.15W + 0.25P + 0.20T + 0.10R

Skin age: Ae = Ar + D. The report does not give a formula for D, so this
uses a simple one for now (TO CONFIRM with her):
    D = (75 - S) / 5      -> S = 100 gives -5 years, S = 75 gives 0, S = 0 gives +15
"""

WEIGHTS = {
    "acne": 0.30,
    "pigmentation": 0.25,
    "texture": 0.20,
    "wrinkles": 0.15,
    "radiance": 0.10,
}

# Position 0 = healthy ... 3 = severe (same order as gemini_analysis.LEVELS).
LEVEL_SCORES = [95, 80, 55, 20]
CONDITION_NAMES = ["Healthy", "Mild condition", "Moderate condition", "Severe condition"]

# Radiance has 3 categories (Table 3.2): Radiant = healthy, Balanced = mild, Dull = moderate.
RADIANCE_LEVELS = ["Radiant", "Balanced", "Dull"]


def parameter_score(position):
    return LEVEL_SCORES[position]


def skin_health_score(scores):
    """scores: {"acne": 80, "wrinkles": 95, ...} -> weighted score 0-100."""
    return round(sum(WEIGHTS[name] * scores[name] for name in WEIGHTS), 1)


def score_label(score):
    if score >= 90:
        return "Excellent"
    if score >= 70:
        return "Good"
    if score >= 40:
        return "Fair"
    return "Needs attention"


def skin_age(real_age, score):
    difference = round((75 - score) / 5)
    return {"real_age": real_age, "difference": difference,
            "estimated_age": max(1, real_age + difference)}
