import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image

# Device
device = torch.device("cpu")

# Load pore classification model
checkpoint_path = "model/nia/classification/pore/state_dict.bin"

checkpoint = torch.load(
    checkpoint_path,
    map_location=device,
    weights_only=False
)

model = models.resnet50(weights=None)
model.fc = nn.Linear(model.fc.in_features, 6)

model.load_state_dict(checkpoint["model_state"], strict=True)
model.eval()

print("Pore model loaded successfully!")
print("All checkpoint weights matched.")

# Image preprocessing
transform = transforms.Compose([
    transforms.Resize((256, 256)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

image_path = r"data\test_images\cheek.jpg"

image = Image.open(image_path).convert("RGB")
image = transform(image).unsqueeze(0)

# Prediction
with torch.no_grad():
    output = model(image)
    probabilities = torch.softmax(output, dim=1)[0]

print("\nPore classification probabilities:")

for i, probability in enumerate(probabilities):
    print(f"Class {i}: {probability.item() * 100:.2f}%")