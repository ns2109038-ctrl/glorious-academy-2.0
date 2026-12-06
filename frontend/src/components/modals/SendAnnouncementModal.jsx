import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Send, Target } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";

export function SendAnnouncementModal({ onClose, onSend }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [link, setLink] = useState("/dashboard");

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSend({
      id: Date.now(),
      title: title.trim(),
      time: "Just now",
      unread: true,
      category,
      link
    });
  };

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>📢 Broadcast New Announcement</h2>
          <p>Send an immediate alert or update to all students and faculty.</p>
        </div>
      </div>
      <form onSubmit={submit} className="form">
        <Input
          label="Announcement / Notification Title"
          value={title}
          onChange={v => setTitle(v)}
          placeholder="e.g. Special Physics Doubt Solving Class Tomorrow at 11 AM"
          required
        />
        <div className="field">
          <span>Category</span>
          <select
            value={category}
            onChange={e => {
              const c = e.target.value;
              setCategory(c);
              if (c === "live") setLink("/live");
              else if (c === "notes") setLink("/notes");
              else if (c === "quiz") setLink("/quizzes");
              else if (c === "payment") setLink("/subscription");
              else setLink("/dashboard");
            }}
            style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "#fff" }}
          >
            <option value="general">📢 General Announcement</option>
            <option value="live">📹 Live Class Notice</option>
            <option value="notes">📄 PDF & Notes Available</option>
            <option value="quiz">📝 New Quiz / Test Alert</option>
            <option value="payment">💳 Subscription / Payment</option>
          </select>
        </div>
        <div className="field">
          <span>Target Action Link</span>
          <select
            value={link}
            onChange={e => setLink(e.target.value)}
            style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "#fff" }}
          >
            <option value="/live">🔴 Live Classes (/live)</option>
            <option value="/notes">📄 PDF & Notes (/notes)</option>
            <option value="/quizzes">📝 Quizzes & Tests (/quizzes)</option>
            <option value="/courses">📚 Courses Library (/courses)</option>
            <option value="/subscription">💳 Subscription (/subscription)</option>
            <option value="/dashboard">📊 Dashboard (/dashboard)</option>
          </select>
        </div>
        <button className="btn primary full" type="submit" style={{ marginTop: "10px" }}>
          📢 Broadcast Notification Now
        </button>
      </form>
    </Modal>
  );
}
export default SendAnnouncementModal;
