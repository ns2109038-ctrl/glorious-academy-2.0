import React, { useState, useEffect, useRef } from "react";
import { Settings, Check, Upload } from "lucide-react";
import QRCode from "qrcode";
import Modal from "../common/Modal";
import Input from "../common/Input";

export function QrConfigModal({ config, onClose, onSave, showToast }) {
  const [formData, setFormData] = useState({ ...config });
  const [previewQr, setPreviewQr] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (formData.qrMode === "custom" && formData.customQrUrl) {
      setPreviewQr(formData.customQrUrl);
    } else {
      const upiUri = `upi://pay?pa=${encodeURIComponent(formData.upiId || "academy@upi")}&pn=${encodeURIComponent(formData.payeeName || "Academy")}&am=499&cu=INR&tn=Glorious%20Academy%20Subscription`;
      QRCode.toDataURL(upiUri, { width: 220, margin: 1, color: { dark: "#111827", light: "#ffffff" } })
        .then(setPreviewQr)
        .catch(() => {});
    }
  }, [formData]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image file (PNG, JPG, WebP)");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      setFormData(prev => ({ ...prev, customQrUrl: result, qrMode: "custom" }));
      showToast("Custom QR code image uploaded!");
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!formData.upiId.trim()) {
      showToast("Please enter a valid UPI ID");
      return;
    }
    onSave(formData);
    showToast("UPI & QR Code settings updated successfully!");
    onClose();
  };

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>⚙️ Configure Academy UPI & QR Code</h2>
          <p>Set your PhonePe / Google Pay / Paytm UPI ID & custom QR image for student payments.</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "18px", marginTop: "14px" }}>
        <div>
          <div className="field" style={{ marginBottom: "12px" }}>
            <span>Institute / Payee Name</span>
            <input
              type="text"
              value={formData.payeeName}
              onChange={e => setFormData({ ...formData, payeeName: e.target.value })}
              placeholder="e.g. Glorious Academy"
            />
          </div>

          <div className="field" style={{ marginBottom: "12px" }}>
            <span>Academy UPI ID (VPA) *</span>
            <input
              type="text"
              value={formData.upiId}
              onChange={e => setFormData({ ...formData, upiId: e.target.value })}
              placeholder="e.g. gloriousacademy@upi or 9876543210@paytm"
            />
            <small style={{ color: "#6b7280", fontSize: "10px", marginTop: "3px", display: "block" }}>
              Accepts payments directly into this UPI / Bank account.
            </small>
          </div>

          <div className="field" style={{ marginBottom: "12px" }}>
            <span>QR Code Mode</span>
            <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
              <button
                type="button"
                className={`btn small ${formData.qrMode === "auto" ? "primary" : "secondary"}`}
                onClick={() => setFormData({ ...formData, qrMode: "auto" })}
                style={{ flex: 1 }}
              >
                Auto-Generate (Dynamic)
              </button>
              <button
                type="button"
                className={`btn small ${formData.qrMode === "custom" ? "primary" : "secondary"}`}
                onClick={() => setFormData({ ...formData, qrMode: "custom" })}
                style={{ flex: 1 }}
              >
                Custom QR Image
              </button>
            </div>
          </div>

          {formData.qrMode === "custom" && (
            <div style={{ background: "#faf5ff", border: "1.5px dashed #c084fc", borderRadius: "10px", padding: "12px", marginBottom: "12px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#6b21a8", display: "block", marginBottom: "6px" }}>
                Upload Your QR Standee / Scanner Photo
              </span>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="btn small primary"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ flex: 1 }}
                >
                  <Upload size={13}/> Choose QR Photo
                </button>
                {formData.customQrUrl && (
                  <button
                    type="button"
                    className="btn small secondary"
                    onClick={() => setFormData({ ...formData, customQrUrl: "", qrMode: "auto" })}
                  >
                    Remove
                  </button>
                )}
              </div>
              <p style={{ margin: "6px 0 0", fontSize: "10px", color: "#6b7280" }}>
                Upload screenshot from PhonePe, GPay, Paytm Business QR.
              </p>
            </div>
          )}

          <div className="field" style={{ marginBottom: "12px" }}>
            <span>Support / WhatsApp Helpline</span>
            <input
              type="text"
              value={formData.supportContact}
              onChange={e => setFormData({ ...formData, supportContact: e.target.value })}
              placeholder="+91 98765 43210"
            />
          </div>

          <div className="field">
            <span>Payment Instructions for Students</span>
            <input
              type="text"
              value={formData.instructions}
              onChange={e => setFormData({ ...formData, instructions: e.target.value })}
              placeholder="Instructions shown on checkout modal"
            />
          </div>
        </div>

        <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "14px", padding: "16px", textAlign: "center" }}>
          <b style={{ fontSize: "12px", color: "#374151", display: "block", marginBottom: "8px" }}>
            Live Student View Preview
          </b>
          <div style={{ background: "#fff", padding: "10px", borderRadius: "12px", border: "1px solid #e5e7eb", display: "inline-block", boxShadow: "0 4px 14px rgba(0,0,0,.06)" }}>
            {previewQr ? (
              <img src={previewQr} alt="QR Preview" style={{ width: "170px", height: "170px", objectFit: "contain", display: "block" }} />
            ) : (
              <div style={{ width: "170px", height: "170px", display: "grid", placeItems: "center", color: "#9ca3af", fontSize: "11px" }}>
                No QR Loaded
              </div>
            )}
          </div>
          <div style={{ marginTop: "10px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "#111827", display: "block" }}>
              {formData.payeeName || "Glorious Academy"}
            </span>
            <span style={{ fontSize: "10px", color: "#7e22ce", fontWeight: 700 }}>
              {formData.upiId || "Not set"}
            </span>
          </div>
          <div style={{ marginTop: "8px", fontSize: "10px", color: "#6b7280" }}>
            Mode: <b>{formData.qrMode === "custom" && formData.customQrUrl ? "Custom Uploaded QR" : "Auto-Generated UPI QR"}</b>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
        <button className="btn primary flex-1" onClick={handleSave}>
          <Check size={14}/> Save Payment Settings
        </button>
        <button className="btn secondary" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}
export default QrConfigModal;
