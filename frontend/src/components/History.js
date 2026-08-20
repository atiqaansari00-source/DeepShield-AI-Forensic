import React, { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";

const defaultFilters = {
  search: "",
  verdict: "all",
  fileType: "all",
  dateFrom: "",
  dateTo: "",
  confidenceMin: "",
  confidenceMax: "",
};

const fileTypeIcon = {
  Image: "🖼",
  Video: "🎥",
};

const colors = {
  accent: "#00ffcc",
  danger: "#ff4d4d",
  muted: "#8bdfe8",
  surface: "rgba(0,255,204,0.08)",
  surfaceStrong: "rgba(0,255,204,0.18)",
  background: "#020c14",
};

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatShortDate(value) {
  const date = parseDate(value);
  return date
    ? date.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Unknown";
}

function getGroupLabel(value) {
  const date = parseDate(value);
  if (!date) return "Older";
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const diff = midnight - new Date(date).setHours(0, 0, 0, 0);
  if (diff === 0) return "Today";
  if (diff === 24 * 60 * 60 * 1000) return "Yesterday";
  return "Older";
}

function buildPdfReport(item) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setFontSize(18);
  doc.text("DeepShield Scan Report", 40, 50);
  doc.setFontSize(11);

  const lines = [
    ["Case ID", item.caseID || "—"],
    ["File Name", item.fileName || item.name || "Unknown"],
    ["File Type", item.fileType || "—"],
    ["Verdict", item.verdict || "—"],
    ["Confidence", `${item.confidence ?? "—"}%`],
    ["Processing Time", item.processingTime || "—"],
    ["Date", item.date || "—"],
    ["Hash ID", item.hash || "—"],
    ["Stamp", item.stamp || "—"],
  ];

  let y = 80;
  lines.forEach(([label, value]) => {
    doc.text(`${label}: ${value}`, 40, y);
    y += 18;
  });

  if (item.aiText) {
    y += 10;
    doc.text("AI Interpretation:", 40, y);
    y += 18;
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(item.aiText, 500), 40, y);
  }

  doc.save(`DeepShield_Report_${item.caseID || "scan"}.pdf`);
}

function exportJson(history) {
  const blob = new Blob([JSON.stringify(history, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `DeepShield_History_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportCsv(history) {
  const header = [
    "Case ID",
    "File Name",
    "File Type",
    "Verdict",
    "Confidence",
    "Processing Time",
    "Date",
    "Hash ID",
    "Stamp",
  ];

  const rows = history.map((item) => [
    item.caseID || "",
    item.fileName || item.name || "",
    item.fileType || "",
    item.verdict || "",
    item.confidence || "",
    item.processingTime || "",
    item.date || "",
    item.hash || "",
    item.stamp || "",
  ]);

  const csv = [header, ...rows]
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `DeepShield_History_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function copySummary(item) {
  const summary = `Case ${item.caseID}: ${item.verdict} (${item.confidence}%) — ${item.fileType} — ${
    item.fileName || item.name || "Unknown"
  }`;
  navigator.clipboard.writeText(summary).catch(() => {});
}

function createAiInterpretation(item) {
  return `AI interpretation: This ${item.fileType?.toLowerCase() || "scan"} is classified as ${
    item.verdict
  } with ${item.confidence}% confidence. Validate hash integrity and source provenance.`;
}

export default function History({ onNavigate }) {
  const [history, setHistory] = useState([]);
  const [filters, setFilters] = useState(defaultFilters);
  const [sortBy, setSortBy] = useState("latest");
  const [expanded, setExpanded] = useState({});
  const [askState, setAskState] = useState({});
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [notification, setNotification] = useState("");
  const [loading, setLoading] = useState(true);

  // ✅ FIX — saveHistory was missing, caused 3 ESLint errors
  // Pin/Unpin and Re-analyze update local state only (no DB needed)
  const saveHistory = (updated) => {
    setHistory(updated);
  };

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const user_id = localStorage.getItem("user_id") || 1;
        const res  = await fetch(`http://localhost:5000/history/${user_id}`);
        const data = await res.json();

        if (!Array.isArray(data)) {
          setHistory([]);
          return;
        }

        const formatted = data.map((item) => ({
          pinned: item.pinned || false,
          caseID:         item.case_id,
          fileName:       item.file_name,
          fileType:       item.file_type || "Image",
          verdict:        item.verdict,
          confidence:     item.confidence,
          date:           item.date,
          processingTime: item.processing_time || "—",
          hash:           item.hash || "",
        }));

        setHistory(formatted);
      } catch (err) {
        console.error("History fetch error:", err);
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredHistory = useMemo(() => {
    return history
      .filter((item) => {
        const searchTerm = filters.search.trim().toLowerCase();
        if (searchTerm) {
          const values = [
            item.caseID,
            item.fileName,
            item.name,
            item.fileType,
            item.verdict,
            item.hash,
          ]
            .filter(Boolean)
            .map((value) => String(value).toLowerCase());
          if (!values.some((value) => value.includes(searchTerm))) return false;
        }

        if (filters.verdict !== "all" && item.verdict !== filters.verdict) return false;
        if (filters.fileType !== "all" && item.fileType !== filters.fileType) return false;

        const itemDate = parseDate(item.date);
        if (filters.dateFrom && itemDate && itemDate < new Date(filters.dateFrom)) return false;
        if (filters.dateTo && itemDate && itemDate > new Date(`${filters.dateTo}T23:59:59`)) return false;

        if (
          filters.confidenceMin &&
          Number(item.confidence || 0) < Number(filters.confidenceMin)
        )
          return false;
        if (
          filters.confidenceMax &&
          Number(item.confidence || 0) > Number(filters.confidenceMax)
        )
          return false;

        if (showPinnedOnly && !item.pinned) return false;

        return true;
      })
      .sort((a, b) => {
        const dateA = parseDate(a.date) || new Date(0);
        const dateB = parseDate(b.date) || new Date(0);
        if (sortBy === "oldest") return dateA - dateB;
        if (sortBy === "highestConfidence") return (b.confidence || 0) - (a.confidence || 0);
        if (sortBy === "lowestConfidence") return (a.confidence || 0) - (b.confidence || 0);
        return dateB - dateA;
      });
  }, [history, filters, sortBy, showPinnedOnly]);

  const groupedHistory = useMemo(
    () =>
      filteredHistory.reduce((groups, item) => {
        const group = getGroupLabel(item.date);
        if (!groups[group]) groups[group] = [];
        groups[group].push(item);
        return groups;
      }, {}),
    [filteredHistory]
  );

  const stats = useMemo(() => {
    const total = history.length;
    const real  = history.filter((item) => item.verdict === "REAL").length;
    const fake  = history.filter((item) => item.verdict === "FAKE").length;
    const image = history.filter((item) => item.fileType === "Image").length;
    const video = history.filter((item) => item.fileType === "Video").length;
    const pinned = history.filter((item) => item.pinned).length;
    const duplicates = Object.values(
      history.reduce((acc, item) => {
        if (!item.hash) return acc;
        acc[item.hash] = acc[item.hash] ? [...acc[item.hash], item] : [item];
        return acc;
      }, {})
    )
      .filter((group) => group.length > 1)
      .reduce((sum, group) => sum + group.length, 0);
    const avgConfidence = total
      ? Math.round(
          history.reduce((sum, item) => sum + (Number(item.confidence) || 0), 0) / total
        )
      : 0;
    return { total, real, fake, image, video, pinned, duplicates, avgConfidence };
  }, [history]);

  const notify = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(""), 3000);
  };

  const togglePin = async (caseID) => {
    try {
      await fetch(`http://localhost:5000/pin/${caseID}`, {
        method: "POST",
      });

    // UI update
    const updated = history.map((item) =>
      item.caseID === caseID ? { ...item, pinned: !item.pinned } : item
    );

    setHistory(updated);
  } catch (err) {
    console.error(err);
  }
};

  const deleteEntry = async (caseID) => {
    try {
      await fetch(`http://localhost:5000/delete/${caseID}`, { method: "DELETE" });
    } catch (err) {
      console.warn("Delete API error (non-fatal):", err);
    }
    setHistory(history.filter((item) => item.caseID !== caseID));
    notify(`${caseID} deleted.`);
  };

  const clearAll = async () => {
    await fetch(`http://localhost:5000/clear`, {
      method: "DELETE",
    });

    setHistory([]);
  };

  const reAnalyze = (item) => {
    const now     = new Date().toISOString();
    const updated = history.map((entry) =>
      entry.caseID === item.caseID
        ? { ...entry, processingTime: "Re-analyzed", lastReanalyzed: now, date: now }
        : entry
    );
    saveHistory(updated);   // ✅ now defined
    notify(`${item.caseID} re-analyzed`);
  };

  const askAi = (item) => {
    const question = askState[item.caseID]?.question?.trim();
    if (!question) {
      notify("Type a question before asking AI.");
      return;
    }
    const answer = createAiInterpretation(item);
    setAskState((prev) => ({
      ...prev,
      [item.caseID]: { ...prev[item.caseID], answer },
    }));
    notify("AI preview generated.");
  };

  const cardCount = filteredHistory.length;

  return (
    <div style={styles.container}>
      {notification && <div style={styles.toast}>{notification}</div>}

      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>Professional History</p>
          <h1 style={styles.title}>DeepShield Forensic Command Center</h1>
          <p style={styles.description}>
            Advanced scan history with verdict analysis, duplicate detection, export tools,
            AI interpretation, and forensic action cards.
          </p>
        </div>
        <div style={styles.actionRow}>
          <button style={styles.secondaryButton} onClick={() => onNavigate?.("home")}>
            ← Home
          </button>
          <button style={styles.secondaryButton} onClick={() => onNavigate?.("scan")}>
            New Scan
          </button>
          <button style={styles.button} onClick={() => exportJson(history)}>
            Export JSON
          </button>
          <button style={styles.button} onClick={() => exportCsv(history)}>
            Export CSV
          </button>
          <button
            style={{ ...styles.button, background: colors.danger, borderColor: colors.danger }}
            onClick={clearAll}
          >
            Clear All
          </button>
        </div>
      </header>

      <section style={styles.statsSection}>
        <StatCard label="Total Scans"    value={stats.total} />
        <StatCard label="REAL"           value={stats.real}           accent={colors.accent} />
        <StatCard label="FAKE"           value={stats.fake}           accent={colors.danger} />
        <StatCard label="Avg Confidence" value={`${stats.avgConfidence}%`} />
        <StatCard label="Duplicates"     value={stats.duplicates} />
        <StatCard label="Pinned"         value={stats.pinned} />
      </section>

      <section style={styles.filterSection}>
        <div style={styles.filterHeader}>
          <div>
            <h2 style={styles.filterTitle}>Search & Filter</h2>
            <p style={styles.filterSubtitle}>
              Search by case or file, filter verdicts, file type, date range, and confidence.
            </p>
          </div>
          <button
            style={styles.secondaryButton}
            onClick={() => {
              setFilters(defaultFilters);
              setSortBy("latest");
              setShowPinnedOnly(false);
            }}
          >
            Reset filters
          </button>
        </div>

        <div style={styles.filterGrid}>
          <input
            style={styles.input}
            placeholder="Search by case ID, file name, hash..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
          />
          <select
            style={styles.select}
            value={filters.verdict}
            onChange={(e) => setFilters((prev) => ({ ...prev, verdict: e.target.value }))}
          >
            <option value="all">All Verdicts</option>
            <option value="REAL">REAL</option>
            <option value="FAKE">FAKE</option>
          </select>
          <select
            style={styles.select}
            value={filters.fileType}
            onChange={(e) => setFilters((prev) => ({ ...prev, fileType: e.target.value }))}
          >
            <option value="all">All File Types</option>
            <option value="Image">Image</option>
            <option value="Video">Video</option>
          </select>
          <input
            style={styles.input}
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
          />
          <input
            style={styles.input}
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
          />
          <input
            style={styles.input}
            type="number"
            placeholder="Min confidence"
            min="0"
            max="100"
            value={filters.confidenceMin}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, confidenceMin: e.target.value }))
            }
          />
          <input
            style={styles.input}
            type="number"
            placeholder="Max confidence"
            min="0"
            max="100"
            value={filters.confidenceMax}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, confidenceMax: e.target.value }))
            }
          />
          <select
            style={styles.select}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="latest">Sort by Latest</option>
            <option value="oldest">Sort by Oldest</option>
            <option value="highestConfidence">Highest Confidence</option>
            <option value="lowestConfidence">Lowest Confidence</option>
          </select>
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={showPinnedOnly}
              onChange={(e) => setShowPinnedOnly(e.target.checked)}
            />
            Show pinned only
          </label>
        </div>
      </section>

      {loading ? (
        <div style={styles.loading}>Loading history...</div>
      ) : cardCount === 0 ? (
        <div style={styles.emptyState}>
          <h2>No scans found</h2>
          <p>Try clearing filters or adjusting the date range.</p>
        </div>
      ) : (
        Object.entries(groupedHistory).map(([group, items]) => (
          <section key={group} style={styles.groupSection}>
            <div style={styles.groupHeader}>
              <div>{group}</div>
              <div style={styles.groupBadge}>{items.length} items</div>
            </div>
            <div style={styles.cardGrid}>
              {items.map((item) => {
                const active    = expanded[item.caseID];
                const duplicate =
                  history.filter((entry) => entry.hash && entry.hash === item.hash).length > 1;
                const ai = askState[item.caseID] || {
                  question: "",
                  answer: item.aiText || "",
                };
                return (
                  <article
                    key={item.caseID}
                    style={{
                      ...styles.card,
                      borderColor: item.pinned ? colors.accent : colors.surfaceStrong,
                    }}
                  >
                    <div style={styles.cardHeader}>
                      <div>
                        <div style={styles.chipRow}>
                          <span style={styles.fileTag(item.fileType)}>
                            {fileTypeIcon[item.fileType] || "📄"} {item.fileType || "Unknown"}
                          </span>
                          <span style={styles.verdictTag(item.verdict)}>
                            {item.verdict || "UNKNOWN"}
                          </span>
                          {duplicate && (
                            <span style={styles.duplicateTag}>Duplicate</span>
                          )}
                        </div>
                        <h3 style={styles.cardTitle}>{item.caseID}</h3>
                        <p style={styles.cardSubtitle}>
                          {item.fileName || item.name || "No file name"}
                        </p>
                      </div>
                      <div style={styles.headerRight}>
                        <span style={styles.confidenceBadge(item.confidence)}>
                          {item.confidence ?? "—"}%
                        </span>
                        <button
                          style={styles.iconButton}
                          onClick={() =>
                            setExpanded((prev) => ({
                              ...prev,
                              [item.caseID]: !prev[item.caseID],
                            }))
                          }
                        >
                          {active ? "Collapse" : "View Full Report"}
                        </button>
                      </div>
                    </div>

                    <div style={styles.progressBarOuter}>
                      <div
                        style={{
                          ...styles.progressBarInner,
                          width: `${item.confidence || 0}%`,
                          background:
                            item.verdict === "FAKE" ? colors.danger : colors.accent,
                        }}
                      />
                    </div>

                    <div style={styles.metaRow}>
                      <span>{formatShortDate(item.date)}</span>
                      <span>{item.processingTime || "—"}</span>
                      <span>{item.hash ? item.hash.slice(0, 12) + "..." : "No hash"}</span>
                    </div>

                    {active && (
                      <div style={styles.expandedSection}>
                        <div style={styles.expandedGrid}>
                          <DetailBox label="File Type"       value={item.fileType || "—"} />
                          <DetailBox label="Processing Time" value={item.processingTime || "—"} />
                          <DetailBox label="Hash ID"         value={item.hash || "—"} />
                          <DetailBox label="Stamp"           value={item.stamp || "—"} />
                        </div>
                        <div style={styles.expandedActionRow}>
                          <button style={styles.actionButton} onClick={() => buildPdfReport(item)}>
                            Download PDF
                          </button>
                          <button style={styles.actionButton} onClick={() => exportJson([item])}>
                            Download JSON
                          </button>
                          <button style={styles.actionButton} onClick={() => exportCsv([item])}>
                            Download CSV
                          </button>
                          <button style={styles.actionButton} onClick={() => copySummary(item)}>
                            Copy Summary
                          </button>
                          <button
                            style={styles.actionButton}
                            onClick={() => togglePin(item.caseID)}
                          >
                            {item.pinned ? "Unpin" : "Pin"}
                          </button>
                          <button
                            style={{
                              ...styles.actionButton,
                              background: colors.danger,
                              borderColor: colors.danger,
                            }}
                            onClick={() => deleteEntry(item.caseID)}
                          >
                            Delete
                          </button>
                          <button
                            style={styles.actionButton}
                            onClick={() => reAnalyze(item)}
                          >
                            Re-analyze
                          </button>
                        </div>

                        <div style={styles.askBlock}>
                          <label style={styles.askLabel}>Ask AI about this scan</label>
                          <textarea
                            style={styles.askTextarea}
                            rows={3}
                            placeholder="Ask a question about this scan..."
                            value={ai.question || ""}
                            onChange={(e) =>
                              setAskState((prev) => ({
                                ...prev,
                                [item.caseID]: {
                                  ...prev[item.caseID],
                                  question: e.target.value,
                                },
                              }))
                            }
                          />
                          <div style={styles.askActions}>
                            <button style={styles.actionButton} onClick={() => askAi(item)}>
                              Ask AI
                            </button>
                            <button
                              style={styles.actionButton}
                              onClick={() =>
                                setAskState((prev) => ({
                                  ...prev,
                                  [item.caseID]: {
                                    ...prev[item.caseID],
                                    answer: createAiInterpretation(item),
                                  },
                                }))
                              }
                            >
                              AI Interpretation
                            </button>
                          </div>
                          {ai.answer && <div style={styles.aiAnswer}>{ai.answer}</div>}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div style={{ ...styles.statCard, borderColor: accent || colors.surfaceStrong }}>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
    </div>
  );
}

function DetailBox({ label, value }) {
  return (
    <div style={styles.detailBox}>
      <div style={styles.detailLabel}>{label}</div>
      <div style={styles.detailValue}>{value}</div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: colors.background,
    color: "#e4fff7",
    padding: "28px 32px 48px",
    fontFamily: "'Rajdhani', sans-serif",
  },
  toast: {
    position: "fixed",
    top: 20,
    right: 20,
    background: colors.accent,
    color: colors.background,
    padding: "14px 20px",
    borderRadius: "14px",
    boxShadow: "0 0 30px rgba(0,255,204,0.25)",
    zIndex: 1000,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    gap: "18px",
    flexWrap: "wrap",
    marginBottom: "28px",
  },
  eyebrow: {
    margin: 0,
    letterSpacing: "2px",
    fontSize: "12px",
    textTransform: "uppercase",
    color: colors.muted,
  },
  title: {
    margin: "10px 0 8px",
    fontSize: "clamp(32px, 4vw, 48px)",
  },
  description: {
    margin: 0,
    maxWidth: "720px",
    lineHeight: 1.7,
    color: colors.muted,
  },
  actionRow: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    alignItems: "center",
  },
  button: {
    borderRadius: "999px",
    border: `1px solid ${colors.accent}`,
    background: colors.background,
    color: colors.accent,
    padding: "12px 18px",
    cursor: "pointer",
    fontFamily: "'Orbitron', monospace",
    transition: "all 0.2s ease",
  },
  secondaryButton: {
    borderRadius: "999px",
    border: `1px solid ${colors.accent}`,
    background: "rgba(255,255,255,0.04)",
    color: colors.accent,
    padding: "12px 18px",
    cursor: "pointer",
    fontFamily: "'Orbitron', monospace",
    transition: "all 0.2s ease",
  },
  statsSection: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "16px",
    marginBottom: "24px",
  },
  statCard: {
    border: `1px solid ${colors.surfaceStrong}`,
    borderRadius: "20px",
    padding: "18px",
    background: "rgba(0,0,0,0.35)",
  },
  statLabel: {
    fontSize: "12px",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: "1px",
    marginBottom: "8px",
  },
  statValue: {
    fontSize: "28px",
    fontWeight: 800,
  },
  filterSection: {
    border: `1px solid ${colors.surfaceStrong}`,
    borderRadius: "20px",
    padding: "24px",
    background: "rgba(0,0,0,0.35)",
    marginBottom: "24px",
  },
  filterHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
    alignItems: "center",
    marginBottom: "18px",
  },
  filterTitle: {
    margin: 0,
    fontSize: "18px",
  },
  filterSubtitle: {
    margin: "6px 0 0",
    color: colors.muted,
    lineHeight: 1.6,
  },
  filterGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "12px",
  },
  input: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "14px",
    border: `1px solid ${colors.surfaceStrong}`,
    background: "rgba(255,255,255,0.05)",
    color: "#e7fffb",
    outline: "none",
  },
  select: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "14px",
    border: `1px solid ${colors.surfaceStrong}`,
    background: "rgba(255,255,255,0.05)",
    color: "#e7fffb",
    outline: "none",
  },
  checkboxLabel: {
    display: "inline-flex",
    alignItems: "center",
    gap: "10px",
    color: colors.muted,
    fontSize: "13px",
  },
  loading: {
    padding: "60px 0",
    textAlign: "center",
    color: colors.muted,
  },
  emptyState: {
    padding: "60px 0",
    textAlign: "center",
    color: colors.muted,
    border: `1px solid ${colors.surfaceStrong}`,
    borderRadius: "20px",
    background: "rgba(255,255,255,0.03)",
  },
  groupSection: {
    marginBottom: "28px",
  },
  groupHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "18px",
    fontSize: "16px",
    borderBottom: `1px solid ${colors.surfaceStrong}`,
    paddingBottom: "10px",
  },
  groupBadge: {
    background: colors.surfaceStrong,
    padding: "8px 12px",
    borderRadius: "999px",
    color: colors.accent,
    fontSize: "12px",
  },
  cardGrid: {
    display: "grid",
    gap: "18px",
  },
  card: {
    border: `1px solid ${colors.surfaceStrong}`,
    borderRadius: "22px",
    padding: "22px",
    background: "rgba(255,255,255,0.04)",
    boxShadow: "0 0 30px rgba(0,255,204,0.06)",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "18px",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },
  chipRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "10px",
  },
  fileTag: (type) => ({
    padding: "8px 12px",
    borderRadius: "999px",
    background: type === "Video" ? "rgba(255,183,3,0.14)" : "rgba(75,116,255,0.14)",
    color: type === "Video" ? "#ffd166" : "#91b8ff",
    fontSize: "12px",
  }),
  verdictTag: (verdict) => ({
    padding: "8px 12px",
    borderRadius: "999px",
    background: verdict === "FAKE" ? "rgba(255,77,77,0.18)" : "rgba(0,255,204,0.18)",
    color: verdict === "FAKE" ? colors.danger : colors.accent,
    fontSize: "12px",
  }),
  duplicateTag: {
    padding: "8px 12px",
    borderRadius: "999px",
    background: "rgba(255,77,77,0.12)",
    color: colors.danger,
    fontSize: "12px",
  },
  cardTitle: {
    margin: 0,
    fontSize: "18px",
  },
  cardSubtitle: {
    margin: "6px 0 0",
    color: colors.muted,
    fontSize: "13px",
  },
  headerRight: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    alignItems: "flex-end",
  },
  iconButton: {
    borderRadius: "999px",
    border: `1px solid ${colors.surfaceStrong}`,
    background: "rgba(255,255,255,0.06)",
    color: "#e4fff7",
    padding: "10px 14px",
    cursor: "pointer",
  },
  confidenceBadge: (confidence) => ({
    padding: "10px 14px",
    borderRadius: "999px",
    background:
      confidence > 70
        ? "rgba(0,255,204,0.18)"
        : confidence > 40
        ? "rgba(255,183,3,0.16)"
        : "rgba(255,77,77,0.16)",
    color:
      confidence > 70 ? colors.accent : confidence > 40 ? "#ffb703" : colors.danger,
    fontWeight: 700,
    minWidth: "78px",
    textAlign: "center",
  }),
  progressBarOuter: {
    width: "100%",
    height: "10px",
    borderRadius: "999px",
    background: "rgba(255,255,255,0.08)",
    overflow: "hidden",
    marginBottom: "14px",
  },
  progressBarInner: {
    height: "100%",
    borderRadius: "999px",
    transition: "width 0.5s ease",
  },
  metaRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    color: colors.muted,
    fontSize: "13px",
    marginBottom: "16px",
  },
  expandedSection: {
    borderTop: `1px solid ${colors.surfaceStrong}`,
    paddingTop: "18px",
    display: "grid",
    gap: "18px",
  },
  expandedGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "12px",
  },
  detailBox: {
    background: "rgba(255,255,255,0.05)",
    borderRadius: "16px",
    padding: "16px",
  },
  detailLabel: {
    color: colors.muted,
    fontSize: "12px",
    textTransform: "uppercase",
    letterSpacing: "1px",
    marginBottom: "8px",
  },
  detailValue: {
    fontSize: "14px",
    fontWeight: 700,
  },
  expandedActionRow: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: "10px",
  },
  actionButton: {
    borderRadius: "999px",
    border: `1px solid ${colors.surfaceStrong}`,
    background: "rgba(255,255,255,0.06)",
    color: "#e4fff7",
    padding: "12px 14px",
    cursor: "pointer",
  },
  askBlock: {
    display: "grid",
    gap: "12px",
    background: "rgba(255,255,255,0.04)",
    borderRadius: "16px",
    padding: "16px",
  },
  askLabel: {
    fontSize: "13px",
    color: colors.muted,
    fontWeight: 700,
  },
  askTextarea: {
    width: "100%",
    minHeight: "80px",
    borderRadius: "14px",
    border: `1px solid ${colors.surfaceStrong}`,
    background: "rgba(0,0,0,0.35)",
    color: "#e4fff7",
    padding: "12px",
    outline: "none",
    resize: "vertical",
  },
  askActions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
  aiAnswer: {
    background: "rgba(0,255,204,0.08)",
    borderRadius: "14px",
    padding: "14px",
    color: "#c8fff4",
    fontSize: "14px",
    lineHeight: 1.7,
  },
};