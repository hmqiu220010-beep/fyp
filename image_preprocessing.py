from pathlib import Path

import cv2
import numpy as np


def preprocess_image(image_path, output_size=(224, 224)):
    """
    Load and preprocess an image for the skin assessment system.

    Steps:
    1. Load the image.
    2. Resize it to 224 x 224 pixels.
    3. Reduce noise.
    4. Normalize brightness.
    """

    image_path = Path(image_path)

    # Step 1: Load the image
    image = cv2.imread(str(image_path))

    if image is None:
        raise ValueError(f"Could not load image: {image_path}")

    # Step 2: Resize the image
    image = cv2.resize(image, output_size)

    # Step 3: Reduce image noise
    image = cv2.GaussianBlur(image, (3, 3), 0)

    # Step 4: Normalize brightness using the LAB color space
    lab_image = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    lightness, channel_a, channel_b = cv2.split(lab_image)

    lightness = cv2.createCLAHE(
        clipLimit=2.0,
        tileGridSize=(8, 8)
    ).apply(lightness)

    normalized_lab = cv2.merge(
        (lightness, channel_a, channel_b)
    )

    processed_image = cv2.cvtColor(
        normalized_lab,
        cv2.COLOR_LAB2BGR
    )

    return processed_image


def save_processed_image(image, output_path):
    """Save a processed image to the specified path."""

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    success = cv2.imwrite(str(output_path), image)

    if not success:
        raise ValueError(f"Could not save image: {output_path}")

    print(f"Processed image saved to: {output_path}")


if __name__ == "__main__":
    image_path = Path("data/test_images/face.jpg")
    output_path = Path("data/processed/face_processed.jpg")

    try:
        processed_image = preprocess_image(image_path)
        save_processed_image(processed_image, output_path)

        print("Image preprocessing completed successfully!")
        print("Output image size:", processed_image.shape)

    except (ValueError, cv2.error) as error:
        print("Image processing failed:", error)