from pathlib import Path
from acne_predict import predict_acne
from pigmentation_predict import predict_pigmentation
from texture_predict import predict_texture
from wrinkles_predict import predict_wrinkles
from radiance_predict import predict_radiance


def analyse_skin(image_path):
    image_path = Path(image_path)

    if not image_path.exists():
        raise FileNotFoundError(f"Image not found: {image_path}")

    results = [
        predict_acne(str(image_path)),
        predict_pigmentation(str(image_path)),
        predict_texture(str(image_path)),
        predict_wrinkles(str(image_path)),
        predict_radiance(str(image_path))
    ]

    report = {
        "project": "DERMÉA",
        "image": image_path.name,
        "parameters": results
    }

    print("\n===== DERMÉA SKIN REPORT =====")

    for result in results:
        print(f"\n{result['parameter']}")

        for key, value in result.items():
            if key != "parameter":
                print(f"{key}: {value}")

    return report


if __name__ == "__main__":
    image_path = input("Enter the image path: ").strip().strip('"')

    try:
        analyse_skin(image_path)
        print("\nAnalysis completed successfully!")

    except Exception as error:
        print("\nAnalysis failed:", error)