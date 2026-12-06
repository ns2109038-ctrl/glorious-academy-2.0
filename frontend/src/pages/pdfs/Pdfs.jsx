import React, { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { FileText, Search, Download, Lock, Plus, Trash2, Upload, Eye } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import UploadPdfModal from "../../components/modals/UploadPdfModal";
import PdfPreviewModal from "../../components/modals/PdfPreviewModal";
import { DEFAULT_DOCS } from "../../constants/defaultDocs";
import { generateNotesPdf } from "../../utils/pdfGenerator";

export function Pdfs() {
  const { showToast } = useOutletContext();
  const [docs, setDocs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ga_custom_pdfs"));
      if (Array.isArray(saved) && saved.length > 0) {
        return [...saved, ...DEFAULT_DOCS];
      }
    } catch (e) {}
    return DEFAULT_DOCS;
  });

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");

  const SUBJECTS = ["All", "Mathematics", "Physics", "Chemistry", "Biology", "English", "Economics", "General"];

  const handleUpload = (newDoc) => {
    const updated = [newDoc, ...docs];
    setDocs(updated);

    try {
      const customDocs = updated.filter(d => d.isCustom);
      localStorage.setItem("ga_custom_pdfs", JSON.stringify(customDocs));
    } catch (err) {
      console.warn("Could not persist PDF to localStorage:", err);
    }

    showToast(`"${newDoc.title}" uploaded & added to notes!`);
    setShowUploadModal(false);
  };

  const handleDelete = (docId, docTitle) => {
    const updated = docs.filter(d => d.id !== docId);
    setDocs(updated);
    try {
      const customDocs = updated.filter(d => d.isCustom);
      localStorage.setItem("ga_custom_pdfs", JSON.stringify(customDocs));
    } catch (err) {}
    showToast(`Removed "${docTitle}".`);
  };

  const handleDownload = (doc) => {
    if (doc.fileData) {
      const link = document.createElement("a");
      link.href = doc.fileData;
      link.download = doc.fileName || `${doc.title.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Downloading "${doc.title}"... Complete!`);
      return;
    }

    if (doc.fileUrl) {
      window.open(doc.fileUrl, "_blank");
      showToast(`Opening "${doc.title}"...`);
      return;
    }

    // Generate genuine PDF file
    const pdfBlob = generateNotesPdf(doc.title, doc.subject);
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${doc.title.replace(/\s+/g, "_")}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloading PDF: "${doc.title}.pdf"... Complete!`);
  };

  const handleView = (doc) => {
    setPreviewDoc(doc);
  };

  const filteredDocs = docs.filter(d => {
    const matchesSubject = selectedSubject === "All" || (d.subject && d.subject.toLowerCase() === selectedSubject.toLowerCase());
    const matchesSearch = !searchQuery.trim() || 
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (d.subject && d.subject.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSubject && matchesSearch;
  });

  return (
    <div>
      <PageTitle
        title="PDF & Notes"
        subtitle="Subject-wise notes, PDFs and protected downloads."
        action={
          <button className="btn primary" onClick={() => setShowUploadModal(true)}>
            <Plus size={16} /> Upload PDF / Notes
          </button>
        }
      />

      <div className="doc-header-controls">
        <div className="search-box" style={{ maxWidth: "340px", flex: 1 }}>
          <Search size={16} />
          <input
            type="text"
            placeholder="Search notes by title or subject..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        <button className="btn secondary small" onClick={() => setShowUploadModal(true)}>
          <Upload size={14} /> + New Upload
        </button>
      </div>

      <div className="chip-row">
        {SUBJECTS.map(subj => (
          <button
            key={subj}
            className={`chip ${selectedSubject === subj ? "active" : ""}`}
            onClick={() => setSelectedSubject(subj)}
          >
            {subj}
          </button>
        ))}
      </div>

      <div className="doc-grid">
        {filteredDocs.map(d => (
          <div className="doc-card" key={d.id || d.title}>
            <div className="doc-card-top">
              <div className="doc-icon">
                <FileText size={22} />
              </div>
              <div className="doc-card-info">
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "4px" }}>
                  <h3 className="doc-title" title={d.title} style={{ margin: 0, fontSize: "14.5px", fontWeight: 700, color: "var(--text-heading)" }}>
                    {d.title}
                  </h3>
                  {d.isCustom && <span className="doc-badge-custom">Added</span>}
                </div>
                <div className="doc-meta-row">
                  {d.subject && <span className="doc-badge-subject">{d.subject}</span>}
                  <span className="doc-meta-size">PDF · {d.size}</span>
                  {d.isPremium && <span className="role-pill" style={{ margin: 0, padding: "2px 7px", fontSize: "10px" }}>🔒 Premium</span>}
                </div>
              </div>
            </div>

            <div className="doc-card-foot">
              <button
                type="button"
                className="btn small secondary doc-btn-details"
                title="View Document Details"
                onClick={() => handleView(d)}
              >
                <Eye size={14} /> Details
              </button>
              <button
                type="button"
                className="btn small primary doc-btn-download"
                title="Download PDF"
                onClick={() => handleDownload(d)}
              >
                <Download size={14} /> Download
              </button>
              {d.isCustom && (
                <button
                  type="button"
                  className="icon-btn danger doc-btn-delete"
                  title="Delete Document"
                  onClick={() => handleDelete(d.id, d.title)}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredDocs.length === 0 && (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: "14px", padding: "40px 20px", textAlign: "center", margin: "20px 0" }}>
          <FileText size={36} color="#a855f7" style={{ margin: "0 auto 10px" }} />
          <h3 style={{ margin: "0 0 6px", fontSize: "15px" }}>No notes found</h3>
          <p style={{ margin: "0 0 16px", fontSize: "12px", color: "var(--muted)" }}>
            {searchQuery ? `No notes matched "${searchQuery}".` : `No notes available under ${selectedSubject}.`}
          </p>
          <button className="btn primary" onClick={() => setShowUploadModal(true)}>
            <Plus size={16} /> Upload Note for {selectedSubject !== "All" ? selectedSubject : "Academy"}
          </button>
        </div>
      )}

      <div className="premium-banner" style={{ marginTop: "24px" }}>
        <div>
          <Lock size={25} />
          <div>
            <b>Premium content protection</b>
            <p>Premium PDFs can be restricted to active subscribers.</p>
          </div>
        </div>
        <Link to="/subscription" className="btn primary">View Subscription</Link>
      </div>

      {showUploadModal && (
        <UploadPdfModal
          onClose={() => setShowUploadModal(false)}
          onUpload={handleUpload}
          showToast={showToast}
        />
      )}

      {previewDoc && (
        <PdfPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}
export default Pdfs;
