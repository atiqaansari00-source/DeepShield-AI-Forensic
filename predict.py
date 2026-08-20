"""
DeepShield -- predict.py
Standalone test script for 3-model ensemble
Usage: python predict.py path/to/image.jpg
"""

import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image
import sys, os

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406],[0.229,0.224,0.225])
])

def build_resnet():
    m = models.resnet18(weights=None)
    m.fc = nn.Sequential(
        nn.Linear(m.fc.in_features, 512),
        nn.BatchNorm1d(512), nn.ReLU(), nn.Dropout(0.6),
        nn.Linear(512, 128),
        nn.BatchNorm1d(128), nn.ReLU(), nn.Dropout(0.5),
        nn.Linear(128, 2)
    )
    return m

def build_mobilenet():
    m = models.mobilenet_v2(weights=None)
    m.classifier = nn.Sequential(
        nn.Dropout(0.6),
        nn.Linear(m.last_channel, 512),
        nn.BatchNorm1d(512), nn.ReLU(), nn.Dropout(0.5),
        nn.Linear(512, 128),
        nn.BatchNorm1d(128), nn.ReLU(), nn.Dropout(0.4),
        nn.Linear(128, 2)
    )
    return m

def build_vit():
    try:
        import timm
        backbone = timm.create_model("vit_small_patch16_224", pretrained=False, num_classes=0)
        with torch.no_grad():
            feat_dim = backbone(torch.zeros(1,3,224,224)).shape[-1]

        class ViTClassifier(nn.Module):
            def __init__(self, bb, fd):
                super().__init__()
                self.backbone = bb
                self.head = nn.Sequential(
                    nn.LayerNorm(fd),
                    nn.Linear(fd, 512), nn.GELU(), nn.Dropout(0.6),
                    nn.Linear(512, 128), nn.GELU(), nn.Dropout(0.5),
                    nn.Linear(128, 2)
                )
            def forward(self, x):
                return self.head(self.backbone(x))

        return ViTClassifier(backbone, feat_dim)
    except Exception as e:
        print(f"  ViT build failed: {e}")
        return None

def safe_load(build_fn, path, name):
    if not os.path.exists(path):
        print(f"  [SKIP] {name}: {path} not found")
        return None
    try:
        m = build_fn()
        if m is None: return None
        m.load_state_dict(torch.load(path, map_location=device))
        m.eval()
        print(f"  [OK]   {name} loaded")
        return m.to(device)
    except Exception as e:
        print(f"  [ERR]  {name}: {e}")
        return None

def predict(image_path):
    print("\nLoading ensemble models...")
    resnet_m    = safe_load(build_resnet,    "resnet_model.pth",    "ResNet18")
    mobilenet_m = safe_load(build_mobilenet, "mobilenet_model.pth", "MobileNetV2")
    vit_m       = safe_load(build_vit,       "vit_model.pth",       "ViT-Small")

    active = [(m, w) for m, w in
              [(resnet_m, 0.40), (mobilenet_m, 0.30), (vit_m, 0.30)]
              if m is not None]

    if not active:
        print("No models loaded. Place .pth files in project root.")
        return

    print(f"\nRunning ensemble ({len(active)} models)...")
    img    = Image.open(image_path).convert("RGB")
    tensor = transform(img).unsqueeze(0).to(device)

    combined = torch.zeros(1, 2).to(device)
    total_w  = 0.0
    with torch.no_grad():
        for mdl, w in active:
            out       = torch.softmax(mdl(tensor), dim=1)
            combined += out * w
            total_w  += w
    combined /= total_w

    conf, pred = torch.max(combined, 1)
    verdict    = ['Fake', 'Real'][pred.item()]
    confidence = round(conf.item() * 100, 2)
    fake_p     = round(combined[0][0].item() * 100, 2)
    real_p     = round(combined[0][1].item() * 100, 2)

    print(f"\n{'='*45}")
    print(f"  Image      : {os.path.basename(image_path)}")
    print(f"  Verdict    : {verdict}")
    print(f"  Confidence : {confidence}%")
    print(f"  Fake score : {fake_p}%")
    print(f"  Real score : {real_p}%")
    print(f"  Models used: {len(active)}/3")
    print(f"{'='*45}")
    return verdict, confidence

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python predict.py path/to/image.jpg")
        print("Example: python predict.py test.jpg")
        sys.exit(1)

    path = sys.argv[1]
    if not os.path.exists(path):
        print(f"File not found: {path}")
        sys.exit(1)

    predict(path)