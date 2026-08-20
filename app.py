"""
DeepShield Backend — FINAL PRODUCTION
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import torch, torch.nn as nn
import numpy as np, cv2, os
from torchvision import transforms, models
from PIL import Image
from io import BytesIO
import time
import hashlib
import torch.nn.functional as F
import base64

app = Flask(__name__)
CORS(app)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Device: {device}")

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
# TRANSFORM
# ───────────────────────────────
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor()
])

# ───────────────────────────────
# MODEL BUILDER
# ───────────────────────────────
def build_resnet():
    m = models.resnet18(weights=None)
    m.fc = nn.Sequential(
        nn.Linear(m.fc.in_features, 128),
        nn.ReLU(),
        nn.Dropout(0.5),
        nn.Linear(128, 2)
    )
    return m

def safe_load(build_fn, path):
    if not os.path.exists(path):
        print(f"❌ Missing: {path}")
        return None
    model = build_fn()
    model.load_state_dict(torch.load(path, map_location=device))
    model.eval()
    return model.to(device)

resnet_best = safe_load(build_resnet, "models/best_model.pth")
resnet_final = safe_load(build_resnet, "models/final_model.pth")

if resnet_best and resnet_final:
    print("✅ ResNet18 Model Loaded Successfully")
else:
    print("❌ Model not found — place resnet_model.pth inside /model folder")

# ───────────────────────────────
# PREDICT FUNCTION
# ───────────────────────────────
def predict_image(img_pil):
    img_pil = extract_face(img_pil)
    tensor = transform(img_pil).unsqueeze(0).to(device)

    with torch.no_grad():
        out1 = resnet_best(tensor)
        out2 = resnet_final(tensor)

        prob1 = torch.softmax(out1, dim=1)[0]
        prob2 = torch.softmax(out2, dim=1)[0]

    # average probabilities
    avg_prob = (prob1 * 0.4 + prob2 * 0.6)

    fake_p = avg_prob[0].item()
    real_p = avg_prob[1].item()

    if real_p > fake_p:
        return "REAL", round(real_p * 100, 2)
    else:
        return "FAKE", round(fake_p * 100, 2)

# ───────────────────────────────
# HEATMAP — Grad-CAM
# ───────────────────────────────
def generate_heatmap(model, img_tensor, img_pil):
    model.eval()
    gradients  = []
    activations = []

    def forward_hook(module, input, output):
        activations.append(output)

    def backward_hook(module, grad_in, grad_out):
        gradients.append(grad_out[0])

    target_layer = model.layer4[-1]
    fh = target_layer.register_forward_hook(forward_hook)
    bh = target_layer.register_backward_hook(backward_hook)

    output     = model(img_tensor)
    pred_class = output.argmax()
    model.zero_grad()
    output[0, pred_class].backward()

    grads   = gradients[0]
    acts    = activations[0]
    weights = grads.mean(dim=[2, 3], keepdim=True)
    cam     = (weights * acts).sum(dim=1)
    cam     = F.relu(cam)
    cam     = cam.squeeze().cpu().detach().numpy()
    cam     = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)

    threshold      = 0.6
    cam[cam < threshold] = 0
    cam            = cam ** 2
    cam            = cv2.resize(cam, (img_pil.size[0], img_pil.size[1]))
    heatmap        = cv2.applyColorMap(np.uint8(255 * cam), cv2.COLORMAP_JET)
    img_np         = np.array(img_pil)
    overlay        = img_np.copy()
    mask           = cam > threshold
    overlay[mask]  = cv2.addWeighted(img_np, 0.4, heatmap, 0.6, 0)[mask]

    _, buffer      = cv2.imencode('.jpg', overlay)
    heatmap_base64 = base64.b64encode(buffer).decode('utf-8')

    fh.remove()
    bh.remove()
    return heatmap_base64

# ───────────────────────────────
# DB HELPER — safe, won't crash app
# ───────────────────────────────
def save_to_db(case_id, filename, verdict, confidence, file_hash, processing_time, user_id):
    try:
        import mysql.connector
        conn = mysql.connector.connect(
            host='localhost', user='root', password='', database='deepshield_db'
        )
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO scans (case_id, file_name, file_type, verdict, confidence, hash, processing_time, user_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (case_id, filename, "image", verdict, float(confidence), file_hash, f"{processing_time}s", int(user_id)))
        conn.commit()
        cursor.close()
        conn.close()
        print("✅ Saved to DB")
    except Exception as e:
        # ✅ DB failure will NOT crash the prediction — exam safe!
        print(f"⚠ DB Warning (non-fatal): {e}")

# ───────────────────────────────
# ROUTES
# ───────────────────────────────

# ── /predict ──────────────────────────────
@app.route('/predict', methods=['POST'])
def predict():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
    try:
        start_time = time.time()
        img_bytes  = request.files['file'].read()
        file_hash  = hashlib.md5(img_bytes).hexdigest()
        img        = Image.open(BytesIO(img_bytes)).convert("RGB")

        verdict, confidence = predict_image(img)

        heatmap = None

        if verdict == "FAKE" and resnet_final is not None:
            try:
                face_img = extract_face(img)
                img_tensor = transform(face_img).unsqueeze(0).to(device)
                heatmap = generate_heatmap(resnet_final, img_tensor, face_img)
            except Exception as he:
                print("⚠ Heatmap error:", he)
        
        processing_time = round(time.time() - start_time, 2)
        case_id         = f"CASE_{np.random.randint(1000,9999)}"
        user_id         = request.form.get('user_id', 1)
        filename        = request.files['file'].filename

        save_to_db(case_id, filename, verdict, confidence, file_hash, processing_time, user_id)

        return jsonify({
            "verdict":         verdict,       # ✅ FIXED KEY — frontend expects "verdict"
            "confidence":      confidence,
            "processing_time": f"{processing_time}s",
            "hash":            file_hash,
            "heatmap":         heatmap
        })

    except Exception as e:
        print("❌ ERROR:", e)
        return jsonify({'error': str(e)}), 500


# ── /predict_video ────────────────────────
@app.route('/predict_video', methods=['POST'])
def predict_video():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
    try:
        start_time = time.time()
        video_file = request.files['file']
        temp_path  = f"temp_{int(time.time())}.mp4"
        video_file.save(temp_path)

        cap          = cv2.VideoCapture(temp_path)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps          = cap.get(cv2.CAP_PROP_FPS) or 25
        sample_every = max(1, int(fps))

        verdicts   = []
        key_frames = []
        frame_idx  = 0

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            if frame_idx % sample_every == 0:
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                img_pil = Image.fromarray(frame_rgb)

                v, c = predict_image(img_pil)
                verdicts.append((v, c))

                try:
                    face_img = extract_face(img_pil)
                    img_tensor = transform(face_img).unsqueeze(0).to(device)
                    heatmap = generate_heatmap(resnet_final, img_tensor, face_img)

                    if len(key_frames) < 4:
                        key_frames.append(heatmap)

                except Exception as e:
                    print("⚠ Video heatmap error:", e)

        frame_idx += 1
        cap.release()
        os.remove(temp_path)

        if not verdicts:
            return jsonify({'error': 'Could not extract frames'}), 500

        fake_count    = sum(1 for v, _ in verdicts if v == "FAKE")
        real_count    = len(verdicts) - fake_count
        final_verdict = "FAKE" if fake_count >= real_count else "REAL"
        relevant      = [c for v, c in verdicts if v == final_verdict]
        avg_conf      = round(np.mean(relevant), 2)

        return jsonify({
            "verdict":         final_verdict,  # ✅ consistent key
            "confidence":      avg_conf,
            "frames_analyzed": len(verdicts),
            "total_frames":    total_frames,
            "processing_time": f"{round(time.time()-start_time,2)}s",
            "key_frames":      key_frames
        })

    except Exception as e:
        print("❌ Video ERROR:", e)
        return jsonify({'error': str(e)}), 500


# ── /chat ─────────────────────────────────
@app.route('/chat', methods=['POST'])
def chat():
    data   = request.get_json()
    # ✅ FIXED KEY — frontend sends "prompt", old code was reading "message"
    prompt = data.get("prompt", data.get("message", "")).lower()

    if "gan" in prompt or "artifact" in prompt:
        reply = ("GAN artifacts are subtle pixel-level inconsistencies left behind by "
                 "Generative Adversarial Networks during synthesis. DeepShield's ResNet18 "
                 "detects these high-frequency noise patterns invisible to the human eye.")
    elif "confidence" in prompt:
        reply = ("Confidence score shows how certain the model is. Above 90% is highly "
                 "reliable. Between 70-90% is moderate. Below 70% means ambiguous features — "
                 "treat the result with caution.")
    elif "heatmap" in prompt or "grad" in prompt or "red" in prompt:
        reply = ("The Grad-CAM heatmap highlights regions the model focused on. "
                 "Red and yellow areas indicate zones with suspicious manipulation "
                 "artifacts that influenced the final verdict.")
    elif "ela" in prompt:
        reply = ("Error Level Analysis highlights regions re-compressed at different levels, "
                 "revealing potential manipulation zones. It complements neural network "
                 "analysis for stronger deepfake detection.")
    elif "fake" in prompt or "deepfake" in prompt:
        reply = ("Deepfakes are AI-generated or manipulated media using GANs or diffusion "
                 "models. DeepShield detects them by analyzing pixel-level artifacts, "
                 "facial inconsistencies, and frequency-domain anomalies.")
    elif "real" in prompt or "authentic" in prompt:
        reply = ("An authentic media file shows no structural anomalies, consistent noise "
                 "patterns, and intact metadata — all signs of a genuine, unmanipulated file.")
    elif "next" in prompt or "should" in prompt or "do" in prompt:
        reply = ("If flagged FAKE — avoid sharing it and report to the relevant platform. "
                 "Download the forensic PDF as evidence. "
                 "If REAL — the file appears authentic at current analysis thresholds.")
    elif "resnet" in prompt or "model" in prompt or "how" in prompt:
        reply = ("DeepShield uses ResNet18 — a deep convolutional neural network pretrained "
                 "on ImageNet and fine-tuned for binary deepfake classification. "
                 "Grad-CAM is used for visual explainability of the model's decision.")
    else:
        reply = ("I am DeepShield Neural Core AI — your forensic analysis assistant. "
                 "I can explain scan results, confidence scores, GAN artifacts, "
                 "heatmap analysis, and guide you on next steps.")

    return jsonify({"reply": reply})


# ── /login ─────────────────────────────────
@app.route('/login', methods=['POST'])
def login():
    try:
        import mysql.connector
        data     = request.get_json()
        username = data.get('username')
        password = data.get('password')
        conn     = mysql.connector.connect(host='localhost', user='root', password='', database='deepshield_db')
        cursor   = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE username=%s AND password=%s", (username, password))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        if user:
            return jsonify({"success": True,  "user_id": user[0], "username": user[1]})
        else:
            return jsonify({"success": False, "message": "Invalid credentials"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


# ── /dashboard ─────────────────────────────
@app.route('/dashboard', methods=['GET'])
def dashboard():
    try:
        import mysql.connector
        conn   = mysql.connector.connect(host='localhost', user='root', password='', database='deepshield_db')
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM scans");                                     total = cursor.fetchone()[0]
        cursor.execute("SELECT COUNT(*) FROM scans WHERE verdict='REAL'");                real  = cursor.fetchone()[0]
        cursor.execute("SELECT COUNT(*) FROM scans WHERE verdict='FAKE'");                fake  = cursor.fetchone()[0]
        cursor.execute("SELECT file_name, verdict, confidence, date FROM scans ORDER BY date DESC LIMIT 5")
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        recent = [{"file_name": r[0], "verdict": r[1], "confidence": r[2], "date": str(r[3])} for r in rows]
        return jsonify({"total_scans": total, "real": real, "fake": fake, "recent": recent})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── /history ───────────────────────────────
@app.route('/history/<int:user_id>', methods=['GET'])
def history(user_id):
    try:
        import mysql.connector
        conn   = mysql.connector.connect(host='localhost', user='root', password='', database='deepshield_db')
        cursor = conn.cursor()
        cursor.execute(
            "SELECT case_id, file_name, verdict, confidence, date FROM scans WHERE user_id=%s ORDER BY date DESC",
            (user_id,)
        )
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        if not rows:
            return jsonify({"message": "No history found"})
        return jsonify([
            {"case_id": r[0], "file_name": r[1], "verdict": r[2], "confidence": r[3], "date": str(r[4])}
            for r in rows
        ])
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/pin/<case_id>", methods=["POST"])
def toggle_pin(case_id):
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="your_password",
        database="deepshield"
    )
    cursor = conn.cursor()

    # toggle pin (0 ↔ 1)
    cursor.execute("""
        UPDATE history
        SET pinned = NOT pinned
        WHERE case_id = %s
    """, (case_id,))

    conn.commit()
    cursor.close()
    conn.close()

    return {"message": "Pin toggled successfully"}

# ── / health ───────────────────────────────
@app.route('/')
def health():
    return jsonify({
        'status': 'DeepShield Running ✅',
        'model':  'ResNet18',
        'device': str(device)
    })


if __name__ == '__main__':
    app.run(debug=True)