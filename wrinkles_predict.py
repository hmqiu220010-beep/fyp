import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image

from severity import map_grade

IMAGE_PATH = "data/test_images/cheek.jpg"
MODEL_PATH = "model/nia/classification/wrinkle/state_dict.bin"

device = torch.device("cpu")

transform = transforms.Compose([
    transforms.Resize((256, 256)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


def predict_wrinkles(image_path):
    image = Image.open(image_path).convert("RGB")
    image = transform(image).unsqueeze(0)

    model = models.resnet50(weights=None)
    model.fc = nn.Linear(model.fc.in_features, 7)

    checkpoint = torch.load(
        MODEL_PATH,
        map_location=device,
        weights_only=False
    )

    model.load_state_dict(checkpoint["model_state"], strict=True)
    model.eval()

    with torch.no_grad():
        output = model(image)
        probabilities = torch.softmax(output, dim=1)[0]

    grade = int(torch.argmax(probabilities))
    confidence = float(probabilities[grade]) * 100

    return {
        "parameter": "Wrinkles",
        "predicted_grade": grade,
        "severity": map_grade("wrinkles", grade),
        "confidence": round(confidence, 2)
    }


if __name__ == "__main__":
    result = predict_wrinkles(IMAGE_PATH)
    print(result)