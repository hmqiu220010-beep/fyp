import numpy as np
import tensorflow as tf
from PIL import Image

MODEL_PATH = "model/acne_severity_model_finetuned.keras"
IMAGE_PATH = "data/test_images/cheek.jpg"

CLASSES = ["Mild", "Moderate", "Severe"]


def predict_acne(image_path):
    model = tf.keras.models.load_model(MODEL_PATH)

    image = Image.open(image_path).convert("RGB")
    image = image.resize((224, 224))

    image_array = np.array(image, dtype=np.float32)
    image_array = np.expand_dims(image_array, axis=0)

    predictions = model.predict(image_array, verbose=0)[0]

    predicted_index = int(np.argmax(predictions))

    return {
        "parameter": "Acne",
        "severity": CLASSES[predicted_index],
        "confidence": round(float(predictions[predicted_index]) * 100, 2)
    }


if __name__ == "__main__":
    try:
        result = predict_acne(IMAGE_PATH)

        print("\n===== DERMÉA ACNE ANALYSIS =====")
        print("Parameter:", result["parameter"])
        print("Severity:", result["severity"])
        print("Confidence:", str(result["confidence"]) + "%")

    except Exception as error:
        print("Error:", error)