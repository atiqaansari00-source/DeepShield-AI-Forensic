export default function BackButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "10px 20px",
        border: "1px solid #00ffcc",
        background: "transparent",
        color: "#00ffcc",
        fontFamily: "Orbitron",
        cursor: "pointer",
        borderRadius: "6px",
        letterSpacing: "2px"
      }}
    >
      ⬅ BACK
    </button>
  );
}