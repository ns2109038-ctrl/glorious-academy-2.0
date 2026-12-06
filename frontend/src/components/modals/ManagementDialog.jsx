import React from "react";
import Modal from "../common/Modal";

export function ManagementDialog({ title, onClose, showToast }) {
  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{title}</h2>
          <p>Management tool & configuration panel.</p>
        </div>
      </div>
      <div style={{ padding: "16px", background: "#f9fafb", borderRadius: "10px", fontSize: "12px", color: "#374151" }}>
        <p style={{ margin: "0 0 10px" }}>Ready to execute action for: <b>{title}</b>.</p>
        <p style={{ margin: 0, color: "#6b7280" }}>Clicking confirm will apply this configuration to all academy branches and synced student accounts.</p>
      </div>
      <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
        <button className="btn primary flex-1" onClick={() => { showToast(`Action "${title}" executed successfully!`); onClose(); }}>
          Confirm & Apply Action
        </button>
        <button className="btn secondary" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}
export default ManagementDialog;
