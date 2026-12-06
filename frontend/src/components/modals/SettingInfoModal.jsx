import React, { useState } from "react";
import { Video } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";
import { api } from "../../api";

export function SettingInfoModal({ type, onClose, showToast, user, setUser }) {
  // Password & Recovery PIN state
  const [passForm, setPassForm] = useState({ old: "", newPass: "", confirm: "" });
  const [pinForm, setPinForm] = useState({ currentPassword: "", recoveryPin: "" });
  const [showPass, setShowPass] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);

  // Ticket state
  const [ticket, setTicket] = useState({ subject: "", category: "Academic Doubt", msg: "" });
  const [ticketsList, setTicketsList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ga_support_tickets")) || [
        { id: "TICK-7841", subject: "Physics Chapter 3 doubt session recording link", status: "RESOLVED", date: "Yesterday" }
      ];
    } catch {
      return [];
    }
  });

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passForm.newPass.length < 8) {
      showToast("New password must be at least 8 characters long.", "info");
      return;
    }
    if (passForm.newPass !== passForm.confirm) {
      showToast("New password and confirmation do not match.", "info");
      return;
    }
    setSavingSecurity(true);
    try {
      const { data } = await api.post("/auth/change-password", {
        currentPassword: passForm.old,
        newPassword: passForm.newPass
      });
      showToast(data?.message || "Password changed successfully!", "success");
      onClose();
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to update password.", "info");
    } finally {
      setSavingSecurity(false);
    }
  };

  const handleRecoveryPinSubmit = async (e) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pinForm.recoveryPin.trim())) {
      showToast("Security Recovery PIN must be 4 to 6 digits.", "info");
      return;
    }
    setSavingSecurity(true);
    try {
      const { data } = await api.post("/auth/recovery-pin", {
        currentPassword: pinForm.currentPassword,
        recoveryPin: pinForm.recoveryPin.trim()
      });
      if (setUser && user) {
        const updated = { ...user, hasRecoveryPin: true };
        setUser(updated);
        try { localStorage.setItem("ga_user", JSON.stringify(updated)); } catch {}
      }
      showToast(data?.message || "Security Recovery PIN saved!", "success");
      onClose();
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to save Recovery PIN.", "info");
    } finally {
      setSavingSecurity(false);
    }
  };

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    const newTicket = {
      id: `TICK-${Math.floor(1000 + Math.random() * 9000)}`,
      subject: ticket.subject,
      status: "OPEN",
      date: "Just now"
    };
    const updated = [newTicket, ...ticketsList];
    setTicketsList(updated);
    try { localStorage.setItem("ga_support_tickets", JSON.stringify(updated)); } catch {}
    showToast(`Support ticket ${newTicket.id} created! Our faculty team will respond soon.`, "success");
    setTicket({ subject: "", category: "Academic Doubt", msg: "" });
  };

  const handleResetProgress = () => {
    try {
      localStorage.removeItem("ga_quiz_attempts");
      localStorage.removeItem("ga_recorded_progress");
    } catch {}
    showToast("Study progress & quiz history reset successfully.", "info");
    onClose();
  };

  if (type === "password") {
    return (
      <Modal onClose={onClose}>
        <div className="modal-title-bar">
          <div>
            <h2>Change Account Password</h2>
            <p>Enter your current password and set a new, secure password.</p>
          </div>
        </div>
        <form onSubmit={handlePasswordSubmit} className="form">
          <Input
            label="Current Password"
            type={showPass ? "text" : "password"}
            value={passForm.old}
            onChange={v => setPassForm({ ...passForm, old: v })}
            placeholder="Enter current password"
            required
          />
          <Input
            label="New Password (min 6 characters)"
            type={showPass ? "text" : "password"}
            value={passForm.newPass}
            onChange={v => setPassForm({ ...passForm, newPass: v })}
            placeholder="Enter new password"
            required
          />
          <Input
            label="Confirm New Password"
            type={showPass ? "text" : "password"}
            value={passForm.confirm}
            onChange={v => setPassForm({ ...passForm, confirm: v })}
            placeholder="Confirm new password"
            required
          />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "#6b7280", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={showPass}
                onChange={e => setShowPass(e.target.checked)}
              />
              Show Password
            </label>
            <span style={{ fontSize: "10px", color: passForm.newPass.length >= 6 ? "#16a34a" : "#9ca3af", fontWeight: 700 }}>
              {passForm.newPass.length >= 6 ? "✓ Strong Password" : "Minimum 6 chars"}
            </span>
          </div>

          <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
            <button className="btn primary flex-1" type="submit" disabled={savingSecurity}>
              {savingSecurity ? "Updating..." : "Update Password"}
            </button>
            <button className="btn secondary" type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (type === "recovery_pin") {
    return (
      <Modal onClose={onClose}>
        <div className="modal-title-bar">
          <div>
            <h2>Set Security Recovery PIN</h2>
            <p>Use this 4–6 digit PIN to reset your password anytime on the login screen.</p>
          </div>
        </div>
        <form onSubmit={handleRecoveryPinSubmit} className="form">
          <Input
            label="Current Account Password"
            type="password"
            value={pinForm.currentPassword}
            onChange={v => setPinForm({ ...pinForm, currentPassword: v })}
            placeholder="Enter your current password"
            required
          />
          <Input
            label="4–6 Digit Security Recovery PIN"
            value={pinForm.recoveryPin}
            onChange={v => setPinForm({ ...pinForm, recoveryPin: v.replace(/\D/g, "").slice(0, 6) })}
            placeholder="e.g. 4829"
            required
          />
          <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
            <button className="btn primary flex-1" type="submit" disabled={savingSecurity}>
              {savingSecurity ? "Saving..." : "Save Recovery PIN"}
            </button>
            <button className="btn secondary" type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (type === "support") {
    return (
      <Modal onClose={onClose}>
        <div className="modal-title-bar">
          <div>
            <h2>Helpdesk & Support Ticket</h2>
            <p>Submit your query to Glorious Academy academic or technical support.</p>
          </div>
        </div>

        <div style={{ background: "#f5f3ff", padding: "12px", borderRadius: "10px", fontSize: "11px", marginBottom: "14px", color: "#6b21a8" }}>
          📞 <b>Support Helpline:</b> +91 98765 43210 (Mon-Sat, 9 AM - 7 PM) | 📧 <b>Email:</b> support@gloriousacademy.com
        </div>

        <form onSubmit={handleTicketSubmit} className="form">
          <Input
            label="Ticket Subject"
            value={ticket.subject}
            onChange={v => setTicket({ ...ticket, subject: v })}
            placeholder="e.g. Doubt in Physics Chapter 3 Quiz Question #4"
            required
          />
          <label className="field">
            <span>Query Category</span>
            <select
              value={ticket.category}
              onChange={e => setTicket({ ...ticket, category: e.target.value })}
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb", fontSize: "12px" }}
            >
              <option value="Academic Doubt">Academic Doubt / Faculty Question</option>
              <option value="Video Playback Issue">Video Playback / Live Stream Issue</option>
              <option value="PDF Notes Access">PDF Notes / Materials Access</option>
              <option value="Subscription & Billing">Subscription & Payment</option>
              <option value="Other">Other Query</option>
            </select>
          </label>
          <label className="field">
            <span>Describe Your Issue</span>
            <textarea
              rows={3}
              value={ticket.msg}
              onChange={e => setTicket({ ...ticket, msg: e.target.value })}
              placeholder="Please provide details so our instructors can assist you quickly..."
              style={{ width: "100%", borderRadius: "9px", border: "1px solid #e5e7eb", padding: "8px 10px", fontSize: "12px" }}
              required
            />
          </label>
          <button className="btn primary full" type="submit">
            Submit Support Ticket
          </button>
        </form>

        {ticketsList.length > 0 && (
          <div style={{ marginTop: "18px", borderTop: "1px solid #f0f0f2", paddingTop: "14px" }}>
            <b style={{ fontSize: "11px", color: "#374151", display: "block", marginBottom: "8px" }}>
              Your Support Tickets History:
            </b>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {ticketsList.map(tk => (
                <div key={tk.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f9fafb", padding: "8px 12px", borderRadius: "8px", fontSize: "11px" }}>
                  <div>
                    <span style={{ fontWeight: 700, color: "#6b21a8", marginRight: "8px" }}>{tk.id}</span>
                    <span style={{ color: "#374151" }}>{tk.subject}</span>
                  </div>
                  <span style={{
                    fontSize: "9px",
                    fontWeight: 800,
                    padding: "2px 7px",
                    borderRadius: "999px",
                    background: tk.status === "RESOLVED" ? "#dcfce7" : "#fef3c7",
                    color: tk.status === "RESOLVED" ? "#15803d" : "#92400e"
                  }}>
                    {tk.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    );
  }

  if (type === "reset_progress") {
    return (
      <Modal onClose={onClose}>
        <div className="modal-title-bar">
          <div>
            <h2 style={{ color: "#b91c1c" }}>Reset Learning Progress?</h2>
            <p>This action will reset your quiz attempt history and lecture completion percentages.</p>
          </div>
        </div>
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "14px", borderRadius: "10px", fontSize: "12px", color: "#991b1b", lineHeight: "1.6" }}>
          ⚠️ Are you sure you want to reset your study progress? Your course enrollments and subscription will remain untouched, but all test scores and watched percentages will start from zero.
        </div>
        <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
          <button className="btn primary flex-1" style={{ background: "#dc2626" }} onClick={handleResetProgress}>
            Yes, Reset All Progress
          </button>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </Modal>
    );
  }

  // Terms & Conditions / Privacy Policy Modal
  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{type === "terms" ? "Terms & Conditions" : "Privacy & Data Protection Policy"}</h2>
          <p>Official Glorious Academy Educational Platform Guidelines.</p>
        </div>
      </div>
      <div style={{ maxHeight: "340px", overflowY: "auto", fontSize: "12px", lineHeight: "1.65", color: "#4b5563" }}>
        {type === "terms" ? (
          <div>
            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>1. Student Code of Conduct</h4>
            <p>All registered students are expected to maintain respectful decorum during live classes, discussion forums, and faculty chats.</p>

            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>2. Video Lectures & Study Material Copyright</h4>
            <p>All recorded video lessons, PDF notes, mock tests, and live streams are the intellectual property of Glorious Academy. Redistribution, recording, or commercial resale without authorization is strictly prohibited.</p>

            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>3. Subscription & Access Validity</h4>
            <p>Course access is valid for the duration of the subscribed plan. Subscriptions renew on the billing cycle date and can be managed anytime from the Subscription tab.</p>

            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>4. Refund & Cancellation Policy</h4>
            <p>Any cancellation requests made within 7 days of purchase are eligible for full or partial refunds subject to platform administrative review.</p>
          </div>
        ) : (
          <div>
            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>1. Information We Collect</h4>
            <p>Glorious Academy collects your name, email, mobile number, class details, and test performance data to deliver tailored educational recommendations.</p>

            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>2. Password & Credential Encryption</h4>
            <p>All passwords are encrypted with industry-standard bcrypt hashing. Neither Glorious Academy staff nor instructors can view your plain-text password.</p>

            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>3. Data Sharing & Third Parties</h4>
            <p>We do NOT sell student data, mobile numbers, or contact records to external marketing third-parties. Your data is used exclusively for your learning progress.</p>

            <h4 style={{ color: "#1f2937", margin: "10px 0 4px" }}>4. Account Deletion & Right to Erase</h4>
            <p>Students can request complete data erasure or download their performance transcripts anytime by reaching out to our privacy officer at privacy@gloriousacademy.com.</p>
          </div>
        )}
      </div>
      <button className="btn primary full" style={{ marginTop: "16px" }} onClick={onClose}>
        Close Guidelines
      </button>
    </Modal>
  );
}
export default SettingInfoModal;
