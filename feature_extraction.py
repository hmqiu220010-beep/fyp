from pathlib import Path

import cv2
import numpy as np
from skimage.feature import graycomatrix, graycoprops, local_binary_pattern


def extract_features(image_path):
    """Extract texture and color features from a skin image."""

    image_path = Path(image_path)
    image = cv2.imread(str(image_path))

    if image is None:
        raise ValueError(f"Could not load image: {image_path}")

    # Resize the image to a consistent size
    image = cv2.resize(image, (224, 224))

    # 1. Color features: mean values of the B, G and R channels
    color_features = np.mean(image, axis=(0, 1))

    # Convert to grayscale for texture analysis
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    # 2. LBP: describe local texture patterns
    radius = 1
    points = 8 * radius

    lbp = local_binary_pattern(
        gray, points, radius, method="uniform"
    )

    lbp_histogram, _ = np.histogram(
        lbp.ravel(),
        bins=np.arange(0, points + 3),
        range=(0, points + 2),
        density=True
    )

    # 3. GLCM: measure relationships between pixel intensities
    gray_for_glcm = (gray // 16).astype(np.uint8)

    glcm = graycomatrix(
        gray_for_glcm,
        distances=[1],
        angles=[0],
        levels=16,
        symmetric=True,
        normed=True
    )

    glcm_features = {
        "contrast": float(graycoprops(glcm, "contrast")[0, 0]),
        "homogeneity": float(graycoprops(glcm, "homogeneity")[0, 0]),
        "energy": float(graycoprops(glcm, "energy")[0, 0]),
        "correlation": float(graycoprops(glcm, "correlation")[0, 0])
    }

    return {
        "color_features": color_features.tolist(),
        "lbp_histogram": lbp_histogram.tolist(),
        "glcm_features": glcm_features
    }


if __name__ == "__main__":
    image_path = "data/processed/face_processed.jpg"

    try:
        features = extract_features(image_path)

        print("Feature extraction completed successfully!")
        print("\nColor features (B, G, R means):")
        print(features["color_features"])

        print("\nLBP histogram:")
        print(features["lbp_histogram"])

        print("\nGLCM features:")
        for name, value in features["glcm_features"].items():
            print(f"{name}: {value:.4f}")

    except (ValueError, cv2.error) as error:
        print("Feature extraction failed:", error)