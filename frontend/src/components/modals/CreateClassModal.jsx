import React, { useState } from "react";
import { Radio, Video, Mic, Camera } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";
import { getTeacherName } from "../../utils/courseHelpers";

export function CreateClassModal({ onClose, onCreate, initialTeacher = "" }) {
  const [form, setForm] = useState({
    title: "",
    teacher: initialTeacher || "Dr. Priya Shah",
    broadcastType: "webcam", // "webcam" | "youtube" | "meet" | "interactive"
    streamUrl: "",
    isLiveNow: true,
    date: "Today",
    time: "7:00 PM"
  });

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const newSession = {
      id: "live_" + Date.now(),
      title: form.title.trim(),
      teacher: form.teacher.trim() || "Faculty Instructor",
      broadcastType: form.broadcastType,
      streamUrl: form.streamUrl ? form.streamUrl.trim() : "",
      isLiveNow: form.isLiveNow,
      date: form.isLiveNow ? "Today" : form.date,
      time: form.isLiveNow ? "🔴 In Progress" : form.time,
      students: form.isLiveNow ? 84 : 0,
      isCustom: true
    };
    onCreate(newSession);
  };

  return (
    <Modal onClose={onClose} size="lg">
      <div className="modal-title-bar">
        <div>
          <h2>🔴 Start Direct Live Class</h2>
          <p>Real-time in-app video lecture with Camera, Microphone, Screen Sharing & Live Doubts.</p>
        </div>
      </div>
      <form onSubmit={submit} className="form">
        <Input
          label="Class / Topic Title *"
          value={form.title}
          onChange={v => setForm({ ...form, title: v })}
          placeholder="e.g. Physics - Thermodynamics Doubts & Revision"
          required
        />
        <Input
          label="Teacher / Instructor Name"
          value={form.teacher}
          onChange={v => setForm({ ...form, teacher: v })}
          placeholder="e.g. Dr. Priya Shah"
        />

        <div style={{ margin: "14px 0 6px" }}>
          <label style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-heading)", display: "block", marginBottom: "8px" }}>
            Classroom Broadcast Mode
          </label>
          <div className="broadcast-type-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div
              className={`broadcast-type-card ${form.broadcastType === "webcam" ? "active" : ""}`}
              onClick={() => setForm({ ...form, broadcastType: "webcam" })}
            >
              <div className="broadcast-type-icon"><Video size={20}/></div>
              <span className="broadcast-type-title">Live Video & Audio</span>
              <span className="broadcast-type-desc">Real Camera, Mic & Screen Share (In-App)</span>
            </div>
            <div
              className={`broadcast-type-card ${form.broadcastType === "interactive" ? "active" : ""}`}
              onClick={() => setForm({ ...form, broadcastType: "interactive" })}
            >
              <div className="broadcast-type-icon"><Radio size={20}/></div>
              <span className="broadcast-type-title">Interactive Digital Studio</span>
              <span className="broadcast-type-desc">Live Audio, Whiteboard & Doubts</span>
            </div>
          </div>
        </div>

        {form.broadcastType === "youtube" && (
          <Input
            label="YouTube Live Stream URL or Video ID"
            value={form.streamUrl}
            onChange={v => setForm({ ...form, streamUrl: v })}
            placeholder="https://www.youtube.com/watch?v=... or Video ID"
            required
          />
        )}

        <div style={{ margin: "10px 0 14px", background: "var(--card-subtle)", padding: "14px", borderRadius: "12px", border: "1px solid var(--border)" }}>
          <label style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-heading)", display: "block", marginBottom: "8px" }}>
            When to Broadcast?
          </label>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", cursor: "pointer", fontWeight: form.isLiveNow ? 700 : 500, color: form.isLiveNow ? "var(--red)" : "var(--muted)" }}>
              <input
                type="radio"
                name="scheduleType"
                checked={form.isLiveNow}
                onChange={() => setForm({ ...form, isLiveNow: true })}
              />
              🔴 Go Live Right Now
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", cursor: "pointer", fontWeight: !form.isLiveNow ? 700 : 500, color: !form.isLiveNow ? "var(--purple)" : "var(--muted)" }}>
              <input
                type="radio"
                name="scheduleType"
                checked={!form.isLiveNow}
                onChange={() => setForm({ ...form, isLiveNow: false })}
              />
              🗓️ Schedule for Later
            </label>
          </div>
        </div>

        {!form.isLiveNow && (
          <div className="two-col">
            <Input label="Date" value={form.date} onChange={v => setForm({ ...form, date: v })} placeholder="e.g. Tomorrow or 21 Sep" />
            <Input label="Time" value={form.time} onChange={v => setForm({ ...form, time: v })} placeholder="e.g. 7:00 PM" />
          </div>
        )}

        <button className="btn primary full" type="submit" style={{ marginTop: "10px", padding: "12px" }}>
          {form.isLiveNow ? "🔴 Start Live Broadcast Now" : "🗓️ Schedule Live Class"}
        </button>
      </form>
    </Modal>
  );
}
export default CreateClassModal;
