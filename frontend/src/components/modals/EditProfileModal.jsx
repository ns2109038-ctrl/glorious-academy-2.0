import React, { useState } from "react";
import { Upload, Camera, Target, CheckCircle } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";
import { api } from "../../api";

export function EditProfileModal({ user, onClose, onSave }) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "+91 98765 43210");
  const [className, setClassName] = useState(user?.className || "Class 12");
  const [board, setBoard] = useState(user?.board || "CBSE");
  const [targetExam, setTargetExam] = useState(user?.targetExam || "JEE / NEET 2026");
  const [city, setCity] = useState(user?.city || "Kota, Rajasthan");
  const [bio, setBio] = useState(user?.bio || "Aiming for 95%+ in Board & Competitive Exams 🎯");
  const [avatarEmoji, setAvatarEmoji] = useState(user?.avatarEmoji || "🎓");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setAvatarUrl(evt.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...user,
      name,
      email,
      phone,
      className,
      board,
      targetExam,
      city,
      bio,
      avatarEmoji,
      avatarUrl
    });
  };

  const emojiOptions = ["🎓", "🚀", "🔬", "💡", "📚", "⚡", "🏆", "🎯", "🌟", "💻"];

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>Edit Student Profile</h2>
          <p>Update your personal identity, photo, class, and target examination details.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form">
        {/* Photo and Emoji Avatar Selection */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "12px", background: "#fbfbfe", borderRadius: "12px", border: "1px solid #f0f0f3" }}>
          <div style={{ position: "relative", width: "64px", height: "64px", borderRadius: "50%", overflow: "hidden", border: "2px solid #e9d5ff", display: "grid", placeItems: "center", background: "#f3e8ff", flexShrink: 0 }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar Preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <span style={{ fontSize: "28px" }}>{avatarEmoji}</span>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#374151", display: "block", marginBottom: "4px" }}>
              Upload Photo or Choose Avatar Emoji:
            </span>
            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap", marginBottom: "6px" }}>
              {emojiOptions.map(em => (
                <button
                  type="button"
                  key={em}
                  onClick={() => { setAvatarEmoji(em); setAvatarUrl(""); }}
                  style={{
                    fontSize: "16px",
                    padding: "4px 6px",
                    borderRadius: "6px",
                    background: avatarEmoji === em && !avatarUrl ? "#f3e8ff" : "#fff",
                    border: avatarEmoji === em && !avatarUrl ? "1.5px solid #7e22ce" : "1px solid #e5e7eb"
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
            <label className="btn small secondary" style={{ cursor: "pointer", display: "inline-flex" }}>
              <Camera size={13}/> <span>Upload from Device</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: "none" }} />
            </label>
            {avatarUrl && (
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setAvatarUrl("")}
                style={{ marginLeft: "8px", color: "#dc2626" }}
              >
                Remove Photo
              </button>
            )}
          </div>
        </div>

        <div className="two-col">
          <Input label="Full Name" value={name} onChange={setName} required />
          <Input label="Email Address" type="email" value={email} onChange={setEmail} required />
        </div>

        <div className="two-col">
          <Input label="Mobile / WhatsApp" value={phone} onChange={setPhone} placeholder="+91 98765 43210" />
          <Input label="City / State" value={city} onChange={setCity} placeholder="e.g. Kota, Rajasthan" />
        </div>

        <div className="two-col">
          <label className="field">
            <span>Class / Grade</span>
            <select
              value={className}
              onChange={e => setClassName(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb", fontSize: "12px" }}
            >
              <option value="Class 9">Class 9</option>
              <option value="Class 10">Class 10 (Board)</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12 (Board)</option>
              <option value="Dropper / Target Batch">Dropper / Target Batch</option>
            </select>
          </label>

          <label className="field">
            <span>Education Board</span>
            <select
              value={board}
              onChange={e => setBoard(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb", fontSize: "12px" }}
            >
              <option value="CBSE">CBSE Board</option>
              <option value="ICSE / ISC">ICSE / ISC Board</option>
              <option value="UP Board">UP State Board</option>
              <option value="Bihar Board">Bihar State Board</option>
              <option value="Rajasthan Board">Rajasthan Board (RBSE)</option>
              <option value="Maharashtra Board">Maharashtra Board</option>
              <option value="Other Board">Other State / National Board</option>
            </select>
          </label>
        </div>

        <label className="field">
          <span>Target Competitive Exam / Stream</span>
          <select
            value={targetExam}
            onChange={e => setTargetExam(e.target.value)}
            style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb", fontSize: "12px" }}
          >
            <option value="JEE Main & Advanced 2026">JEE Main & Advanced 2026 (Engineering)</option>
            <option value="NEET-UG 2026">NEET-UG 2026 (Medical)</option>
            <option value="CBSE 12th Board 95%+">CBSE 12th Board Exam (95%+ Target)</option>
            <option value="Foundation Class 9-10 (NTSE/Olympiad)">Foundation Class 9-10 (NTSE / Olympiad)</option>
            <option value="Commerce & CA Foundation">Commerce & CA Foundation</option>
            <option value="Arts & Humanities">Arts & Humanities</option>
          </select>
        </label>

        <label className="field">
          <span>Academic Bio / Learning Goal</span>
          <textarea
            rows={2}
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="e.g. Targeting 99+ percentile in JEE & securing admission into top IITs!"
            style={{ width: "100%", borderRadius: "9px", border: "1px solid #e5e7eb", padding: "8px 10px", fontSize: "12px" }}
          />
        </label>

        <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
          <button className="btn primary flex-1" type="submit">
            <CheckCircle size={16}/> Save Profile Details
          </button>
          <button className="btn secondary" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
export default EditProfileModal;
