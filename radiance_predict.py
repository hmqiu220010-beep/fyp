import cv2
import numpy as np

IMAGE_PATH = "data/test_images/cheek.jpg"


def predict_radiance(image_path):
    image = cv2.imread(image_path)

    if image is None:
        raise ValueError("Image could not be loaded.")

    image = cv2.resize(image, (224, 224))

    # Convert image to HSV colour space
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

    # Calculate brightness
    brightness = np.mean(hsv[:, :, 2]) / 255 * 100

    # Calculate colour saturation
    saturation = np.mean(hsv[:, :, 1]) / 255 * 100

    # Calculate visual brightness and colour score
    radiance_score = (brightness * 0.7) + (saturation * 0.3)

    radiance_score = round(float(radiance_score), 2)

    return {
        "parameter": "Radiance",
        "radiance_score": radiance_score
    }


if __name__ == "__main__":
    try:
        result = predict_radiance(IMAGE_PATH)

        print("\n===== DERMÉA RADIANCE ANALYSIS =====")
        print("Parameter:", result["parameter"])
        print("Radiance score:", result["radiance_score"], "/ 100")

    except Exception as error:
        print("Error:", error)