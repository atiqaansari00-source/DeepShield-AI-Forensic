import React, { useEffect, useMemo, useState } from "react";

const DEFAULT_SETTINGS = {
  masterSound: true,
  clickSound: true,
  scanCompleteSound: true,
  darkMode: true,
  accentColor: "#00ffcc",
  animations: true,
  aiInterpretation: true,
  autoOpenChatbot: false,
  responseLength: "Medium",
  maxHistoryLimit: 30,
  fastMode: false,
  reduceAnimations: false,
  userName: "DeepShield Operator",
};

const ACCENT_OPTIONS = [
  { label: "Neon Aqua", value: "#00ffcc" },
  { label: "Electric Purple", value: "#a259ff" },
  { label: "Cyber Orange", value: "#ff9f1c" },
  { label: "Matrix Green", value: "#3eff7a" },
];

const RESPONSE_OPTIONS = ["Short", "Medium", "Detailed"];
const HISTORY_LIMIT_OPTIONS = [10, 20, 30];

export default function Settings({ onNavigate }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("deepshieldSettings") || "null");
    if (stored && typeof stored === "object") {
      setSettings({ ...DEFAULT_SETTINGS, ...stored });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("deepshieldSettings", JSON.stringify(settings));
    if (settings.darkMode) {
      document.body.style.background = "radial-gradient(circle at top, rgba(0,255,204,0.12), #020914 35%)";
    } else {
      document.body.style.background = "#131a24";
    }
  }, [settings]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setToast(`${String(key).replace(/([A-Z])/g, " $1")} updated`);

    if (key === "maxHistoryLimit") {
      const history = JSON.parse(localStorage.getItem("history") || "[]");
      const trimmed = history.slice(0, value);
      localStorage.setItem("history", JSON.stringify(trimmed));
    }
  };

  const handleClearHistory = () => {
    const preserved = JSON.parse(localStorage.getItem("deepshieldSettings") || "null");
    localStorage.removeItem("history");
    if (preserved) localStorage.setItem("deepshieldSettings", JSON.stringify(preserved));
    setToast("History cleared");
  };

  const handleResetAllData = () => {
    localStorage.removeItem("history");
    localStorage.setItem("deepshieldSettings", JSON.stringify(DEFAULT_SETTINGS));
    setSettings(DEFAULT_SETTINGS);
    setToast("All data reset");
  };

  const handleLogout = () => {
    sessionStorage.removeItem("loggedIn");
    onNavigate("login");
  };

  const themeAccent = settings.accentColor;
  const accentStyle = useMemo(
    () => ({ boxShadow: `0 0 36px ${themeAccent}22`, borderColor: themeAccent }),
    [themeAccent]
  );

  const playTestSound = () => {
    if (!settings.masterSound) {
      setToast("Master sound is disabled");
      return;
    }
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 520;
      gain.gain.value = 0.14;
      oscillator.connect(gain);
      gain.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.16);
      setToast("Test sound played");
    } catch (error) {
      setToast("Unable to play sound in this browser");
    }
  };

  return (
    <div style={{ ...pageWrapper, background: settings.darkMode ? "#060d18" : "#0f172a" }}>
      <div style={pageHeader}>
        <div>
          <p style={subtitle}>Control your DeepShield experience</p>
          <h1 style={pageTitle}>⚙️ System Settings</h1>
        </div>
        <div style={headerActions}>
          <span style={pill}>Live save • localStorage</span>
          <button style={subtleButton} onClick={() => onNavigate?.("home")}>🏠 Home</button>
          <button style={logoutButton} onClick={handleLogout}>🚪 Logout</button>
        </div>
      </div>

      <div style={summaryCard(themeAccent)}>
        <div style={summaryItem}>
          <span style={summaryLabel}>Sound</span>
          <strong>{settings.masterSound ? "Enabled" : "Muted"}</strong>
        </div>
        <div style={summaryItem}>
          <span style={summaryLabel}>Theme</span>
          <strong>{ACCENT_OPTIONS.find((option) => option.value === settings.accentColor)?.label || "Neon Aqua"}</strong>
        </div>
        <div style={summaryItem}>
          <span style={summaryLabel}>AI Interpretation</span>
          <strong>{settings.aiInterpretation ? "Active" : "Disabled"}</strong>
        </div>
        <div style={summaryItem}>
          <span style={summaryLabel}>History Cap</span>
          <strong>{settings.maxHistoryLimit} entries</strong>
        </div>
      </div>

      <div style={grid}>
        <section style={{ ...card, ...accentStyle }}>
          <h2>🔊 Sound & Feedback</h2>
          <p style={sectionText}>Control audible events and feedback timing across DeepShield.</p>
          <Toggle label="Master Sound" value={settings.masterSound} onChange={(value) => updateSetting("masterSound", value)} />
          <Toggle label="Click Sound" value={settings.clickSound} onChange={(value) => updateSetting("clickSound", value)} />
          <Toggle label="Scan Complete Sound" value={settings.scanCompleteSound} onChange={(value) => updateSetting("scanCompleteSound", value)} />
          <button style={actionBtn} onClick={playTestSound}>🔊 Test Sound</button>
        </section>

        <section style={{ ...card, ...accentStyle }}>
          <h2>🎨 Appearance</h2>
          <p style={sectionText}>Set the visual tone for the interface with neon glass panels and motion controls.</p>
          <Toggle label="Dark Mode" value={settings.darkMode} onChange={(value) => updateSetting("darkMode", value)} />
          <div style={optionGroup}>
            <span style={optionLabel}>Accent Color</span>
            <div style={colorRow}>
              {ACCENT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  style={{
                    ...colorButton,
                    background: option.value,
                    border: settings.accentColor === option.value ? `2px solid ${option.value}` : "2px solid transparent",
                  }}
                  onClick={() => updateSetting("accentColor", option.value)}
                />
              ))}
            </div>
          </div>
          <Toggle label="Animations ON/OFF" value={settings.animations} onChange={(value) => updateSetting("animations", value)} />
        </section>

        <section style={{ ...card, ...accentStyle }}>
          <h2>🤖 AI Settings</h2>
          <p style={sectionText}>Personalize how AI interpretations appear and how much detail the assistant returns.</p>
          <Toggle label="AI Interpretation" value={settings.aiInterpretation} onChange={(value) => updateSetting("aiInterpretation", value)} />
          <Toggle label="Auto-open Chatbot" value={settings.autoOpenChatbot} onChange={(value) => updateSetting("autoOpenChatbot", value)} />
          <div style={optionGroup}>
            <span style={optionLabel}>Response Length</span>
            <select
              style={selectStyle}
              value={settings.responseLength}
              onChange={(event) => updateSetting("responseLength", event.target.value)}
            >
              {RESPONSE_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        </section>

        <section style={{ ...card, ...accentStyle }}>
          <h2>📂 Data & History</h2>
          <p style={sectionText}>Manage storage and retention for your scan history and analytics.</p>
          <div style={optionGroup}>
            <span style={optionLabel}>Max History Limit</span>
            <select
              style={selectStyle}
              value={settings.maxHistoryLimit}
              onChange={(event) => updateSetting("maxHistoryLimit", Number(event.target.value))}
            >
              {HISTORY_LIMIT_OPTIONS.map((limit) => (
                <option key={limit} value={limit}>{limit}</option>
              ))}
            </select>
          </div>
          <div style={buttonRow}>
            <button style={{ ...actionBtn, width: "48%" }} onClick={handleClearHistory}>🗑 Clear History</button>
            <button style={{ ...ghostBtn, width: "48%" }} onClick={handleResetAllData}>♻ Reset All Data</button>
          </div>
        </section>

        <section style={{ ...card, ...accentStyle }}>
          <h2>⚡ Performance</h2>
          <p style={sectionText}>Optimize DeepShield for speed, motion, or battery-friendly rendering.</p>
          <Toggle label="Fast Mode" value={settings.fastMode} onChange={(value) => updateSetting("fastMode", value)} />
          <Toggle label="Reduce Animations" value={settings.reduceAnimations} onChange={(value) => updateSetting("reduceAnimations", value)} />
        </section>

        <section style={{ ...card, ...accentStyle, gridColumn: "span 2" }}>
          <h2>📊 System Info</h2>
          <div style={infoGrid}>
            <InfoField label="App Version" value="v1.0" />
            <InfoField label="Model Used" value="ResNet + ViT" />
            <InfoField label="Storage" value="LocalStorage Active" />
            <InfoField label="Accent" value={ACCENT_OPTIONS.find((o) => o.value === settings.accentColor)?.label || settings.accentColor} />
          </div>
        </section>

        <section style={{ ...card, ...accentStyle, gridColumn: "span 2" }}>
          <h2>👤 Account</h2>
          <p style={sectionText}>Manage your session and keep your operator identity active.</p>
          <div style={accountRow}>
            <div>
              <span style={infoLabel}>User Name</span>
              <div style={infoValue}>{settings.userName}</div>
            </div>
            <button style={logoutButton} onClick={handleLogout}>🚪 Logout</button>
          </div>
        </section>
      </div>

      {toast && <div style={{ ...toastStyle, borderColor: themeAccent }}>{toast}</div>}
    </div>
  );
}

function Toggle({ label, value, onChange }) {
  return (
    <label style={toggleRow}>
      <div>
        <div style={toggleLabel}>{label}</div>
      </div>
      <button
        style={{
          ...toggleSwitch,
          background: value ? "#00ffcc" : "rgba(255,255,255,0.12)",
        }}
        onClick={() => onChange(!value)}
      >
        <span style={{ ...toggleThumb, transform: value ? "translateX(22px)" : "translateX(2px)" }} />
      </button>
    </label>
  );
}

function InfoField({ label, value }) {
  return (
    <div style={infoCard}>
      <span style={infoLabel}>{label}</span>
      <span style={infoValue}>{value}</span>
    </div>
  );
}

const pageWrapper = {
  minHeight: "100vh",
  color: "#e5fff7",
  padding: "28px 28px 42px",
  fontFamily: "Inter, system-ui, sans-serif",
  position: "relative",
  overflow: "hidden",
};

const pageHeader = {
  display: "flex",
  justifyContent: "space-between",
  gap: "16px",
  alignItems: "flex-start",
  marginBottom: "18px",
  flexWrap: "wrap",
};

const pageTitle = {
  margin: 0,
  fontSize: "2.3rem",
  letterSpacing: "0.03em",
  lineHeight: 1.05,
};

const subtitle = {
  margin: 0,
  color: "#a5fff0",
  opacity: 0.88,
  letterSpacing: "0.02em",
};

const headerActions = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  flexWrap: "wrap",
};

const pill = {
  padding: "10px 14px",
  background: "rgba(0, 255, 204, 0.08)",
  border: "1px solid rgba(0,255,204,0.18)",
  borderRadius: "999px",
  color: "#c0fff7",
  fontSize: "0.87rem",
};

const logoutButton = {
  border: "1px solid rgba(0,255,204,0.3)",
  background: "rgba(0, 255, 204, 0.08)",
  color: "#e8fff8",
  borderRadius: "14px",
  padding: "12px 18px",
  cursor: "pointer",
  fontWeight: 600,
};

const subtleButton = {
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.05)",
  color: "#e8fff8",
  borderRadius: "14px",
  padding: "12px 18px",
  cursor: "pointer",
};

const summaryCard = (accent) => ({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(160px, 1fr))",
  gap: "16px",
  padding: "20px",
  marginBottom: "24px",
  borderRadius: "22px",
  background: "rgba(3, 17, 29, 0.82)",
  border: `1px solid ${accent}22`,
  boxShadow: `0 24px 60px rgba(0, 255, 204, 0.08)`,
  backdropFilter: "blur(18px)",
});

const summaryItem = {
  padding: "18px",
  borderRadius: "18px",
  background: "rgba(0, 255, 204, 0.04)",
  border: "1px solid rgba(255,255,255,0.06)",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
};

const summaryLabel = {
  color: "#9ef7e9",
  fontSize: "0.8rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(280px, 1fr))",
  gap: "20px",
};

const card = {
  background: "linear-gradient(180deg, rgba(6, 14, 24, 0.96), rgba(8, 22, 36, 0.95))",
  backdropFilter: "blur(24px)",
  border: "1px solid rgba(0,255,204,0.18)",
  borderRadius: "28px",
  padding: "26px",
  boxShadow: "0 40px 90px rgba(0,0,0,0.22)",
  transition: "transform 220ms ease, border-color 220ms ease, background 220ms ease",
};

const sectionText = {
  color: "#b6fff0",
  opacity: 0.82,
  margin: "12px 0 22px",
  maxWidth: "520px",
};

const toggleRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "18px",
};

const toggleLabel = {
  fontSize: "0.98rem",
  fontWeight: 600,
};

const toggleSwitch = {
  width: "54px",
  height: "30px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.16)",
  position: "relative",
  padding: "3px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "flex-start",
  cursor: "pointer",
  transition: "background 180ms ease, transform 180ms ease",
  boxShadow: "inset 0 0 14px rgba(0,255,204,0.12)",
};

const toggleThumb = {
  width: "24px",
  height: "24px",
  borderRadius: "50%",
  background: "#00ffcc",
  boxShadow: "0 8px 18px rgba(0,255,204,0.24)",
  transition: "transform 180ms ease",
  display: "block",
};

const actionBtn = {
  marginTop: "14px",
  width: "100%",
  padding: "14px 16px",
  borderRadius: "18px",
  border: "1px solid rgba(0,255,204,0.24)",
  background: "linear-gradient(135deg, rgba(0,255,204,0.16), rgba(0,255,204,0.08))",
  color: "#e8fff8",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "0 14px 32px rgba(0,255,204,0.08)",
};

const ghostBtn = {
  marginTop: "14px",
  width: "100%",
  padding: "14px 16px",
  borderRadius: "18px",
  border: "1px dashed rgba(0,255,204,0.22)",
  background: "rgba(255,255,255,0.04)",
  color: "#d9fdf4",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "inset 0 0 18px rgba(0,255,204,0.05)",
};

const optionGroup = {
  display: "grid",
  gap: "12px",
  marginBottom: "18px",
};

const optionLabel = {
  display: "block",
  color: "#c8fff4",
  fontSize: "0.92rem",
  marginBottom: "10px",
};

const selectStyle = {
  width: "100%",
  borderRadius: "16px",
  border: "1px solid rgba(0,255,204,0.2)",
  background: "rgba(0,0,0,0.22)",
  color: "#e8fff8",
  padding: "12px 14px",
  outline: "none",
  boxShadow: "inset 0 0 14px rgba(0,255,204,0.06)",
};

const colorRow = {
  display: "flex",
  gap: "14px",
  flexWrap: "wrap",
};

const colorButton = {
  width: "48px",
  height: "48px",
  borderRadius: "16px",
  cursor: "pointer",
  transition: "transform 160ms ease, border-color 160ms ease",
  boxShadow: "0 0 18px rgba(0,255,204,0.12)",
};

const buttonRow = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "12px",
  marginTop: "14px",
};

const infoGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(160px, 1fr))",
  gap: "14px",
  marginTop: "18px",
};

const infoCard = {
  padding: "18px",
  borderRadius: "18px",
  background: "rgba(0,255,204,0.05)",
  border: "1px solid rgba(0,255,204,0.12)",
};

const infoLabel = {
  display: "block",
  color: "#84fff3",
  fontSize: "0.82rem",
  marginBottom: "8px",
};

const infoValue = {
  fontSize: "1rem",
  color: "#fff",
  fontWeight: 700,
};

const accountRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "18px",
  flexWrap: "wrap",
  marginTop: "18px",
};

const toastStyle = {
  position: "fixed",
  right: "24px",
  bottom: "24px",
  background: "rgba(2, 16, 28, 0.95)",
  border: "1px solid #00ffcc44",
  borderRadius: "18px",
  padding: "14px 18px",
  color: "#e5fff7",
  boxShadow: "0 18px 40px rgba(0, 255, 204, 0.16)",
  zIndex: 50,
  fontWeight: 600,
};