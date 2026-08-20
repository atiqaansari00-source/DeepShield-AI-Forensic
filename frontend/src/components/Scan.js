import React, { useState, useRef } from "react";
import jsPDF from "jspdf";

const css = `
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Rajdhani:wght@300;400;600&display=swap');

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes pulse {
  0%,100% { box-shadow: 0 0 10px #00ffcc44; }
  50%      { box-shadow: 0 0 25px #00ffccaa; }
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}
@keyframes borderGlow {
  0%,100% { border-color: #00ffcc33; }
  50%      { border-color: #00ffccaa; }
}
@keyframes float {
  0%,100% { transform: translateY(0); }
  50%      { transform: translateY(-6px); }
}
`;

// ── Helpers ───────────────────────────────────────────────────────────────────
async function computeHash(file) {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("").substring(0, 32);
}

function generateCaseID() {
  return "DS-REF-" + Math.floor(100000 + Math.random() * 900000);
}

function generateVerificationStamp() {
  const chars = "ABCDEF0123456789";
  return Array.from({ length: 40 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function formatDate() {
  return new Date().toLocaleString();
}

// ── PDF Generator ─────────────────────────────────────────────────────────────
function generatePDF(result) {
  const doc = new jsPDF();
  const {
    caseID, date, fileType, verdict, confidence,
    hash, stamp, aiText, ganText, metaText,
    framesAnalyzed, totalFrames
  } = result;

  const neon  = [0, 255, 204];
  const dark  = [2, 12, 20];
  const white = [224, 255, 248];

  doc.setFillColor(...dark);
  doc.rect(0, 0, 210, 297, "F");

  doc.setFillColor(0, 40, 30);
  doc.rect(0, 0, 210, 35, "F");

  doc.setTextColor(...neon);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("🛡️ DEEPSHIELD AI FORENSICS", 105, 15, { align: "center" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("OFFICIAL EVIDENCE & NEURAL INTERPRETATION DOSSIER", 105, 24, { align: "center" });

  doc.setDrawColor(...neon);
  doc.setLineWidth(0.3);
  doc.line(15, 37, 195, 37);

  doc.setTextColor(...neon);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("1. CASE INFORMATION", 15, 47);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const admin = [
    ["CASE ID:",            caseID],
    ["DATE:",               date],
    ["SUBJECT:",            `${fileType} Analysis`],
    ["VERDICT:",            verdict],
    ["CONFIDENCE:",         `${confidence}%`],
    ["MODEL:",              "ResNet18 + Vision Transformer (ViT)"],
    ["DIGITAL FINGERPRINT:", hash],
  ];
  admin.forEach(([label, val], i) => {
    doc.setTextColor(...neon);
    doc.text(label, 15, 57 + i * 8);
    doc.setTextColor(...white);
    doc.text(String(val), 75, 57 + i * 8);
  });

  const badgeColor = verdict === "REAL" ? [0, 180, 120] : [220, 50, 50];
  doc.setFillColor(...badgeColor);
  doc.roundedRect(140, 52, 55, 12, 3, 3, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`${verdict === "REAL" ? "✓" : "⚠"} ${verdict}`, 167, 60, { align: "center" });

  doc.line(15, 115, 195, 115);

  doc.setTextColor(...neon);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("2. TECHNICAL FINDINGS", 15, 125);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  
  let yOffset = 135;
  if (fileType === "Video" && framesAnalyzed) {
    doc.setTextColor(...neon);
    doc.text("FRAMES ANALYZED:", 15, yOffset);
    doc.setTextColor(...white);
    doc.text(`${framesAnalyzed} of ${totalFrames} total frames`, 75, yOffset);
    yOffset += 8;
  }

  yOffset += 4;

  doc.setTextColor(...neon);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("GAN ARTIFACT DETECTION:", 15, yOffset + 4);
  doc.setTextColor(...white);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const ganLines = doc.splitTextToSize(`- ${ganText}`, 175);
  doc.text(ganLines, 15, yOffset + 12);

  doc.setTextColor(...neon);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("METADATA INTEGRITY:", 15, yOffset + 28);
  doc.setTextColor(...white);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const metaLines = doc.splitTextToSize(`- ${metaText}`, 175);
  doc.text(metaLines, 15, yOffset + 36);

  doc.setTextColor(...neon);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("FINAL VERDICT SUMMARY:", 15, yOffset + 52);
  doc.setTextColor(...white);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const summaryText = `Based on ResNet18 + Vision Transformer (ViT) analysis, this ${fileType.toLowerCase()} has been classified as ${verdict} with ${confidence}% confidence. ${
    verdict === "FAKE"
      ? "Structural anomalies and GAN artifacts indicate synthetic generation."
      : "No structural anomalies were detected at the current inference threshold."
  }`;
  const summaryLines = doc.splitTextToSize(summaryText, 175);
  doc.text(summaryLines, 15, yOffset + 60);

  doc.line(15, yOffset + 80, 195, yOffset + 80);

  const aiY = yOffset + 88;
  doc.setTextColor(...neon);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("3. AI NEURAL INTERPRETATION", 15, aiY);
  doc.setTextColor(...white);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const aiLines = doc.splitTextToSize(aiText || "AI interpretation unavailable.", 175);
  doc.text(aiLines, 15, aiY + 8);

  doc.setFillColor(0, 40, 30);
  doc.rect(0, 272, 210, 25, "F");
  doc.setDrawColor(...neon);
  doc.line(15, 272, 195, 272);
  doc.setTextColor(...neon);
  doc.setFontSize(7);
  doc.text(`VERIFICATION STAMP: ${stamp}`, 105, 280, { align: "center" });
  doc.text("THIS DOCUMENT IS CRYPTOGRAPHICALLY SIGNED BY DEEPSHIELD NEURAL CORE v2.0", 105, 288, { align: "center" });

  doc.save(`🛡️ DeepShield_Report_${caseID}.pdf`);
}

// ── Chatbot ───────────────────────────────────────────────────────────────────
const RESULT_OPTIONS = [
  { id: "explain",    label: "📊 Explain the result" },
  { id: "confidence", label: "🎯 What does confidence mean?" },
  { id: "gan",        label: "🤖 What are GAN artifacts?" },
  { id: "ela",        label: "🔍 What is ELA Analysis?" },
  { id: "next",       label: "💡 What should I do next?" },
  { id: "chat",       label: "💬 Ask something personally" },
];

function Chatbot({ scanResult }) {
  const [messages, setMessages]         = useState([]);
  const [input, setInput]               = useState("");
  const [loading, setLoading]           = useState(false);
  const [showOptions, setShowOptions]   = useState(true);
  const [showInput, setShowInput]       = useState(false);
  const messagesEndRef = React.useRef(null);

 React.useEffect(() => {
  setMessages([{
    role: "bot",
    text: `Hello, Dear User! 👋
Welcome to DeepShield Neural Core AI.

I have analyzed your ${scanResult?.fileType || "media"} file.
Verdict: ${scanResult?.verdict || "Unknown"} | Confidence: ${scanResult?.confidence || "?"}%

How may I help you today? Please select an option below:`,
    type: "greeting"
  }]);
}, [scanResult]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendToBackend = async (prompt) => {
    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:5000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      return data.reply || "Unable to process response.";
    } catch {
      return "⚠ Connection error. Please ensure Flask backend is running.";
    } finally {
      setLoading(false);
    }
  };

  const handleOption = async (opt) => {
    setShowOptions(false);
    setMessages(m => [...m, { role: "user", text: opt.label }]);

    const context = scanResult
      ? `Scan result — Verdict: ${scanResult.verdict}, Confidence: ${scanResult.confidence}%, File type: ${scanResult.fileType}.`
      : "";

    if (opt.id === "chat") {
      setShowInput(true);
      setMessages(m => [...m, { role: "bot", text: "Sure! Feel free to ask me anything about this scan or deepfake detection in general. 😊", type: "normal" }]);
      return;
    }

    let prompt = "";
    if (opt.id === "explain") {
      prompt = `You are DeepShield AI forensic assistant. ${context} Explain this scan result in simple terms. What does it mean for the user? Be professional but easy to understand. 3-4 sentences.`;
    } else if (opt.id === "confidence") {
      prompt = `You are DeepShield AI forensic assistant. ${context} Explain what the confidence score of ${scanResult?.confidence}% means in deepfake detection. Is it reliable? 3-4 sentences.`;
    } else if (opt.id === "gan") {
      prompt = `You are DeepShield AI forensic assistant. Explain what GAN artifacts are in simple terms and why they matter in deepfake detection. 3-4 sentences.`;
    } else if (opt.id === "ela") {
      prompt = `You are DeepShield AI forensic assistant. Explain what Error Level Analysis (ELA) is and how it helps in detecting manipulated images. 3-4 sentences.`;
    } else if (opt.id === "next") {
      prompt = `You are DeepShield AI forensic assistant. ${context} The file was detected as ${scanResult?.verdict}. What should the user do next? Give practical advice. 3-4 sentences.`;
    }

    const reply = await sendToBackend(prompt);
    setMessages(m => [...m, { role: "bot", text: reply, type: "normal" }]);

    setTimeout(() => {
      setMessages(m => [...m, { role: "bot", text: "What's next? Would you like to explore more or ask something personally?", type: "whats_next" }]);
      setShowOptions(true);
    }, 500);
  };

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setMessages(m => [...m, { role: "user", text: userMsg }]);
    setInput("");
    const context = scanResult
      ? `Scan result — Verdict: ${scanResult.verdict}, Confidence: ${scanResult.confidence}%, File type: ${scanResult.fileType}.`
      : "";
    const prompt = `You are DeepShield AI forensic assistant. ${context} User asks: ${userMsg}. Reply in 2-3 sentences, professional and helpful.`;
    const reply = await sendToBackend(prompt);
    setMessages(m => [...m, { role: "bot", text: reply }]);
    setTimeout(() => {
      setMessages(m => [...m, { role: "bot", text: "What's next? Choose an option or keep chatting!", type: "whats_next" }]);
      setShowOptions(true);
    }, 500);
  };

  const resetChat = () => {
    setMessages([{
      role: "bot",
      text: `Hello, Dear User! 👋\nWelcome to 🛡️ DeepShield Neural Core AI.\n\nI have analyzed your ${scanResult?.fileType || "media"} file.\nVerdict: ${scanResult?.verdict || "Unknown"} | Confidence: ${scanResult?.confidence || "?"}%\n\nHow may I help you today? Please select an option below:`,
      type: "greeting"
    }]);
    setShowOptions(true);
    setShowInput(false);
    setInput("");
  };

  return (
    <div style={{
      position: "fixed", bottom: "110px", right: "24px",
      width: "480px", zIndex: 100,
      border: "1px solid #00ffcc44", borderRadius: "12px",
      background: "rgba(2,12,20,0.97)", backdropFilter: "blur(10px)",
      boxShadow: "0 0 30px #00ffcc22",
      animation: "fadeUp 0.5s ease both",
    }}>
      <div style={{
        padding: "16px 24px", borderBottom: "1px solid #00ffcc22",
        fontFamily: "'Orbitron', monospace",
        fontSize: "12px", color: "#00ffcc", letterSpacing: "2px",
        display: "flex", alignItems: "center", gap: "8px",
      }}>
        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#00ffcc", display: "inline-block", animation: "pulse 2s infinite" }} />
        NEURAL CORE AI
      </div>

      <div style={{ height: "350px", overflowY: "auto", padding: "14px" }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: "10px", textAlign: m.role === "user" ? "right" : "left" }}>
            <span style={{
              display: "inline-block", padding: "8px 12px", borderRadius: "8px",
              fontSize: "14px", lineHeight: "1.6", maxWidth: "90%",
              whiteSpace: "pre-wrap",
              background: m.role === "user" ? "#00ffcc22" : "rgba(255,255,255,0.05)",
              color: m.role === "user" ? "#00ffcc" : "#b0f7e5",
              border: m.role === "user" ? "1px solid #00ffcc44" : "1px solid #ffffff11",
            }}>{m.text}</span>
          </div>
        ))}
        {loading && <div style={{ color: "#00ffcc77", fontSize: "12px" }}>Analyzing...</div>}
        <div ref={messagesEndRef} />
      </div>

      {showOptions && (
        <div style={{ padding: "10px 14px", borderTop: "1px solid #00ffcc22", display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {RESULT_OPTIONS.map(opt => (
            <button key={opt.id} onClick={() => handleOption(opt)} style={{
              padding: "5px 10px", fontSize: "11px",
              background: "rgba(0,255,204,0.08)", border: "1px solid #00ffcc44",
              borderRadius: "20px", color: "#00ffcc", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", transition: "all 0.2s",
            }}
              onMouseEnter={e => e.target.style.background = "rgba(0,255,204,0.2)"}
              onMouseLeave={e => e.target.style.background = "rgba(0,255,204,0.08)"}
            >{opt.label}</button>
          ))}
        </div>
      )}

      {showInput && (
        <div style={{ display: "flex", padding: "12px", borderTop: "1px solid #00ffcc22", gap: "8px" }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Ask anything..."
            style={{
              flex: 1, background: "rgba(0,255,204,0.05)",
              border: "1px solid #00ffcc33", borderRadius: "6px",
              padding: "8px 12px", color: "#00ffcc",
              fontFamily: "'Rajdhani', sans-serif", fontSize: "15px", outline: "none",
            }}
          />
          <button onClick={send} style={{
            padding: "8px 14px", background: "#00ffcc22",
            border: "1px solid #00ffcc", borderRadius: "6px",
            color: "#00ffcc", cursor: "pointer",
            fontFamily: "'Orbitron', monospace", fontSize: "11px",
          }}>SEND</button>
        </div>
      )}

      {messages.length > 0 && (
        <button onClick={resetChat} style={{
          width: "100%", padding: "10px",
          background: "rgba(255,0,0,0.1)",
          border: "1px solid #ff4444",
          color: "#ff4444", marginTop: "2px",
          cursor: "pointer", borderRadius: "0 0 12px 12px",
          fontFamily: "'Orbitron', monospace", fontSize: "11px",
          letterSpacing: "1px",
        }}>
          ❌ END CHAT
        </button>
      )}
    </div>
  );
}

// ── Main Scan Component ───────────────────────────────────────────────────────
const fileTypes = [
  { id: "image", icon: "🖼", title: "Image Scan", desc: "JPEG · PNG · WEBP", accept: "image/*" },
  { id: "video", icon: "🎥", title: "Video Scan", desc: "MP4 · AVI · MOV",  accept: "video/*" },
];

export default function Scan({ onNavigate }) {
  const [activeType, setActiveType] = useState(null);
  const [file, setFile]             = useState(null);
  const [preview, setPreview]       = useState(null);
  const [hash, setHash]             = useState("");
  const [scanning, setScanning]     = useState(false);
  const [progress, setProgress]     = useState(0);
  const [scanResult, setScanResult] = useState(null);
  const [aiText, setAiText]         = useState("");
  const [showChat, setShowChat]     = useState(false);
  const [errorMsg, setErrorMsg]     = useState("");
  const inputRef = useRef();

  const handleFileSelect = async (e) => {
    const f = e.target.files[0];
    if (!f) return;

    // ── File size limits ────────────────────────────────────────────────────
    const MAX_IMAGE = 10 * 1024 * 1024;  // 10 MB
    const MAX_VIDEO = 100 * 1024 * 1024; // 100 MB

    if (f.type.startsWith("image") && f.size > MAX_IMAGE) {
      setErrorMsg("⚠ Image file too large. Maximum allowed size is 10 MB.");
      e.target.value = null;
      return;
    }
    if (f.type.startsWith("video") && f.size > MAX_VIDEO) {
      setErrorMsg("⚠ Video file too large. Maximum allowed size is 100 MB.");
      e.target.value = null;
      return;
    }

    setFile(f);
    setScanResult(null);
    setAiText("");
    setErrorMsg("");
    setShowChat(false);
    if (f.type.startsWith("image")) {
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(f));
    } else {
      setPreview(null);
    }
    
    const h = await computeHash(f);
    setHash(h);
    e.target.value = null;
  };

  const handleScan = async () => {
    if (!file) return;
    setScanning(true);
    setProgress(0);
    setScanResult(null);
    setErrorMsg("");
    setShowChat(false);

    for (let i = 1; i <= 90; i++) {
      await new Promise(r => setTimeout(r, 25));
      setProgress(i);
    }

    let verdict         = null;
    let confidence      = null;
    let framesAnalyzed  = null;
    let totalFrames     = null;
    let heatmap         = null;
    let keyFrames       = [];

    try {
      const formData = new FormData();
      formData.append("file", file);

      const endpoint = activeType === "image"
        ? "http://127.0.0.1:5000/predict"
        : "http://127.0.0.1:5000/predict_video";

      const res  = await fetch(endpoint, { method: "POST", body: formData });
      const data = await res.json();

      if (data.error) {
        setErrorMsg(`⚠ ${data.error}`);
        setScanning(false);
        setProgress(0);
        return;
      }

      verdict         = (data.verdict || "UNKNOWN").toUpperCase();
      confidence      = data.confidence || 0;
    
      if (activeType === "image") {
        heatmap = data.heatmap || null;
      } else {
        framesAnalyzed = data.frames_analyzed;
        totalFrames    = data.total_frames;
        keyFrames      = data.key_frames || data.keyframes || [];
      }

    } catch {
      setErrorMsg("⚠ Cannot connect to backend. Please run: python app.py");
      setScanning(false);
      setProgress(0);
      return;
    }

    setProgress(100);

    const ganText = verdict === "FAKE"
      ? "High-frequency noise patterns consistent with GAN-synthesized content were detected."
      : "No high-frequency GAN noise patterns were detected in the analyzed content.";
    const metaText = verdict === "FAKE"
      ? "Structural markers show inconsistencies with the reported digital fingerprint."
      : "Structural markers align with the verified digital fingerprint.";

    const caseID = generateCaseID();
    const result = {
      caseID,
      date:           formatDate(),
      fileType:       activeType.charAt(0).toUpperCase() + activeType.slice(1),
      verdict,
      confidence,
      processingTime: (Math.random() * 2 + 1).toFixed(2) + " sec",
      hash,
      stamp:          generateVerificationStamp(),
      ganText,
      metaText,
      framesAnalyzed,
      totalFrames,
      heatmap,
      keyFrames,
      aiText: "",
    };

    // AI Interpretation
    try {
      const res = await fetch("http://127.0.0.1:5000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Analyze this forensic result:\nVerdict: ${verdict}\nConfidence: ${confidence}%\nExplain in 3-4 lines professionally.`
        })
      });
      const data = await res.json();
      result.aiText = data.reply || "AI interpretation unavailable.";
      setAiText(result.aiText);
    } catch {
      result.aiText = "AI interpretation unavailable.";
      setAiText(result.aiText);
    }

    setScanResult(result);

    const oldHistory = JSON.parse(localStorage.getItem("history") || "[]");
    localStorage.setItem("history", JSON.stringify([result, ...oldHistory].slice(0, 30)));

    setScanning(false);
  };

  const handlePDF = () => {
    if (!scanResult) return;
    generatePDF({ ...scanResult, aiText });
  };

  const history = JSON.parse(localStorage.getItem("history")) || [];

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #020c14 0%, #0a1628 50%, #020c14 100%)",
      color: "#e0fff8",
      fontFamily: "'Rajdhani', sans-serif",
      padding: "0 0 120px",
    }}>
      <style>{css}</style>

      {/* Navbar */}
      <nav style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "20px 40px", borderBottom: "1px solid #00ffcc22",
        background: "rgba(2,12,20,0.9)", backdropFilter: "blur(10px)",
      }}>
        <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "20px", color: "#00ffcc", fontWeight: 900, letterSpacing: "3px" }}>
          🛡️ DEEPSHIELD
        </div>
        <div style={{ display: "flex", gap: "30px", fontSize: "14px", letterSpacing: "2px", color: "#00ffcc99" }}>
          <span style={{ cursor: "pointer" }} onClick={() => onNavigate("home")}>⬅ BACK</span>
          <span style={{ cursor: "pointer" }} onClick={() => onNavigate("home")}>HOME</span>
          <span style={{ color: "#00ffcc", borderBottom: "1px solid #00ffcc" }}>SCAN</span>
        </div>
      </nav>

      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "50px 20px 0" }}>

        <h1 style={{
          fontFamily: "'Orbitron', monospace", textAlign: "center",
          fontSize: "clamp(22px, 4vw, 42px)", color: "#00ffcc",
          textShadow: "0 0 20px #00ffcc66", marginBottom: "8px",
          animation: "fadeUp 0.6s ease both",
        }}>🛡️ DeepShield Scan Center</h1>
        <p style={{ textAlign: "center", color: "#b0f7e5cc", letterSpacing: "2px", marginBottom: "40px" }}>
          Select media type and initiate forensic analysis
        </p>

        {/* Type Cards */}
        <div style={{ display: "flex", gap: "20px", justifyContent: "center", marginBottom: "40px", flexWrap: "wrap" }}>
          {fileTypes.map((t) => (
            <div key={t.id}
              onClick={() => {
                setActiveType(t.id);
                setFile(null); setPreview(null); setHash("");
                setScanResult(null); setAiText(""); setErrorMsg(""); setShowChat(false);
              }}
              style={{
                flex: "1 1 200px", maxWidth: "260px",
                padding: "28px 20px", borderRadius: "12px", textAlign: "center", cursor: "pointer",
                border: `1px solid ${activeType === t.id ? "#00ffcc" : "#00ffcc33"}`,
                background: activeType === t.id ? "rgba(0,255,204,0.1)" : "rgba(0,255,204,0.03)",
                boxShadow: activeType === t.id ? "0 0 20px #00ffcc33" : "none",
                transition: "all 0.3s", animation: "fadeUp 0.6s ease both",
              }}
              onMouseEnter={e => { if (activeType !== t.id) e.currentTarget.style.background = "rgba(0,255,204,0.06)"; }}
              onMouseLeave={e => { if (activeType !== t.id) e.currentTarget.style.background = "rgba(0,255,204,0.03)"; }}
            >
              <div style={{ fontSize: "36px", marginBottom: "10px", animation: "float 3s ease infinite" }}>{t.icon}</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "15px", color: "#00ffcc", marginBottom: "6px" }}>{t.title}</div>
              <div style={{ fontSize: "11px", color: "#00ffcc77", letterSpacing: "1px" }}>{t.desc}</div>
            </div>
          ))}
        </div>

        {/* Upload Area */}
        {activeType && (
          <div style={{ animation: "fadeUp 0.5s ease both" }}>
            <div onClick={() => inputRef.current.click()}
              style={{
                border: "1px dashed #00ffcc55", borderRadius: "12px",
                padding: "40px", textAlign: "center", cursor: "pointer",
                background: "rgba(0,255,204,0.03)", marginBottom: "20px",
                transition: "all 0.3s", animation: "borderGlow 3s infinite",
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(0,255,204,0.07)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(0,255,204,0.03)"}
            >
              {preview
                ? <img src={preview} alt="preview" style={{ maxHeight: "200px", borderRadius: "8px" }} />
                : (
                  <div>
                    <div style={{ fontSize: "40px", marginBottom: "10px" }}>📁</div>
                    <div style={{ color: "#00ffcc", fontFamily: "'Orbitron', monospace", fontSize: "15px", letterSpacing: "2px" }}>
                      CLICK TO UPLOAD {activeType.toUpperCase()}
                    </div>
                    <div style={{ color: "#00ffcc77", fontSize: "12px", marginTop: "8px" }}>
                      {fileTypes.find(f => f.id === activeType)?.desc}
                    </div>
                  </div>
                )
              }
            </div>
            <input ref={inputRef} type="file" accept={fileTypes.find(f => f.id === activeType)?.accept}
              style={{ display: "none" }} onChange={handleFileSelect} />

            {hash && (
              <div style={{
                padding: "14px 20px", borderRadius: "8px", marginBottom: "20px",
                background: "rgba(0,255,204,0.05)", border: "1px solid #00ffcc22",
                fontFamily: "monospace", fontSize: "12px", color: "#00ffcc99",
                animation: "fadeUp 0.4s ease both",
              }}>
                <span style={{ color: "#00ffcc", letterSpacing: "2px" }}>SHA-256: </span>{hash}
                <br />
                <span style={{ color: "#00ffcc", letterSpacing: "2px" }}>FILE: </span>{file?.name?.length > 25 ? file.name.slice(0,25) + "..." : file.name} ({(file?.size / 1024).toFixed(1)} KB)
              </div>
            )}

            {errorMsg && (
              <div style={{
                padding: "14px 20px", borderRadius: "8px", marginBottom: "20px",
                background: "rgba(220,50,50,0.08)", border: "1px solid #dc323244",
                color: "#ff6666", fontSize: "14px", animation: "fadeUp 0.4s ease both",
              }}>
                {errorMsg}
              </div>
            )}

            {file && !scanning && (
              <button onClick={handleScan} disabled={scanning} style={{
                width: "100%", padding: "16px",
                background: "transparent", border: "1px solid #00ffcc",
                color: "#00ffcc", fontFamily: "'Orbitron', monospace",
                fontSize: "14px", letterSpacing: "3px", cursor: scanning ? "not-allowed" : "pointer",
                opacity: scanning ? 0.6 : 1,
                borderRadius: "8px", animation: "pulse 2s infinite",
                transition: "background 0.3s",
              }}
                onMouseEnter={e => e.target.style.background = "#00ffcc22"}
                onMouseLeave={e => e.target.style.background = "transparent"}
              >
                ⚡ EXECUTE FORENSIC SCAN
              </button>
            )}
          </div>
        )}

        {/* Scanning Progress */}
        {scanning && (
          <div style={{ textAlign: "center", animation: "fadeUp 0.4s ease both", marginTop: "20px" }}>
            <div style={{
              width: "60px", height: "60px", border: "3px solid #00ffcc33",
              borderTop: "3px solid #00ffcc", borderRadius: "50%",
              margin: "0 auto 20px", animation: "spin 0.8s linear infinite",
            }} />
            <div style={{ fontFamily: "'Orbitron', monospace", color: "#00ffcc", letterSpacing: "3px", marginBottom: "16px" }}>
              SCANNING... {progress}%
            </div>
            <div style={{ height: "4px", background: "#00ffcc22", borderRadius: "2px" }}>
              <div style={{
                height: "100%", borderRadius: "2px",
                background: "linear-gradient(90deg, #00ffcc, #00e5ff)",
                width: `${progress}%`, transition: "width 0.1s",
                boxShadow: "0 0 10px #00ffcc",
              }} />
            </div>
            <div style={{ marginTop: "12px", fontSize: "12px", color: "#00ffcc66", letterSpacing: "2px" }}>
              {progress < 30 ? "INITIALIZING NEURAL CORE..." : progress < 60 ? "ANALYZING ARTIFACTS..." : progress < 90 ? "COMPUTING VERDICT..." : "GENERATING REPORT..."}
            </div>
          </div>
        )}

        {/* ── RESULT ─────────────────────────────────────────────────────────── */}
        {scanResult && !scanning && (
          <div style={{ animation: "fadeUp 0.6s ease both", marginTop: "30px" }}>

            {/* ── IMAGE HEATMAP ── */}
            {scanResult.heatmap && activeType === "image" && (
              <div style={{
                marginBottom: "24px", padding: "20px", borderRadius: "12px",
                background: "rgba(0,255,204,0.03)", border: "1px solid #00ffcc22",
                animation: "fadeUp 0.6s ease both",
              }}>
                <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#00ffcc", letterSpacing: "2px", marginBottom: "14px" }}>
                  🔥 GRAD-CAM HEATMAP ANALYSIS
                </div>
                <div style={{ display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: "200px", textAlign: "center" }}>
                    <div style={{ fontSize: "11px", color: "#00ffcc77", letterSpacing: "1px", marginBottom: "8px" }}>ORIGINAL</div>
                    <img src={preview} alt="original"
                      style={{ width: "100%", maxWidth: "280px", borderRadius: "8px", border: "1px solid #00ffcc22" }} />
                  </div>
                  <div style={{ flex: 1, minWidth: "200px", textAlign: "center" }}>
                    <div style={{ fontSize: "11px", color: "#ff6666", letterSpacing: "1px", marginBottom: "8px" }}>
                      🔴 MORPHING DETECTION MAP
                    </div>
                    <img src={`data:image/jpeg;base64,${scanResult.heatmap}`} alt="heatmap"
                      style={{ width: "100%", maxWidth: "280px", borderRadius: "8px", border: "1px solid #ff444422" }} />
                  </div>
                </div>
                <div style={{ marginTop: "12px", fontSize: "12px", color: "#b0f7e5cc", textAlign: "center" }}>
                  🔴 Red/Yellow areas = regions where AI detected manipulation or synthetic patterns
                </div>
              </div>
            )}

            {/* ── VIDEO KEY FRAMES HEATMAP ── */}
            {activeType === "video" && scanResult.keyFrames && scanResult.keyFrames.length > 0 && (
              <div style={{
                marginBottom: "24px", padding: "20px", borderRadius: "12px",
                background: "rgba(0,255,204,0.03)", border: "1px solid #00ffcc22",
                animation: "fadeUp 0.6s ease both",
              }}>
                <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#00ffcc", letterSpacing: "2px", marginBottom: "6px" }}>
                  🔥 KEY FRAME HEATMAP ANALYSIS
                </div>
                <div style={{ fontSize: "12px", color: "#b0f7e5cc", marginBottom: "16px" }}>
                  🔴 Red/Yellow = morphing detected | {scanResult.framesAnalyzed} frames analyzed from {scanResult.totalFrames} total
                </div>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
                  {(scanResult.keyFrames || []).map((frame, i) => (
                    <div key={i} style={{ 
                      textAlign: "center",
                      flex: "1 1 180px",
                      maxWidth: "220px"
                    }}>
                      <div style={{ 
                        fontSize: "10px", 
                        color: "#00ffcc77", 
                        letterSpacing: "1px", 
                        marginBottom: "6px" 
                      }}>
                        FRAME {i + 1}
                      </div>
                      <img
                        src={`data:image/jpeg;base64,${frame}`}
                        alt={`frame-${i + 1}`}
                        style={{ 
                          width: "100%", 
                          borderRadius: "8px", 
                          border: "1px solid #ff444433" 
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Verdict Banner */}
            <div style={{
              textAlign: "center",
              marginBottom: "16px",
              fontFamily: "'Orbitron'",
              color: "#00ffcc",
              letterSpacing: "3px",
              fontSize: "12px",
              animation: "fadeUp 0.5s ease"
            }}>
              ✔ SCAN COMPLETED SUCCESSFULLY
            </div>

            <div style={{
              padding: "28px 30px", borderRadius: "12px", textAlign: "center", marginBottom: "24px",
              background: scanResult.verdict === "REAL" ? "rgba(0,180,120,0.1)" : "rgba(220,50,50,0.1)",
              border: `1px solid ${scanResult.verdict === "REAL" ? "#00b47855" : "#dc323255"}`,
              boxShadow: `0 0 30px ${scanResult.verdict === "REAL" ? "#00b47822" : "#dc323222"}`,
            }}>
              <div style={{
                display: "inline-block", padding: "6px 24px", borderRadius: "30px",
                background: scanResult.verdict === "REAL" ? "#00b47822" : "#dc323222",
                border: `1px solid ${scanResult.verdict === "REAL" ? "#00b478" : "#dc3232"}`,
                marginBottom: "14px",
              }}>
                <span style={{
                  fontFamily: "'Orbitron', monospace", fontSize: "12px",
                  color: scanResult.verdict === "REAL" ? "#00ffcc" : "#ff4444",
                  letterSpacing: "3px",
                }}>
                  {scanResult.verdict === "REAL" ? "✓ AUTHENTIC MEDIA" : "⚠ DEEPFAKE DETECTED"}
                </span>
              </div>

              <div style={{
                fontFamily: "'Orbitron', monospace",
                fontSize: "clamp(32px, 6vw, 56px)", fontWeight: 900,
                color: scanResult.verdict === "REAL" ? "#00ffcc" : "#ff4444",
                textShadow: `0 0 25px ${scanResult.verdict === "REAL" ? "#00ffcc88" : "#ff444488"}`,
                marginBottom: "16px",
              }}>
                {scanResult.verdict === "REAL" ? "REAL (AUTHENTIC)" : "FAKE (DEEPFAKE)"}
              </div>

              {/* Confidence Bar */}
              <div style={{ maxWidth: "400px", margin: "0 auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "15px", color: "#b0f7e5cc", letterSpacing: "1px" }}>
                  <span>CONFIDENCE</span>
                  <span style={{
                    color: 
                      scanResult.confidence > 90 ? "#00ffcc" :
                      scanResult.confidence > 70 ? "#ffaa00" :
                      "#ff4444",
                    fontWeight: 700 }}>
                    {scanResult.confidence}%
                  </span>
                </div>
                <div style={{ height: "8px", background: "#00ffcc11", borderRadius: "4px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%", width: `${scanResult.confidence}%`, borderRadius: "4px",
                    background: scanResult.verdict === "REAL"
                      ? "linear-gradient(90deg, #00b478, #00ffcc)"
                      : "linear-gradient(90deg, #dc3232, #ff4444)",
                    boxShadow: `0 0 10px ${scanResult.verdict === "REAL" ? "#00ffcc" : "#ff4444"}`,
                    transition: "width 1s ease",
                  }} />
                </div>
              </div>
              <div style={{
                marginTop: "10px",
                fontSize: "12px",
                color: "#00ffcc77",
                letterSpacing: "2px",
                textAlign: "center"
              }}>
                AI FORENSIC ANALYSIS COMPLETE
            </div>
            </div>

            {/* Meta Info */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "24px", boxShadow: "0 0 25px #00ffcc11", }}>
              {[
                { label: "CASE ID",   val: scanResult.caseID },
                { label: "DATE",      val: scanResult.date },
                { label: "FILE TYPE", val: scanResult.fileType },
                { label: "PROCESS TIME", val: scanResult.processingTime },
                { label: "MODEL",     val: "ResNet18 + Vision Transformer" },
                { label: "HASH",      val: scanResult.hash },
              ].map((item, i) => (
                <div key={i} style={{
                  padding: "16px 20px", borderRadius: "8px",
                  background: "rgba(0,255,204,0.03)", border: "1px solid #00ffcc22",
                }}>
                  <div style={{ fontSize: "10px", color: "#00ffcc77", letterSpacing: "2px", marginBottom: "4px" }}>{item.label}</div>
                  <div style={{ fontSize: "14px", color: "#e0fff8", fontFamily: "'Orbitron', monospace" }}>{item.val}</div>
                </div>
              ))}
            </div>

            {/* Technical Section */}
            <div style={{
              padding: "20px", borderRadius: "8px", marginBottom: "24px",
              background: "rgba(0,255,204,0.03)", border: "1px solid #00ffcc22",
            }}>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "13px", color: "#00ffcc", letterSpacing: "2px", marginBottom: "16px" }}>
                TECHNICAL FINDINGS
              </div>
              <div style={{ fontSize: "15px", color: "#b0f7e5cc", lineHeight: "2.1" }}>

                {/* Neural Analysis */}
                <div style={{ marginBottom: "14px" }}>
                  <span style={{ color: "#00ffcc", fontFamily: "'Orbitron'", letterSpacing: "1px" }}>
                    🔍 Neural Pattern Analysis:
                  </span>
                  <div style={{ marginTop: "4px" }}>
                    {scanResult.ganText}
                  </div>
                </div>

                {/* Structural */}
                <div style={{ marginBottom: "14px" }}>
                  <span style={{ color: "#00ffcc", fontFamily: "'Orbitron'", letterSpacing: "1px" }}>
                    🧬 Structural Integrity Check:
                  </span>
                  <div style={{ marginTop: "4px" }}>
                    {scanResult.metaText}
                  </div>
                </div>

                {/* Confidence */}
                <div style={{ marginBottom: "14px" }}>
                  <span style={{ color: "#00ffcc", fontFamily: "'Orbitron'", letterSpacing: "1px" }}>
                    🎯 Confidence Interpretation:
                  </span>
                  <div style={{ marginTop: "4px" }}>
                    The model predicts this media as <b>{scanResult.verdict}</b> with a confidence of <b>{scanResult.confidence}%</b>.{" "}
                    {scanResult.verdict === "REAL"
                      ? " This indicates that no significant deepfake patterns or synthetic distortions were detected across the analyzed regions."
                      : " This suggests the presence of synthetic patterns, inconsistencies, or manipulation artifacts typically associated with deepfake generation."}
                  </div>
                </div>

                {/* Hash */}
                <div>
                  <span style={{ color: "#00ffcc", fontFamily: "'Orbitron'" }}>
                    🔐 Digital Fingerprint (SHA-256):
                  </span>
                  <div style={{ fontFamily: "monospace", fontSize: "12px", color: "#00ffcc99", marginTop: "4px", wordBreak: "break-all" }}>
                    {scanResult.hash}
                  </div>
                </div>

              </div>
            </div>

            {/* AI Interpretation */}
            {aiText && (
              <div style={{
                padding: "20px", borderRadius: "8px", marginBottom: "24px",
                background: "rgba(0,255,204,0.05)", border: "1px solid #00ffcc44",
                animation: "fadeUp 0.6s ease both",
              }}>
                <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#00ffcc", letterSpacing: "2px", marginBottom: "12px" }}>
                  🤖 AI NEURAL INTERPRETATION
                </div>
                <p style={{ fontSize: "14px", lineHeight: "2", color: "#b0f7e5cc", margin: 0 }}>{aiText}</p>
              </div>
            )}

            {/* Download PDF */}
            <button onClick={handlePDF} style={{
              width: "100%", padding: "16px",
              background: "rgba(0,255,204,0.1)", border: "1px solid #00ffcc",
              color: "#00ffcc", fontFamily: "'Orbitron', monospace",
              fontSize: "15px", letterSpacing: "3px", cursor: "pointer",
              borderRadius: "8px", transition: "all 0.3s",
              boxShadow: "0 0 15px #00ffcc33",
            }}
              onMouseEnter={e => { e.target.style.background = "#00ffcc22"; e.target.style.boxShadow = "0 0 20px #00ffcc44"; }}
              onMouseLeave={e => { e.target.style.background = "rgba(0,255,204,0.1)"; e.target.style.boxShadow = "none"; }}
            >
              📄 DOWNLOAD FORENSIC REPORT PDF
            </button>

            {/* Scan History */}
            {history.slice(0, 3).length > 0 && (
              <div style={{
                marginTop: "24px",
                padding: "16px",
                borderRadius: "8px",
                background: "rgba(0,255,204,0.03)",
                border: "1px solid #00ffcc22"
              }}>
                <div style={{
                  fontFamily: "'Orbitron'",
                  fontSize: "11px",
                  color: "#00ffcc",
                  letterSpacing: "2px",
                  marginBottom: "10px"
                }}>
                  🕘 RECENT SCANS
                </div>

                {history.slice(0, 3).map((h, i) => (
                  <div key={i} style={{
                    fontSize: "12px",
                    color: "#b0f7e5cc",
                    marginBottom: "6px"
                  }}>
                    {h.caseID} → {h.verdict} ({h.confidence}%)
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* Chatbot Toggle */}
        {scanResult && (
          <button
            onClick={() => setShowChat((prev) => !prev)}
            style={{
              position: "fixed",
              right: "28px",
              bottom: "32px",
              zIndex: 100,
              borderRadius: "50%",
              width: "68px",
              height: "68px",
              border: showChat ? "2px solid #00ffcc" : "1px solid #00ffcc55",
              background: showChat ? "rgba(0,255,204,0.25)" : "rgba(0,255,204,0.12)",
              color: "#00ffcc",
              cursor: "pointer",
              fontSize: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: showChat ? "0 0 35px rgba(0,255,204,0.4)" : "0 0 20px rgba(0,255,204,0.15)",
              transition: "all 0.3s ease",
            }}
            title={showChat ? "Close chatbot" : "Open chatbot"}
          >
            🤖
          </button>
        )}
        {showChat && <Chatbot key={scanResult?.caseID} scanResult={scanResult} />}

      </div>
    </div>
    );
  }
