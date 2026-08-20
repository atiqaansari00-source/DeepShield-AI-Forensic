import os
import random
import shutil

# 🔹 PATHS (same rakho)
real_path = "final_dataset/real"
fake_path = "final_dataset/fake"

# 🔹 OUTPUT
output_path = "balanced_dataset"
real_out = os.path.join(output_path, "real")
fake_out = os.path.join(output_path, "fake")

# create folders
os.makedirs(real_out, exist_ok=True)
os.makedirs(fake_out, exist_ok=True)

# 🔹 FILES LOAD
real_files = [f for f in os.listdir(real_path) if f.endswith(('.jpg', '.png'))]
fake_files = [f for f in os.listdir(fake_path) if f.endswith(('.jpg', '.png'))]

print(f"Real images: {len(real_files)}")
print(f"Fake images: {len(fake_files)}")

# 🔥 PERFECT BALANCE (1:1)
target_fake = len(real_files)

# 🔹 RANDOM SELECT FAKE
selected_fake = random.sample(fake_files, target_fake)

# 🔹 COPY REAL (ALL)
for f in real_files:
    shutil.copy(os.path.join(real_path, f), os.path.join(real_out, f))

# 🔹 COPY FAKE (ONLY SELECTED)
for f in selected_fake:
    shutil.copy(os.path.join(fake_path, f), os.path.join(fake_out, f))

print("✅ Balanced dataset ready!")