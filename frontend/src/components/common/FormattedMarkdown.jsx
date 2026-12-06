import React from "react";


export function FormattedMarkdown({ content }) {
  if (!content) return null;
  const lines = content.split("\n");

  const renderInlineFormatting = (text) => {
    const parts = text.split(/(\*\*.*?\*\*|\$.*?\$|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} style={{ color: "#111827", fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("$") && part.endsWith("$")) {
        return <span key={i} style={{ fontFamily: "math, serif", color: "#6b21a8", background: "#f3e8ff", padding: "1px 5px", borderRadius: "4px", fontSize: "12px" }}>{part.slice(1, -1)}</span>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return <code key={i} style={{ background: "#f3f4f6", padding: "1px 5px", borderRadius: "4px", fontSize: "11px", color: "#b91c1c" }}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  return (
    <div className="doubt-answer-rendered">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} style={{ height: "6px" }} />;

        if (trimmed.startsWith("### ")) {
          return <h3 key={idx}>{trimmed.replace("### ", "")}</h3>;
        }
        if (trimmed.startsWith("#### ")) {
          return <h4 key={idx}>{trimmed.replace("#### ", "")}</h4>;
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          const itemText = trimmed.replace(/^[-*]\s+/, "");
          return (
            <div key={idx} style={{ display: "flex", gap: "8px", margin: "3px 0 3px 6px" }}>
              <span style={{ color: "#7e22ce" }}>•</span>
              <span>{renderInlineFormatting(itemText)}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const number = trimmed.match(/^\d+\./)[0];
          const itemText = trimmed.replace(/^\d+\.\s+/, "");
          return (
            <div key={idx} style={{ display: "flex", gap: "8px", margin: "4px 0 4px 6px" }}>
              <b style={{ color: "#7e22ce", minWidth: "18px" }}>{number}</b>
              <span>{renderInlineFormatting(itemText)}</span>
            </div>
          );
        }
        if (trimmed.startsWith("$$") && trimmed.endsWith("$$")) {
          const formula = trimmed.slice(2, -2).trim();
          return (
            <div key={idx} style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", padding: "8px 14px", borderRadius: "8px", margin: "8px 0", fontFamily: "math, serif", fontSize: "14px", textAlign: "center", color: "#4c1d95" }}>
              {formula}
            </div>
          );
        }
        return <p key={idx} style={{ margin: "4px 0" }}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}
export default FormattedMarkdown;
