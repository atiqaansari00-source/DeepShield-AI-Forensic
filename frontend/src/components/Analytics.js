import React, { useEffect, useMemo, useState } from "react";

const accent = "#00ffcc";
const danger = "#ff4d4d";
const muted = "#b0f7e5cc";
const background = "#020c14";

const panel = {
  background: "rgba(1, 10, 20, 0.95)",
  border: "1px solid rgba(0,255,204,0.18)",
  borderRadius: "18px",
  padding: "24px",
  boxShadow: "0 0 30px rgba(0,255,204,0.12)",
};

const inputStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "12px",
  border: "1px solid rgba(0,255,204,0.2)",
  background: "rgba(0,255,204,0.03)",
  color: accent,
  outline: "none",
  fontFamily: "'Rajdhani', sans-serif",
};

const buttonStyle = {
  borderRadius: "999px",
  border: "1px solid rgba(0,255,204,0.22)",
  background: "rgba(0,255,204,0.1)",
  color: accent,
  padding: "12px 18px",
  cursor: "pointer",
  fontFamily: "'Orbitron', monospace",
  letterSpacing: "1px",
  fontSize: "12px",
};

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function buildCsv(rows) {
  const header = ["Case ID", "Type", "Verdict", "Confidence", "Date", "Hash", "Stamp"].join(",");
  const body = rows.map((row) => [
    row.caseID,
    row.fileType,
    row.verdict,
    `${row.confidence}%`,
    row.date,
    row.hash || "",
    row.stamp || "",
  ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","));
  return [header, ...body].join("\n");
}

export default function Analytics({ onNavigate }) {
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState({ verdict: "all", fileType: "all", search: "" });
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const loadHistory = () => {
    const stored = JSON.parse(localStorage.getItem("history") || "[]");
    setHistory(Array.isArray(stored) ? stored : []);
    setLastUpdated(new Date());
  };

  useEffect(() => {
    loadHistory();

    const handleStorage = (event) => {
      if (event.key === "history") {
        loadHistory();
      }
    };

    window.addEventListener("storage", handleStorage);
    const intervalId = window.setInterval(() => {
      if (autoRefresh) loadHistory();
    }, 2500);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.clearInterval(intervalId);
    };
  }, [autoRefresh]);

  const filteredHistory = useMemo(() => {
    return history
      .filter((item) => {
        if (filter.verdict !== "all" && item.verdict !== filter.verdict) return false;
        if (filter.fileType !== "all" && item.fileType !== filter.fileType) return false;
        if (filter.search.trim()) {
          const term = filter.search.trim().toLowerCase();
          return [item.caseID, item.fileType, item.verdict, item.date, item.hash, item.stamp]
            .some((value) => String(value || "").toLowerCase().includes(term));
        }
        return true;
      })
      .slice(0, 50);
  }, [history, filter]);

  const totals = useMemo(() => {
    const total = history.length;
    const real = history.filter((item) => item.verdict === "REAL").length;
    const fake = history.filter((item) => item.verdict === "FAKE").length;
    const image = history.filter((item) => item.fileType === "Image").length;
    const video = history.filter((item) => item.fileType === "Video").length;
    const confidence = total > 0
      ? Math.round(history.reduce((sum, item) => sum + (Number(item.confidence) || 0), 0) / total)
      : 0;
    const last24 = history.filter((item) => {
      const itemDate = parseDate(item.date);
      return (new Date() - itemDate) / (1000 * 60 * 60) <= 24;
    }).length;
    const latest = history.length > 0 ? history[0] : null;
    return { total, real, fake, image, video, confidence, last24, latest };
  }, [history]);

  const trendData = useMemo(() => {
    const days = 7;
    const now = new Date();
    const points = Array.from({ length: days }, (_, index) => {
      const date = new Date(now);
      date.setDate(now.getDate() - (days - 1 - index));
      return {
        label: date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }),
        value: 0,
      };
    });

    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);

    history.forEach((item) => {
      const itemDate = parseDate(item.date);
      const dayDiff = Math.floor((midnight - new Date(itemDate).setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24));
      if (dayDiff >= 0 && dayDiff < days) {
        points[days - 1 - dayDiff].value += 1;
      }
    });

    return points;
  }, [history]);

  const totalScans = Math.max(totals.total, 1);
  const realPct = Math.round((totals.real / totalScans) * 100);
  const fakePct = Math.round((totals.fake / totalScans) * 100);
  const chartRadius = 80;
  const circumference = 2 * Math.PI * chartRadius;
  const realStroke = circumference * (realPct / 100);
  const fakeStroke = circumference * (fakePct / 100);

  const exportCsv = () => {
    const csv = buildCsv(history);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `deepshield-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const clearHistory = () => {
    localStorage.removeItem("history");
    setHistory([]);
  };

  const latest = totals.latest;

  return (
    <div style={{ minHeight: "100vh", background, color: accent, padding: "28px 32px 48px", fontFamily: "'Rajdhani', sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "18px", flexWrap: "wrap", marginBottom: "28px" }}>
        <div style={{ maxWidth: "760px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", marginBottom: "16px", color: muted, letterSpacing: "2px", fontSize: "12px", textTransform: "uppercase" }}>
            <span>Live Analytics</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: autoRefresh ? "#4ade80" : "#ffb703", boxShadow: autoRefresh ? "0 0 10px rgba(0,255,204,0.4)" : "0 0 10px rgba(255,183,3,0.25)" }} />
              {autoRefresh ? "Auto-refresh" : "Paused"}
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: "clamp(32px, 4vw, 48px)", lineHeight: 1.05, letterSpacing: "-0.03em" }}>
            DeepShield Forensic Intelligence
          </h1>
          <p style={{ marginTop: "16px", maxWidth: "700px", color: muted, lineHeight: 1.8, fontSize: "15px" }}>
            Real-time scan analytics for all processed media. Explore verdict distribution, confidence trends, file-type breakdown, and recent evidence from user sessions. The page updates live whenever new scans are added.
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
          <button onClick={onNavigate ? () => onNavigate("home") : undefined} style={{ ...buttonStyle, padding: "14px 22px" }}>
            ← Home
          </button>
          <button onClick={exportCsv} style={{ ...buttonStyle, padding: "14px 22px" }}>
            Export CSV
          </button>
          <button onClick={() => setAutoRefresh((prev) => !prev)} style={{ ...buttonStyle, padding: "14px 22px" }}>
            {autoRefresh ? "Pause Live" : "Resume Live"}
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "18px", marginBottom: "24px" }}>
        <div style={panel}>
          <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted, marginBottom: "14px" }}>TOTAL SCANS</div>
          <div style={{ fontSize: "42px", fontWeight: 800 }}>{totals.total}</div>
          <div style={{ marginTop: "12px", color: muted, fontSize: "13px" }}>Records loaded from scan history.</div>
        </div>

        <div style={panel}>
          <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted, marginBottom: "14px" }}>REAL / FAKE MIX</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <div>
              <div style={{ fontSize: "34px", fontWeight: 800 }}>{realPct}%</div>
              <div style={{ color: accent, marginTop: "8px", fontSize: "13px" }}>REAL</div>
            </div>
            <div>
              <div style={{ fontSize: "34px", fontWeight: 800 }}>{fakePct}%</div>
              <div style={{ color: danger, marginTop: "8px", fontSize: "13px" }}>FAKE</div>
            </div>
          </div>
        </div>

        <div style={panel}>
          <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted, marginBottom: "14px" }}>AVG CONFIDENCE</div>
          <div style={{ fontSize: "42px", fontWeight: 800 }}>{totals.confidence}%</div>
          <div style={{ marginTop: "12px", color: muted, fontSize: "13px" }}>Average model certainty across scans.</div>
        </div>

        <div style={panel}>
          <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted, marginBottom: "14px" }}>LAST 24H SCANS</div>
          <div style={{ fontSize: "42px", fontWeight: 800 }}>{totals.last24}</div>
          <div style={{ marginTop: "12px", color: muted, fontSize: "13px" }}>Live scan volume in the last day.</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "18px", marginBottom: "24px" }}>
        <section style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
            <div>
              <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted }}>VERDICT RATIO</div>
              <h2 style={{ margin: "8px 0 0", fontSize: "24px" }}>Real vs Fake</h2>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "24px", flexWrap: "wrap" }}>
            <div style={{ position: "relative", width: "200px", height: "200px" }}>
              <svg viewBox="0 0 200 200" width="200" height="200" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="100" cy="100" r={chartRadius} fill="none" stroke="rgba(0,255,204,0.08)" strokeWidth="16" />
                <circle
                  cx="100"
                  cy="100"
                  r={chartRadius}
                  fill="none"
                  stroke={accent}
                  strokeWidth="16"
                  strokeDasharray={`${realStroke} ${circumference - realStroke}`}
                  strokeLinecap="round"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={chartRadius}
                  fill="none"
                  stroke={danger}
                  strokeWidth="16"
                  strokeDasharray={`${fakeStroke} ${circumference - fakeStroke}`}
                  strokeDashoffset={-realStroke}
                  strokeLinecap="round"
                />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#ffffff" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "20px", fontWeight: 700 }}>{totals.total}</div>
                  <div style={{ fontSize: "11px", color: muted, marginTop: "4px" }}>Scans</div>
                </div>
              </div>
            </div>

            <div style={{ flex: 1, minWidth: "180px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ color: accent, fontSize: "13px", letterSpacing: "1px" }}>REAL</span>
                <span style={{ fontWeight: 700 }}>{totals.real}</span>
              </div>
              <div style={{ height: "10px", borderRadius: "999px", overflow: "hidden", background: "rgba(0,255,204,0.12)", marginBottom: "18px" }}>
                <div style={{ width: `${realPct}%`, height: "100%", background: accent }} />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ color: danger, fontSize: "13px", letterSpacing: "1px" }}>FAKE</span>
                <span style={{ fontWeight: 700 }}>{totals.fake}</span>
              </div>
              <div style={{ height: "10px", borderRadius: "999px", overflow: "hidden", background: "rgba(255,77,77,0.12)" }}>
                <div style={{ width: `${fakePct}%`, height: "100%", background: danger }} />
              </div>
            </div>
          </div>
        </section>

        <section style={panel}>
          <div style={{ marginBottom: "18px" }}>
            <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted }}>TREND</div>
            <h2 style={{ margin: "8px 0 0", fontSize: "24px" }}>Weekly Scan Velocity</h2>
          </div>

          <div style={{ overflowX: "auto" }}>
            <svg viewBox="0 0 340 180" width="100%" height="180">
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={accent} />
                  <stop offset="100%" stopColor="#4b74ff" />
                </linearGradient>
              </defs>
              <path
                d={trendData.map((point, index) => {
                  const x = 20 + (index * 48);
                  const peak = Math.max(...trendData.map((p) => p.value), 1);
                  const y = 160 - ((point.value / peak) * 120);
                  return `${index === 0 ? "M" : "L"} ${x} ${y}`;
                }).join(" ")}
                fill="none"
                stroke="url(#trendGradient)"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {trendData.map((point, index) => {
                const x = 20 + (index * 48);
                const peak = Math.max(...trendData.map((p) => p.value), 1);
                const y = 160 - ((point.value / peak) * 120);
                return (
                  <g key={index}>
                    <circle cx={x} cy={y} r="5" fill={accent} stroke="#071018" strokeWidth="2" />
                    <text x={x} y={176} textAnchor="middle" fill={muted} fontSize="11px">{point.label.split(" ")[0]}</text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div style={{ marginTop: "20px", display: "grid", gap: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: muted }}>Image scans</span>
              <strong>{totals.image}</strong>
            </div>
            <div style={{ height: "10px", borderRadius: "999px", overflow: "hidden", background: "rgba(0,255,204,0.08)" }}>
              <div style={{ width: `${Math.round((totals.image / totalScans) * 100)}%`, height: "100%", background: accent }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: muted }}>Video scans</span>
              <strong>{totals.video}</strong>
            </div>
            <div style={{ height: "10px", borderRadius: "999px", overflow: "hidden", background: "rgba(255,77,77,0.08)" }}>
              <div style={{ width: `${Math.round((totals.video / totalScans) * 100)}%`, height: "100%", background: danger }} />
            </div>
          </div>
        </section>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.1fr", gap: "18px", marginBottom: "24px" }}>
        <section style={panel}>
          <div style={{ marginBottom: "18px" }}>
            <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted }}>LATEST SCAN</div>
            <h2 style={{ margin: "8px 0 0", fontSize: "24px" }}>Snapshot</h2>
          </div>
          {latest ? (
            <div style={{ display: "grid", gap: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <div style={{ minWidth: "120px" }}>
                  <div style={{ color: muted, fontSize: "12px", marginBottom: "6px" }}>Case ID</div>
                  <div style={{ fontFamily: "'Orbitron', monospace", fontSize: "16px" }}>{latest.caseID}</div>
                </div>
                <div style={{ minWidth: "120px" }}>
                  <div style={{ color: muted, fontSize: "12px", marginBottom: "6px" }}>Verdict</div>
                  <div style={{ fontSize: "16px", color: latest.verdict === "FAKE" ? danger : accent }}>{latest.verdict}</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <div style={{ minWidth: "120px" }}>
                  <div style={{ color: muted, fontSize: "12px", marginBottom: "6px" }}>Confidence</div>
                  <div style={{ fontSize: "16px" }}>{latest.confidence}%</div>
                </div>
                <div style={{ minWidth: "120px" }}>
                  <div style={{ color: muted, fontSize: "12px", marginBottom: "6px" }}>Media Type</div>
                  <div style={{ fontSize: "16px" }}>{latest.fileType || "Unknown"}</div>
                </div>
              </div>
              <div>
                <div style={{ color: muted, fontSize: "12px", marginBottom: "6px" }}>Date</div>
                <div style={{ fontSize: "15px" }}>{latest.date || "Unknown"}</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginTop: "12px" }}>
                <button onClick={loadHistory} style={buttonStyle}>Refresh Now</button>
                <button onClick={clearHistory} style={{ ...buttonStyle, background: "rgba(255,77,77,0.12)", borderColor: "rgba(255,77,77,0.22)", color: danger }}>
                  Clear History
                </button>
              </div>
            </div>
          ) : (
            <div style={{ color: muted }}>No scan history available yet.</div>
          )}
        </section>

        <section style={panel}>
          <div style={{ marginBottom: "18px" }}>
            <div style={{ fontSize: "12px", letterSpacing: "2px", color: muted }}>RECENT ACTIVITY</div>
            <h2 style={{ margin: "8px 0 0", fontSize: "24px" }}>Top Events</h2>
          </div>
          <div style={{ display: "grid", gap: "14px" }}>
            {history.slice(0, 4).map((item, index) => (
              <div key={index} style={{ padding: "16px", background: "rgba(0,255,204,0.03)", borderRadius: "14px", border: "1px solid rgba(0,255,204,0.12)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                  <div style={{ fontFamily: "'Orbitron', monospace", color: accent }}>{item.caseID}</div>
                  <span style={{ fontSize: "12px", color: muted }}>{item.date || "Unknown"}</span>
                </div>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                  <span style={{ color: item.verdict === "FAKE" ? danger : accent, fontWeight: 700 }}>{item.verdict}</span>
                  <span style={{ color: muted }}>{item.fileType}</span>
                  <span style={{ color: muted }}>{item.confidence}% confidence</span>
                </div>
              </div>
            ))}
            {history.length === 0 && <div style={{ color: muted }}>No recent scan events.</div>}
          </div>
        </section>
      </div>

      <section style={panel}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "space-between", marginBottom: "22px" }}>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <select
              style={inputStyle}
              value={filter.verdict}
              onChange={(e) => setFilter((prev) => ({ ...prev, verdict: e.target.value }))}
            >
              <option value="all">All Verdicts</option>
              <option value="REAL">REAL</option>
              <option value="FAKE">FAKE</option>
            </select>

            <select
              style={inputStyle}
              value={filter.fileType}
              onChange={(e) => setFilter((prev) => ({ ...prev, fileType: e.target.value }))}
            >
              <option value="all">All File Types</option>
              <option value="Image">Image</option>
              <option value="Video">Video</option>
            </select>

            <input
              style={{ ...inputStyle, minWidth: "220px" }}
              type="text"
              placeholder="Search by case, verdict, hash..."
              value={filter.search}
              onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button style={buttonStyle} onClick={() => setFilter({ verdict: "all", fileType: "all", search: "" })}>
              Reset Filters
            </button>
            <button style={buttonStyle} onClick={loadHistory}>
              Refresh Data
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto", width: "100%" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "860px" }}>
            <thead>
              <tr style={{ color: muted, textTransform: "uppercase", fontSize: "11px", letterSpacing: "1.8px" }}>
                <th style={{ textAlign: "left", padding: "14px 12px" }}>Case ID</th>
                <th style={{ textAlign: "left", padding: "14px 12px" }}>File Type</th>
                <th style={{ textAlign: "left", padding: "14px 12px" }}>Verdict</th>
                <th style={{ textAlign: "right", padding: "14px 12px" }}>Confidence</th>
                <th style={{ textAlign: "left", padding: "14px 12px" }}>Date</th>
                <th style={{ textAlign: "left", padding: "14px 12px" }}>Hash</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: "24px 12px", textAlign: "center", color: muted }}>
                    No scans match the current filters.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item, index) => (
                  <tr key={index} style={{ borderTop: "1px solid rgba(0,255,204,0.08)" }}>
                    <td style={{ padding: "14px 12px", fontFamily: "'Orbitron', monospace", color: accent }}>{item.caseID}</td>
                    <td style={{ padding: "14px 12px" }}>{item.fileType || "Unknown"}</td>
                    <td style={{ padding: "14px 12px", color: item.verdict === "FAKE" ? danger : accent }}>{item.verdict}</td>
                    <td style={{ padding: "14px 12px", textAlign: "right" }}>{item.confidence ?? "—"}%</td>
                    <td style={{ padding: "14px 12px" }}>{item.date || "Unknown"}</td>
                    <td style={{ padding: "14px 12px", color: muted, fontSize: "12px", wordBreak: "break-all" }}>{item.hash || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}