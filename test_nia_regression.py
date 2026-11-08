import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image

# Use CPU
device = torch.device("cpu")

# Image preprocessing
transform = transforms.Compose([
    transforms.Resize((256, 256)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# Load cheek image
image = Image.open("data/test_images/cheek.jpg").convert("RGB")
image = transform(image).unsqueeze(0).to(device)

# Regression models
tasks = ["pigmentation", "pore", "wrinkle"]

for task in tasks:
    print(f"\nTesting {task} regression model...")

    model = models.resnet50(weights=None)
    model.fc = nn.Linear(model.fc.in_features, 1)

    checkpoint_path = f"model/nia/regression/{task}/state_dict.bin"

    checkpoint = torch.load(
        checkpoint_path,
        map_location=device,
        weights_only=False
    )

    model.load_state_dict(checkpoint["model_state"], strict=True)
    model.eval()

    with torch.no_grad():
        prediction = model(image)

    print(f"{task} raw prediction: {prediction.item():.4f}")

print("\nAll three regression models tested successfully!")