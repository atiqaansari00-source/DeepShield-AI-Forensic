import cv2
import os

def extract_frames(video_path, output_folder, label):
    cap = cv2.VideoCapture(video_path)
    count = 0
    saved = 0

    os.makedirs(output_folder, exist_ok=True)

    video_name = os.path.basename(video_path).split('.')[0]

    print(f"\n🎥 Processing: {video_name}")

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if count % 5 == 0:
            filename = f"{label}_{video_name}_{saved}.jpg"
            cv2.imwrite(os.path.join(output_folder, filename), frame)
            saved += 1

        # 🔥 LIVE PROGRESS
        if count % 100 == 0:
            print(f"   Frames read: {count} | Saved: {saved}")

        count += 1

    cap.release()
    print(f"✅ DONE: {video_name} → {saved} frames saved")


def process(input_folder, output_folder, label):
    total_videos = 0

    for root, dirs, files in os.walk(input_folder):
        for file in files:
            if file.endswith(".mp4"):
                total_videos += 1

    print(f"\n📊 Total videos found: {total_videos}\n")

    current = 1

    for root, dirs, files in os.walk(input_folder):
        for file in files:
            if file.endswith(".mp4"):
                print(f"\n🚀 [{current}/{total_videos}] Starting video...")
                video_path = os.path.join(root, file)
                extract_frames(video_path, output_folder, label)
                current += 1


# REAL
process("final_dataset/Celeb-real", "final_dataset/real", "real")

# FAKE
process("final_dataset/Celeb-synthesis", "final_dataset/fake", "fake")

print("\n🔥 ALL DONE 🔥")