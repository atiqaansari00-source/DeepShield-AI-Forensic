import React, { useEffect, useRef, useState } from "react";

function Login({ onLogin }) {
  const canvasRef = useRef(null);
  const [text, setText] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);

  const initMessage = "Initializing Secure AI System...";

  // 🔊 EXISTING (UNCHANGED)
  const clickSound = useRef(new Audio("/click.mp3"));

  // 🔥 ADDED (ONLY FIX)
  const playClickSound = () => {
    clickSound.current.currentTime = 0;
    clickSound.current.volume = 0.9;
    clickSound.current.play().catch(() => {});
  };

  // 🔥 INPUT STYLE
  const inputStyle = {
    width: "100%",
    padding: "14px 18px",
    background: "linear-gradient(135deg, rgba(0,255,204,0.1), rgba(0,255,204,0.05))",
    border: "2px solid #00ffcc",
    color: "#00ffcc",
    outline: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontFamily: "monospace",
    boxShadow: "0 0 15px #00ffcc55, inset 0 0 10px rgba(0,255,204,0.1)",
    transition: "all 0.3s ease",
    boxSizing: "border-box",
  };

  const passwordInputStyle = {
    ...inputStyle,
    paddingRight: "46px",
  };

  // 🔥 BUTTON STYLE
  const buttonStyle = {
    width: "100%",
    padding: "16px",
    background: "linear-gradient(135deg, #00ffcc, #0099aa)",
    border: "none",
    color: "#000",
    fontSize: "16px",
    fontWeight: "bold",
    fontFamily: "monospace",
    borderRadius: "8px",
    cursor: "pointer",
    boxShadow: "0 0 20px #00ffcc77",
    transition: "all 0.3s ease",
    marginTop: "20px",
  };

  const disabledButtonStyle = {
    ...buttonStyle,
    background: "linear-gradient(135deg, #666, #444)",
    cursor: "not-allowed",
    boxShadow: "none",
  };

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setText(initMessage.slice(0, i));
      i++;
      if (i > initMessage.length) clearInterval(interval);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const letters = "01ABCDEF";
    const fontSize = 16;
    let columns = window.innerWidth / fontSize;
    let drops = Array(Math.floor(columns)).fill(1);

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      columns = canvas.width / fontSize;
      drops = Array(Math.floor(columns)).fill(1);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    function draw() {
      ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#00ffcc";
      ctx.font = fontSize + "px monospace";

      for (let i = 0; i < drops.length; i++) {
        const char = letters[Math.floor(Math.random() * letters.length)];
        ctx.fillText(char, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.95) drops[i] = 0;
        drops[i]++;
      }
    }

    const interval = setInterval(draw, 33);
    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  const handleLogin = () => {
    setError("");

    if (!username.trim()) {
      setError("⚠ User ID cannot be empty.");
      triggerShake();
      return;
    }
    if (!password.trim()) {
      setError("⚠ Password cannot be empty.");
      triggerShake();
      return;
    }

    setLoading(true);
    setStatusMsg("AUTHENTICATING...");

    fetch("http://localhost:5000/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username: username.trim(),
        password: password
      })
    })
      .then(res => res.json())
      .then(data => {
        setTimeout(() => {

          if (data.success) {
            setStatusMsg("ACCESS GRANTED ✅");
            playClickSound();

            setTimeout(() => {
              sessionStorage.setItem("loggedIn", "true");
              sessionStorage.setItem("user_id", data.user_id);
              sessionStorage.setItem("username", data.username);
              onLogin();
            }, 1200);

          } else {
            setStatusMsg("ACCESS DENIED ❌");
            setError("⚠ Invalid credentials. Access denied.");
            triggerShake();
            setPassword("");
            setLoading(false);
          }

        }, 1200);
      })
      .catch(() => {
        setTimeout(() => {
          setStatusMsg("SERVER ERROR ❌");
          setError("⚠ Server error. Try again.");
          triggerShake();
          setLoading(false);
        }, 1200);
      });
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  return (
    <div style={{ position: "relative", height: "100vh", overflow: "hidden" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }} />

      <div style={{
        position: "relative", zIndex: 1, height: "100%",
        display: "flex", flexDirection: "column",
        justifyContent: "center", alignItems: "center",
        color: "#00ffcc", fontFamily: "monospace",
      }}>

        <h1 style={{
          fontSize: "clamp(36px, 7vw, 80px)",
          marginBottom: "10px",
          textShadow: "0 0 20px #00ffcc88",
        }}>
          🛡️ DeepShield OS
        </h1>

        <p style={{
          marginBottom: "28px",
          color: "#00ffccaa",
          fontSize: "20px",
          letterSpacing: "1px",
          textShadow: "0 0 8px #00ffcc66"
        }}>
          {text}
        </p>

        <div style={{
          width: "clamp(320px, 85vw, 420px)",
          maxWidth: "420px",
          padding: "36px",
          border: `2px solid ${error ? "#ff4444" : "#00ffcc"}`,
          boxShadow: `0 0 38px ${error ? "#ff444477" : "#00ffcc66"}, inset 0 0 20px rgba(0,255,204,0.1)`,
          background: "linear-gradient(135deg, rgba(0,0,0,0.9), rgba(0,255,204,0.05))",
          textAlign: "center",
          borderRadius: "16px",
          animation: shake ? "shake 0.4s ease" : "none",
          backdropFilter: "blur(10px)",
        }}>

          <h2 style={{
            marginBottom: "30px",
            fontSize: "24px",
            textShadow: "0 0 15px #00ffcc",
            letterSpacing: "2px"
          }}>ACCESS TERMINAL</h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

            <input
              style={inputStyle}
              placeholder="👤 User ID"
              value={username}
              onChange={e => setUsername(e.target.value)}
              onKeyDown={handleKeyDown}
            />

            <div style={{ position: "relative", width: "100%" }}>
              <input
                style={passwordInputStyle}
                type={showPassword ? "text" : "password"}
                placeholder="🔒 Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  color: "#00ffcc",
                  cursor: "pointer",
                  fontSize: "22px",
                  padding: 0,
                  lineHeight: 1,
                }}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "🙈" : "🙉"}
              </button>
            </div>

          </div>

          {error && <div style={{
            color: "#ff6666",
            fontSize: "14px",
            marginTop: "15px",
            textShadow: "0 0 5px #ff6666",
            animation: "shake 0.4s ease"
          }}>{error}</div>}

          {/* 🔊 ONLY CHANGE HERE */}
          <button
            onClick={handleLogin}
            disabled={loading}
            style={loading ? disabledButtonStyle : buttonStyle}
          >
            ⚡ INITIATE ACCESS
          </button>

          {statusMsg && (
            <div style={{ marginTop: "10px", color: "#00ffcc" }}>
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;