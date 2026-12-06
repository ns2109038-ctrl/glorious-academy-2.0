import React from "react";
import { Link } from "react-router-dom";
import { Download, ExternalLink, Target } from "lucide-react";
import Modal from "../common/Modal";

export function PdfPreviewModal({ doc, onClose, onDownload }) {
  if (!doc) return null;
  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{doc.title}</h2>
          <p>{doc.subject || "Study Notes"} · {doc.size || "PDF"}</p>
        </div>
      </div>

      <div style={{ background: "var(--card-subtle)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", marginBottom: "18px" }}>
        {doc.description && (
          <p style={{ margin: "0 0 14px", fontSize: "13px", color: "var(--text)" }}>
            <b>Summary:</b> {doc.description}
          </p>
        )}

        <div style={{ fontSize: "12px", color: "var(--muted)", lineHeight: 1.8 }}>
          <p style={{ margin: "0 0 8px", fontWeight: 700, color: "var(--text-heading)" }}>Document Information:</p>
          <ul style={{ margin: 0, paddingLeft: "20px" }}>
            <li><b>Subject:</b> {doc.subject || "General"}</li>
            <li><b>File Type & Size:</b> PDF · {doc.size || "Standard Document"}</li>
            <li><b>Access Level:</b> {doc.isPremium ? "🔒 Premium Subscribers" : "✓ Open to all students"}</li>
            {doc.targetClass && <li><b>Target Class:</b> {doc.targetClass}</li>}
            {doc.uploadedAt && <li><b>Date Uploaded:</b> {doc.uploadedAt}</li>}
          </ul>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <button
          className="btn primary flex-1"
          onClick={() => { onDownload(doc); }}
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
        >
          <Download size={16} /> Download PDF
        </button>
        {doc.fileUrl && (
          <a
            href={doc.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn secondary"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ExternalLink size={16} /> Open Link
          </a>
        )}
        <button className="btn secondary" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
export default PdfPreviewModal;
