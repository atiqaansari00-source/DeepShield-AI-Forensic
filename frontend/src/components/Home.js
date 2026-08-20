import React, { useState, useEffect, useRef } from "react";

const glowKeyframes = `
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Rajdhani:wght@300;400;600&display=swap');

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(30px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes pulse {
  0%, 100% { box-shadow: 0 0 10px #00ffcc44, 0 0 30px #00ffcc22; }
  50%       { box-shadow: 0 0 20px #00ffccaa, 0 0 60px #00ffcc44; }
}
@keyframes scanLine {
  0%   { top: -10%; }
  100% { top: 110%; }
}
@keyframes float {
  0%, 100% { transform: translateY(0px); }
  50%       { transform: translateY(-8px); }
}
@keyframes borderGlow {
  0%, 100% { border-color: #00ffcc55; }
  50%       { border-color: #00ffcccc; }
}
@keyframes shimmer {
  0%   { background-position: -200% center; }
  100% { background-position: 200% center; }
}
`;

const features = [
  {
    icon: "🖼",
    title: "Image Analysis",
    subtitle: "CNN-Powered Spatial Detection",
    desc: "Upload any JPEG, PNG or WEBP image. DeepShield scans pixel-level inconsistencies, GAN fingerprints, and synthetic artifacts using our deep learning ensemble model with Grad-CAM heatmap visualization.",
    tag: "JPEG · PNG · WEBP",
    delay: "0s",
  },
  {
    icon: "🎥",
    title: "Video Analysis",
    subtitle: "Frame-by-Frame Temporal Scan",
    desc: "Upload MP4, AVI or MOV video. DeepShield extracts key frames, analyzes each independently, and generates an averaged forensic verdict with heatmap frames showing detected manipulation regions.",
    tag: "MP4 · AVI · MOV",
    delay: "0.1s",
  },
];

const steps = [
  { num: "01", text: "Upload image or video file" },
  { num: "02", text: "AI ensemble model analyzes content" },
  { num: "03", text: "View verdict + Grad-CAM heatmap" },
  { num: "04", text: "Download PDF forensic report" },
];

const techStack = [
  { icon: "⚛️", name: "React.js", role: "Frontend UI" },
  { icon: "🐍", name: "Flask", role: "Backend API" },
  { icon: "🔥", name: "PyTorch", role: "AI Inference" },
  { icon: "🧠", name: "ResNet18", role: "CNN Model" },
  { icon: "🧩", name: "Vision Transformer", role: "Transformer Model" },
  { icon: "👁️", name: "OpenCV", role: "Image Processing" },
  { icon: "🧬", name: "Grad-CAM", role: "Explainability" },
  { icon: "💾", name: "MySQL", role: "User Database" },
  { icon: "🤖", name: "LLaMA 3", role: "AI Chatbot" },
  { icon: "⚡", name: "Real-Time AI", role: "Processing" },
];

export default function Home({ onNavigate }) {
  const [greeting, setGreeting]   = useState("");
  const [showStats, setShowStats] = useState(false);
  const [recentScans, setRecentScans] = useState([]);
  const canvasRef = useRef(null);
  const [statsData, setStatsData] = useState({
  total: 0,
  real: 0,
  fake: 0
});
const stats = [
  { value: statsData.total, label: "Total Scans" },
  { value: statsData.real, label: "Real Detected" },
  { value: statsData.fake, label: "Fake Detected" },
  { value: "< 5s", label: "Analysis Time" },
];

  const username = sessionStorage.getItem("username") || "User";
  const fullGreeting = `Welcome, ${username}`;
  useEffect(() => {
    let i = 0;
    const iv = setInterval(() => {
      setGreeting(fullGreeting.slice(0, i));
      i++;
      if (i > fullGreeting.length) clearInterval(iv);
    }, 55);
    setTimeout(() => setShowStats(true), 1200);

  fetch("http://localhost:5000/dashboard")
    .then(res => res.json())
    .then(data => {
      console.log("Dashboard data:", data);
      setRecentScans(data.recent || []);
      setStatsData({
        total: data.total_scans || 0,
        real: data.real || 0,
        fake: data.fake || 0
      });
    })
    .catch(err => {
      console.error("Dashboard fetch error:", err);
    });
  }, []);

  // Particle canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.5,
      dx: (Math.random() - 0.5) * 0.4,
      dy: (Math.random() - 0.5) * 0.4,
      alpha: Math.random() * 0.5 + 0.2,
    }));

    let raf;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,255,204,${p.alpha})`;
        ctx.fill();
        p.x += p.dx; p.y += p.dy;
        if (p.x < 0 || p.x > canvas.width)  p.dx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
      });
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx   = particles[i].x - particles[j].x;
          const dy   = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(0,255,204,${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #020c14 0%, #0a1628 50%, #020c14 100%)",
      color: "#e0fff8", fontFamily: "'Rajdhani', sans-serif",
      overflowX: "hidden", position: "relative",
    }}>
      <style>{glowKeyframes}</style>

      {/* Particle bg */}
      <canvas ref={canvasRef} style={{
        position: "fixed", top: 0, left: 0,
        width: "100%", height: "100%",
        pointerEvents: "none", zIndex: 0,
      }} />

      {/* Scan line */}
      <div style={{
        position: "fixed", left: 0, width: "100%", height: "2px",
        background: "linear-gradient(90deg, transparent, #00ffcc33, transparent)",
        animation: "scanLine 6s linear infinite",
        zIndex: 1, pointerEvents: "none",
      }} />

      {/* Navbar */}
      <nav style={{
        position: "relative", zIndex: 10,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "20px 40px", borderBottom: "1px solid #00ffcc22",
        background: "rgba(2,12,20,0.8)", backdropFilter: "blur(10px)",
      }}>
        <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "20px", color: "#00ffcc", fontWeight: 900, letterSpacing: "3px" }}>
          🛡️ DEEPSHIELD
        </div>
<div style={{ display: "flex", gap: "30px", fontSize: "14px", letterSpacing: "2px", color: "#00ffcc99" }}>
  <span style={{ color: "#00ffcc", borderBottom: "1px solid #00ffcc" }}>HOME</span>

  <span style={{ cursor: "pointer" }} onClick={() => onNavigate && onNavigate("scan")}>
    SCAN
  </span>

  {/* 👇 YE ADD KAR */}
  <span style={{ cursor: "pointer" }} onClick={() => onNavigate("history")}>
    HISTORY
  </span>

  <span style={{ cursor: "pointer" }} onClick={() => onNavigate("analytics")}>
    ANALYTICS
  </span>

  <span style={{ cursor: "pointer" }} onClick={() => onNavigate("settings")}>
    SETTINGS
  </span>
</div>
      </nav>

      {/* Hero */}
      <section style={{
        position: "relative", zIndex: 2,
        textAlign: "center", padding: "80px 20px 60px",
      }}>
        {/* CHANGE: removed "ResNet18 + MobileNetV2 Ensemble" from badge — only platform title kept */}
        <div style={{
          display: "inline-block", padding: "6px 20px",
          border: "1px solid #00ffcc44", borderRadius: "20px",
          fontSize: "12px", letterSpacing: "3px", color: "#00ffcc99",
          marginBottom: "30px", animation: "fadeUp 0.6s ease both",
        }}>
          AI FORENSIC PLATFORM v2.0
        </div>

        <h1 style={{
          fontFamily: "'Orbitron', monospace",
          fontSize: "clamp(28px, 5vw, 64px)", fontWeight: 900,
          margin: "0 0 10px",
          background: "linear-gradient(90deg, #00ffcc, #00e5ff, #00ffcc)",
          backgroundSize: "200% auto",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          animation: "shimmer 3s linear infinite, fadeUp 0.7s ease both",
        }}>
          {greeting}
          <span style={{ animation: "pulse 1s infinite", opacity: greeting.length < fullGreeting.length ? 1 : 0 }}>|</span>
        </h1>

        <p style={{
         fontSize: "clamp(14px, 2vw, 20px)", color: "#b0f7e5cc",
          letterSpacing: "2px", marginBottom: "40px",
          animation: "fadeUp 0.9s ease both",
        }}>
          Real-time Deepfake Detection &amp; Media Authenticity Verification
        </p>

        <button
          onClick={() => onNavigate && onNavigate("scan")}
          style={{
            padding: "14px 40px", background: "transparent",
            border: "1px solid #00ffcc", color: "#00ffcc",
            fontFamily: "'Orbitron', monospace", fontSize: "13px",
            letterSpacing: "3px", cursor: "pointer", borderRadius: "4px",
            animation: "pulse 2s infinite, fadeUp 1s ease both",
            transition: "background 0.3s",
          }}
          onMouseEnter={e => e.target.style.background = "#00ffcc22"}
          onMouseLeave={e => e.target.style.background = "transparent"}
        >
          INITIATE SCAN →
        </button>
      </section>

      {/* Stats */}
      {showStats && (
        <section style={{
          position: "relative", zIndex: 2,
          display: "flex", justifyContent: "center",
          margin: "0 40px 40px",
          border: "1px solid #00ffcc22", borderRadius: "8px",
          overflow: "hidden", background: "rgba(0,255,204,0.03)",
          animation: "fadeUp 0.6s ease both",
        }}>
          {stats.map((s, i) => (
            <div key={i} style={{
              flex: 1, textAlign: "center", padding: "24px 10px",
              borderRight: i < stats.length - 1 ? "1px solid #00ffcc22" : "none",
            }}>
              <div style={{
                fontFamily: "'Orbitron', monospace",
                fontSize: "clamp(18px, 3vw, 32px)",
                color: "#00ffcc", fontWeight: 700,
                textShadow: "0 0 15px #00ffcc66",
              }}>{s.value}</div>
              <div style={{ fontSize: "11px", color: "#00ffcc77", letterSpacing: "2px", marginTop: "4px" }}>{s.label}</div>
            </div>
          ))}
        </section>
      )}

      {/* AI LIVE MONITOR + HEALTH PANEL */}
      <section style={{
        position: "relative", zIndex: 2,
        maxWidth: "1100px", margin: "0 auto 40px",
        display: "grid", gap: "24px",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        padding: "0 20px",
      }}>
        <div style={{
          padding: "24px", borderRadius: "20px",
          border: "1px solid rgba(0,255,204,0.18)", background: "rgba(0,255,204,0.06)",
          boxShadow: "0 18px 50px rgba(0,255,204,0.08)",
          animation: "fadeUp 0.8s ease both",
          minHeight: "280px",
          position: "relative",
          overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", inset: 0,
            background: "radial-gradient(circle at top left, rgba(0,255,204,0.16), transparent 32%), radial-gradient(circle at bottom right, rgba(0,255,204,0.08), transparent 22%)",
            pointerEvents: "none"
          }} />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
              <div>
                <div style={{ fontSize: "12px", letterSpacing: "3px", color: "#8bf1e9" }}>AI LIVE MONITOR</div>
                <div style={{ marginTop: "10px", fontSize: "18px", fontFamily: "'Orbitron', monospace", color: "#e8fff9" }}>AI Monitoring Active</div>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", padding: "8px 14px", borderRadius: "999px", background: "rgba(0,255,204,0.12)", border: "1px solid rgba(0,255,204,0.2)" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ff4d4d", boxShadow: "0 0 12px rgba(255,77,77,0.6)" }} />
                <span style={{ fontSize: "12px", letterSpacing: "2px", color: "#b8fff2" }}>LIVE</span>
              </div>
            </div>

            <div style={{
              border: "1px solid rgba(0,255,204,0.16)", borderRadius: "18px",
              padding: "18px", background: "rgba(0,0,0,0.28)",
              display: "grid", gap: "18px"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#b8fff2", fontSize: "13px" }}>
                <span>Last Scan Verdict</span>
                <span style={{ color: "#00ffcc" }}>{recentScans[0]?.verdict || "No scans yet"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#b8fff2", fontSize: "13px" }}>
                <span>Last Scan Confidence</span>
                <span style={{ color: "#00ffcc" }}>{recentScans[0]? `${recentScans[0].confidence}%` : "--"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#b8fff2", fontSize: "13px" }}>
                <span>Threat Level</span>
                <span style={{ color: recentScans[0]?.verdict?.toUpperCase() === "FAKE" ? "#ff8a8a" : "#7cffc4" }}>
                {recentScans[0] ? (recentScans[0].verdict?.toUpperCase() === "FAKE" ? "HIGH" : "LOW")
                : "N/A"}
                </span>
              </div>
            </div>

            <div style={{ marginTop: "18px", position: "relative", height: "110px" }}>
              <div style={{
                position: "absolute", inset: 0,
                borderRadius: "999px",
                background: "radial-gradient(circle at center, rgba(0,255,204,0.12), transparent 45%)",
                opacity: 0.7
              }} />
              <div style={{
                position: "relative", zIndex: 1,
                height: "100%", display: "flex", alignItems: "center", justifyContent: "center"
              }}>
                <div style={{
                  width: "120px", height: "120px", borderRadius: "50%",
                  border: "10px solid rgba(0,255,204,0.15)",
                  display: "grid", placeItems: "center",
                  boxShadow: "0 0 40px rgba(0,255,204,0.2)"
                }}>
                  <div style={{
                    width: "96px", height: "96px", borderRadius: "50%",
                    border: `10px solid ${recentScans[0]?.confidence && recentScans[0].confidence >= 70 ? "#7cffc4" : "#ff8a8a"}`,
                    display: "grid", placeItems: "center",
                    color: "#e8fff9", fontFamily: "'Orbitron', monospace", fontSize: "18px"
                  }}>
                    {recentScans[0]?.confidence ? `${recentScans[0].confidence}%` : "--"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{
          padding: "24px", borderRadius: "20px",
          border: "1px solid rgba(0,255,204,0.18)", background: "rgba(0,255,204,0.06)",
          boxShadow: "0 18px 50px rgba(0,255,204,0.08)",
          animation: "fadeUp 0.8s ease both",
          minHeight: "280px",
          display: "grid", gap: "20px"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: "12px", letterSpacing: "3px", color: "#8bf1e9" }}>AI HEALTH STATUS</div>
              <div style={{ marginTop: "8px", fontSize: "20px", fontFamily: "'Orbitron', monospace", color: "#e8fff9" }}>System status panel</div>
            </div>
            <div style={{ padding: "8px 14px", borderRadius: "999px", background: "rgba(0,255,204,0.12)", color: "#7cffc4", fontSize: "12px", border: "1px solid rgba(0,255,204,0.22)" }}>
              ONLINE
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div style={{ padding: "18px", borderRadius: "16px", background: "rgba(0,0,0,0.24)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>MODEL LOADED</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "18px", color: "#00ffcc" }}>✔</div>
            </div>
            <div style={{ padding: "18px", borderRadius: "16px", background: "rgba(0,0,0,0.24)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>GPU/CPU STATUS</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "18px", color: "#00ffcc" }}>GPU Ready</div>
            </div>
            <div style={{ padding: "18px", borderRadius: "16px", background: "rgba(0,0,0,0.24)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>AVG PROCESSING TIME</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "18px", color: "#00ffcc" }}>&lt; 5s</div>
            </div>
            <div style={{ padding: "18px", borderRadius: "16px", background: "rgba(0,0,0,0.24)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>SYSTEM STATUS</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "18px", color: "#00ffcc" }}>Stable</div>
            </div>
          </div>
        </div>
      </section>

      {/* AI INTELLIGENCE FEED */}
      <section style={{
        position: "relative", zIndex: 2,
        maxWidth: "1100px", margin: "0 auto 60px",
        padding: "24px 20px",
        display: "grid", gap: "24px",
      }}>
        <div style={{
          padding: "28px", borderRadius: "22px",
          border: "1px solid rgba(0,255,204,0.18)", background: "rgba(0,255,204,0.05)",
          boxShadow: "0 18px 50px rgba(0,255,204,0.08)",
          animation: "fadeUp 0.8s ease both"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "16px", marginBottom: "20px" }}>
            <div>
              <div style={{ fontSize: "12px", letterSpacing: "3px", color: "#8bf1e9" }}>AI INTELLIGENCE FEED</div>
              <div style={{ marginTop: "8px", fontSize: "22px", fontFamily: "'Orbitron', monospace", color: "#e8fff9" }}>Latest system insights</div>
            </div>
            <div style={{ padding: "10px 18px", borderRadius: "999px", background: "rgba(0,255,204,0.12)", color: "#b8fff2", fontSize: "12px", border: "1px solid rgba(0,255,204,0.22)" }}>
              Updated in real time
            </div>
          </div>

          <div style={{ display: "grid", gap: "16px", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            <div style={{ padding: "18px", borderRadius: "18px", background: "rgba(0,0,0,0.22)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>LATEST VERDICT</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "20px", color: "#00ffcc" }}>{recentScans[0]?.verdict || "Idle"}</div>
            </div>
            <div style={{ padding: "18px", borderRadius: "18px", background: "rgba(0,0,0,0.22)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>ALERT INDEX</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "20px", color: recentScans[0]?.verdict?.toUpperCase() === "FAKE" ? "#ff8a8a" : "#7cffc4" }}>{recentScans[0] ? (recentScans[0].verdict?.toUpperCase() === "FAKE" ? "HIGH" : "LOW") : "N/A"}</div>
            </div>
            <div style={{ padding: "18px", borderRadius: "18px", background: "rgba(0,0,0,0.22)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>CONFIDENCE TREND</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "20px", color: "#00ffcc" }}>{recentScans[0]?.confidence ? `${recentScans[0].confidence}%` : "--"}</div>
            </div>
            <div style={{ padding: "18px", borderRadius: "18px", background: "rgba(0,0,0,0.22)", border: "1px solid rgba(0,255,204,0.12)" }}>
              <div style={{ fontSize: "12px", color: "#8bf1e9", letterSpacing: "2px", marginBottom: "10px" }}>LAST UPDATE</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "20px", color: "#00ffcc" }}>{recentScans[0]?.date ? new Date(recentScans[0].date).toLocaleTimeString() : "--:--"}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section style={{
        position: "relative", zIndex: 2,
        padding: "0 40px 80px",
        maxWidth: "1200px", margin: "0 auto",
      }}>
        <h2 style={{
          fontFamily: "'Orbitron', monospace", textAlign: "center",
          fontSize: "14px", letterSpacing: "4px", color: "#00ffcc77", marginBottom: "40px",
        }}>DETECTION MODULES</h2>

        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", justifyContent: "center" }}>
          {features.map((f, i) => (
            <div key={i} style={{
              flex: "1 1 280px", maxWidth: "360px", padding: "32px",
              background: "rgba(0,255,204,0.03)", border: "1px solid #00ffcc33",
              borderRadius: "12px",
              animation: `fadeUp 0.8s ease ${f.delay} both, borderGlow 3s ease ${f.delay} infinite`,
              transition: "transform 0.3s, background 0.3s",
            }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-6px)"; e.currentTarget.style.background = "rgba(0,255,204,0.07)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.background = "rgba(0,255,204,0.03)"; }}
            >
              <div style={{ fontSize: "36px", marginBottom: "16px", animation: `float 3s ease ${f.delay} infinite` }}>{f.icon}</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "16px", color: "#00ffcc", marginBottom: "4px" }}>{f.title}</div>
              <div style={{ fontSize: "11px", color: "#00ffcc77", letterSpacing: "2px", marginBottom: "16px" }}>{f.subtitle}</div>
              <p style={{ fontSize: "14px", lineHeight: "1.7", color: "#b0f7e5cc", marginBottom: "20px" }}>{f.desc}</p>
              <div style={{
                display: "inline-block", padding: "4px 12px",
                border: "1px solid #00ffcc44", borderRadius: "20px",
                fontSize: "11px", color: "#00ffcc99", letterSpacing: "1px",
              }}>{f.tag}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section style={{
        position: "relative", zIndex: 2,
        padding: "0 40px 80px",
        maxWidth: "900px", margin: "0 auto",
      }}>
        <h2 style={{
          fontFamily: "'Orbitron', monospace", textAlign: "center",
          fontSize: "14px", letterSpacing: "4px", color: "#00ffcc77", marginBottom: "40px",
        }}>⚙ HOW IT WORKS</h2>

        <div style={{ display: "flex", gap: "0", position: "relative" }}>
          <div style={{
            position: "absolute", top: "28px", left: "10%", right: "10%", height: "1px",
            background: "linear-gradient(90deg, transparent, #00ffcc44, transparent)",
          }} />
          {steps.map((s, i) => (
            <div key={i} style={{
              flex: 1, textAlign: "center", padding: "0 10px",
              animation: `fadeUp 0.8s ease ${i * 0.1}s both`,
            }}>
              <div style={{
                width: "56px", height: "56px", borderRadius: "50%",
                border: "1px solid #00ffcc66",
                display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 16px",
                fontFamily: "'Orbitron', monospace", fontSize: "14px", color: "#00ffcc",
                background: "rgba(0,255,204,0.05)", animation: "pulse 3s infinite",
              }}>{s.num}</div>
              <p style={{ fontSize: "13px", color: "#b0f7e5cc", lineHeight: "1.5" }}>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tech Stack */}
      <section style={{
        position: "relative", zIndex: 2,
        padding: "0 40px 80px",
        maxWidth: "900px", margin: "0 auto",
      }}>
        <h2 style={{
          fontFamily: "'Orbitron', monospace", textAlign: "center",
          fontSize: "14px", letterSpacing: "4px", color: "#00ffcc77", marginBottom: "30px",
        }}>🔧 TECHNOLOGY STACK</h2>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
          {techStack.map((t, i) => (
            <div key={i} style={{
              padding: "12px 20px", borderRadius: "8px",
              border: "1px solid #00ffcc22", background: "rgba(0,255,204,0.03)",
              textAlign: "center", minWidth: "100px",
              animation: `fadeUp 0.6s ease ${i * 0.05}s both`,
            }}>
              <div style={{ fontSize: "24px", marginBottom: "6px" }}>{t.icon}</div>
              <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "11px", color: "#00ffcc" }}>{t.name}</div>
              <div style={{ fontSize: "10px", color: "#00ffcc55", marginTop: "2px" }}>{t.role}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        position: "relative", zIndex: 2,
        textAlign: "center", padding: "24px",
        borderTop: "1px solid #00ffcc11",
        fontSize: "11px", color: "#00ffcc44", letterSpacing: "2px",
      }}>
        DEEPSHIELD AI © 2026 · BCA Final Year Project · Atiqa Raees Ahmed Nawase
      </footer>
    </div>
  );
}