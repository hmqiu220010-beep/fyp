import torch
from torchvision import models
from PIL import Image
from torchvision import transforms

# File locations
checkpoint_path = (
    "model/nia/classification/pigmentation/state_dict.bin"
)

image_path = r"data\test_images\cheek.jpg"

# Use CPU
device = torch.device("cpu")

# Create ResNet50 with 6 output classes
model = models.resnet50(num_classes=6)

# Load checkpoint
checkpoint = torch.load(
    checkpoint_path,
    map_location=device,
    weights_only=False
)

# Load trained weights
result = model.load_state_dict(
    checkpoint["model_state"],
    strict=True
)

model.to(device)
model.eval()

print("Pigmentation model loaded successfully!")
print("All checkpoint weights matched.")

# Prepare image
transform = transforms.Compose([
    transforms.Resize((256, 256)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

image = Image.open(image_path).convert("RGB")
image_tensor = transform(image).unsqueeze(0).to(device)

# Run prediction
with torch.no_grad():
    output = model(image_tensor)
    probabilities = torch.softmax(output, dim=1)

print("\nPigmentation classification probabilities:")

for i, probability in enumerate(probabilities[0]):
    print(f"Class {i}: {probability.item() * 100:.2f}%")