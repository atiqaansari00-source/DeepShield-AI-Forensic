"""
DeepShield — FINAL Production Train Script (Face-Based)
"""

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset, Subset
from torchvision import datasets, transforms, models
import numpy as np
import cv2
from PIL import Image

# ───────────────────────────────
# CONFIG
# ───────────────────────────────
DATASET_PATH = "/kaggle/input/datasets/iftekhar4u/iftekhar-deepfake-faces/real_and_fake_face"
BATCH_SIZE = 32
EPOCHS = 20
LR = 1e-4
PATIENCE = 5

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Using device: {device}")

# ───────────────────────────────
# FACE DETECTION
# ───────────────────────────────
face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
)

def extract_face(img_pil):
    img = np.array(img_pil)
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

    faces = face_cascade.detectMultiScale(gray, 1.1, 5)

    if len(faces) == 0:
        return img_pil

    x, y, w, h = max(faces, key=lambda r: r[2]*r[3])
    face = img[y:y+h, x:x+w]
    return Image.fromarray(face)

# ───────────────────────────────
# TRANSFORMS
# ───────────────────────────────
train_transform = transforms.Compose([
    transforms.Resize((256, 256)),
    transforms.RandomResizedCrop(224),
    transforms.RandomHorizontalFlip(),
    transforms.RandomRotation(10),
    transforms.ColorJitter(0.2, 0.2),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406],[0.229,0.224,0.225])
])

val_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406],[0.229,0.224,0.225])
])

# ───────────────────────────────
# CUSTOM DATASET (FACE BASED)
# ───────────────────────────────
class FaceDataset(Dataset):
    def __init__(self, base_dataset, transform):
        self.base = base_dataset
        self.transform = transform

    def __len__(self):
        return len(self.base)

    def __getitem__(self, idx):
        img, label = self.base[idx]
        img = extract_face(img)
        img = self.transform(img)
        return img, label

# ───────────────────────────────
# LOAD DATA
# ───────────────────────────────
full_dataset = datasets.ImageFolder(DATASET_PATH)
print("Classes:", full_dataset.classes)

indices = torch.randperm(len(full_dataset)).tolist()
split = int(0.8 * len(indices))

train_idx = indices[:split]
val_idx   = indices[split:]

base_train = datasets.ImageFolder(DATASET_PATH)
base_val   = datasets.ImageFolder(DATASET_PATH)

train_dataset = Subset(FaceDataset(base_train, train_transform), train_idx)
val_dataset   = Subset(FaceDataset(base_val, val_transform), val_idx)

train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=2)
val_loader   = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=2)

# ───────────────────────────────
# CLASS WEIGHTS
# ───────────────────────────────
targets = [full_dataset.targets[i] for i in train_idx]
class_counts = np.bincount(targets)

weights = 1. / torch.tensor(class_counts, dtype=torch.float)
weights = weights / weights.sum()
weights = weights.to(device)

print("Class counts:", class_counts)
print("Class weights:", weights)

# ───────────────────────────────
# MODEL (RESNET18)
# ───────────────────────────────
model = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)

# Freeze backbone initially
for param in model.parameters():
    param.requires_grad = False

model.fc = nn.Sequential(
    nn.Linear(model.fc.in_features, 512),
    nn.ReLU(),
    nn.Dropout(0.5),
    nn.Linear(512, 128),
    nn.ReLU(),
    nn.Dropout(0.4),
    nn.Linear(128, 2)
)

model = model.to(device)

# ───────────────────────────────
# TRAIN SETUP
# ───────────────────────────────
criterion = nn.CrossEntropyLoss(weight=weights)
optimizer = optim.Adam(model.parameters(), lr=LR)
scheduler = optim.lr_scheduler.ReduceLROnPlateau(optimizer, patience=2)

best_loss = float("inf")
early_stop = 0

# ───────────────────────────────
# TRAIN LOOP
# ───────────────────────────────
for epoch in range(EPOCHS):

    # 🔓 Unfreeze after 5 epochs
    if epoch == 5:
        print("🔓 Unfreezing backbone...")
        for param in model.parameters():
            param.requires_grad = True

    # TRAIN
    model.train()
    train_loss, correct, total = 0, 0, 0

    for imgs, labels in train_loader:
        imgs, labels = imgs.to(device), labels.to(device)

        optimizer.zero_grad()
        outputs = model(imgs)
        loss = criterion(outputs, labels)

        loss.backward()
        optimizer.step()

        train_loss += loss.item()
        _, preds = torch.max(outputs, 1)
        correct += (preds == labels).sum().item()
        total += labels.size(0)

    train_acc = 100 * correct / total
    train_loss /= len(train_loader)

    # VALIDATION
    model.eval()
    val_loss, correct, total = 0, 0, 0

    with torch.no_grad():
        for imgs, labels in val_loader:
            imgs, labels = imgs.to(device), labels.to(device)

            outputs = model(imgs)
            loss = criterion(outputs, labels)

            val_loss += loss.item()
            _, preds = torch.max(outputs, 1)
            correct += (preds == labels).sum().item()
            total += labels.size(0)

    val_acc = 100 * correct / total
    val_loss /= len(val_loader)

    scheduler.step(val_loss)

    print(f"[{epoch+1}/{EPOCHS}] "
          f"Train: {train_acc:.1f}% | Loss: {train_loss:.3f} || "
          f"Val: {val_acc:.1f}% | Loss: {val_loss:.3f}")

    # SAVE BEST
    if val_loss < best_loss:
        best_loss = val_loss
        torch.save(model.state_dict(), "resnet_model.pth")
        print("✅ Model Saved")
        early_stop = 0
    else:
        early_stop += 1

    if early_stop >= PATIENCE:
        print("⛔ Early stopping")
        break

print("🎯 Training Complete")