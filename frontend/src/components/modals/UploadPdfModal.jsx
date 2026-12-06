import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Lock, Upload, FileUp, Key, Target } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";
import { generateNotesPdf } from "../../utils/pdfGenerator";

export function UploadPdfModal({ onClose, onUpload, showToast }) {
  const [tab, setTab] = useState("file");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Physics");
  const [targetClass, setTargetClass] = useState("All Classes");
  const [description, setDescription] = useState("");
  const [isPremium, setIsPremium] = useState(false);

  // File state
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileData, setFileData] = useState(null);
  const [fileSizeStr, setFileSizeStr] = useState("");
  const [fileName, setFileName] = useState("");

  // Link state
  const [linkUrl, setLinkUrl] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      showToast("File is too large (maximum size is 25MB).");
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);

    const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
    const formattedSize = file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${sizeInMb} MB`;
    setFileSizeStr(formattedSize);

    if (!title.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
      setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Please enter a document title.");
      return;
    }

    if (tab === "file" && !fileData && !selectedFile) {
      showToast("Please choose a PDF or document file to upload.");
      return;
    }

    if (tab === "link" && !linkUrl.trim()) {
      showToast("Please enter a Google Drive or PDF link.");
      return;
    }

    const newDoc = {
      id: `custom-pdf-${Date.now()}`,
      title: title.trim(),
      subject,
      targetClass,
      description: description.trim(),
      size: tab === "file" ? (fileSizeStr || "2.5 MB") : "Web PDF",
      fileType: tab === "file" ? (selectedFile?.type || "application/pdf") : "url",
      fileName: tab === "file" ? fileName : `${title.replace(/\s+/g, "_")}.pdf`,
      fileData: tab === "file" ? fileData : null,
      fileUrl: tab === "link" ? linkUrl.trim() : null,
      isPremium,
      isCustom: true,
      uploadedAt: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    };

    onUpload(newDoc);
  };

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>Upload PDF / Study Notes</h2>
          <p>Add PDF formula sheets, handwritten notes or study resources.</p>
        </div>
      </div>

      <div className="doc-tab-bar">
        <button
          type="button"
          className={tab === "file" ? "active" : ""}
          onClick={() => setTab("file")}
        >
          📁 Upload File (PDF / Word)
        </button>
        <button
          type="button"
          className={tab === "link" ? "active" : ""}
          onClick={() => setTab("link")}
        >
          🔗 Google Drive / Web Link
        </button>
      </div>

      <form onSubmit={handleSubmit} className="form">
        {tab === "file" ? (
          <div>
            {selectedFile ? (
              <div className="doc-file-selected">
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <FileText color="#7e22ce" size={24} />
                  <div>
                    <b style={{ fontSize: "12px", display: "block" }}>{fileName}</b>
                    <small style={{ color: "#6b7280", fontSize: "10px" }}>Size: {fileSizeStr} · Ready to publish</small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn secondary small"
                  onClick={() => { setSelectedFile(null); setFileData(null); }}
                >
                  Change File
                </button>
              </div>
            ) : (
              <label className="doc-upload-dropzone">
                <div className="doc-upload-icon"><FileUp size={24} /></div>
                <b style={{ display: "block", fontSize: "13px", color: "#1f2937", marginBottom: "4px" }}>
                  Choose PDF or Notes file
                </b>
                <p style={{ margin: 0, fontSize: "11px", color: "#6b7280" }}>
                  Click to browse from your computer or phone (PDF, DOCX, TXT up to 25MB)
                </p>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.ppt,.pptx,.png,.jpg"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>
        ) : (
          <div>
            <div className="field">
              <span>Google Drive / Web PDF Link *</span>
              <input
                type="url"
                placeholder="e.g. https://drive.google.com/file/d/... or https://domain.com/notes.pdf"
                value={linkUrl}
                onChange={e => setLinkUrl(e.target.value)}
              />
            </div>
            <p style={{ margin: "4px 0 10px", fontSize: "10px", color: "#6b7280" }}>
              Make sure Google Drive link access is set to "Anyone with the link can view".
            </p>
          </div>
        )}

        <Input
          label="Document Title *"
          placeholder="e.g. Physics Chapter 5 Magnetism Formula Sheet"
          value={title}
          onChange={setTitle}
        />

        <div className="two-col">
          <div className="field">
            <span>Subject *</span>
            <select
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "#fff" }}
              value={subject}
              onChange={e => setSubject(e.target.value)}
            >
              <option value="Physics">Physics</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Biology">Biology</option>
              <option value="English">English</option>
              <option value="Economics">Economics</option>
              <option value="Spoken English">Spoken English</option>
              <option value="Computer Science">Computer Science</option>
              <option value="General">General / Other</option>
            </select>
          </div>

          <div className="field">
            <span>Target Class / Standard</span>
            <select
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "#fff" }}
              value={targetClass}
              onChange={e => setTargetClass(e.target.value)}
            >
              <option value="All Classes">All Classes</option>
              <option value="Class 10">Class 10</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12</option>
              <option value="Competitive Exam">Competitive Exam</option>
            </select>
          </div>
        </div>

        <div className="field">
          <span>Description / Summary (Optional)</span>
          <input
            type="text"
            placeholder="e.g. Key definitions, formulas and 10 solved questions."
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer", marginTop: "4px" }}>
          <input
            type="checkbox"
            checked={isPremium}
            onChange={e => setIsPremium(e.target.checked)}
          />
          <span>Restrict to Premium Subscribers only (Lock icon)</span>
        </label>

        <button type="submit" className="btn primary full" style={{ marginTop: "12px", padding: "12px" }}>
          <Upload size={16} /> Upload & Publish Document
        </button>
      </form>
    </Modal>
  );
}
export default UploadPdfModal;
