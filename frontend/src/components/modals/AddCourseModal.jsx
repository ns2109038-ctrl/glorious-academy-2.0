import React, { useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";
import { api, safeGet } from "../../api";
import { normalizeCourse } from "../../utils/courseHelpers";

export function AddCourseModal({ user, courses, initialTab = "create", onClose, onAddCourse, onEnroll }) {
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    subject: "Mathematics",
    className: "Class 12",
    board: "CBSE",
    teacher: user?.name || "Glorious Faculty",
    price: 499,
    lessons: 28,
    color: "violet",
    description: "Complete chapter-wise syllabus, video lectures, formula guides, and practice quizzes."
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);
    await onAddCourse(form);
    setLoading(false);
  };

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{tab === "create" ? "Add New Course" : "Add to Learning"}</h2>
          <p>{tab === "create" ? "Fill out course details to publish a new course instantly." : "Select an available course to enroll and begin learning."}</p>
        </div>
      </div>

      <div className="auth-tabs" style={{ marginBottom: "18px" }}>
        <button className={tab === "create" ? "active" : ""} onClick={() => setTab("create")}>
          <Plus size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} /> Create New Course
        </button>
        <button className={tab === "enroll" ? "active" : ""} onClick={() => setTab("enroll")}>
          <BookOpen size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} /> Enroll in Courses
        </button>
      </div>

      {tab === "create" ? (
        <form onSubmit={handleSubmit} className="form" style={{ marginTop: "10px" }}>
          <Input
            label="Course Title"
            value={form.title}
            onChange={v => setForm({ ...form, title: v })}
            placeholder="e.g. Class 12 Chemistry - Organic & Inorganic"
          />

          <div className="two-col">
            <label className="field">
              <span>Subject</span>
              <select
                value={form.subject}
                onChange={e => setForm({ ...form, subject: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb" }}
              >
                {["Mathematics", "Physics", "Chemistry", "Biology", "Economics", "English", "Computer Science", "Commerce", "General"].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Class / Level</span>
              <select
                value={form.className}
                onChange={e => setForm({ ...form, className: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb" }}
              >
                {["Class 10", "Class 11", "Class 12", "JEE / NEET Foundation", "Skill Development"].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="two-col">
            <label className="field">
              <span>Board</span>
              <select
                value={form.board}
                onChange={e => setForm({ ...form, board: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb" }}
              >
                {["CBSE", "GSEB", "ICSE", "State Board", "All Boards"].map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <Input
              label="Teacher / Instructor"
              value={form.teacher}
              onChange={v => setForm({ ...form, teacher: v })}
              placeholder="e.g. Prof. Sharma"
            />
          </div>

          <div className="two-col">
            <Input
              label="Course Fee (₹) — 0 for Free"
              type="number"
              value={form.price}
              onChange={v => setForm({ ...form, price: v })}
            />
            <Input
              label="Total Lessons"
              type="number"
              value={form.lessons}
              onChange={v => setForm({ ...form, lessons: v })}
            />
          </div>

          <label className="field">
            <span>Course Description</span>
            <input
              type="text"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Brief summary of what students will learn..."
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb" }}
            />
          </label>

          <label className="field">
            <span>Card Theme Color</span>
            <div className="color-swatch-row">
              {["violet", "blue", "orange", "green", "pink", "cyan"].map(col => (
                <div
                  key={col}
                  className={`color-swatch ${col} ${form.color === col ? "active" : ""}`}
                  onClick={() => setForm({ ...form, color: col })}
                  title={`Select ${col} theme`}
                />
              ))}
            </div>
          </label>

          {/* Live Preview of Course Card */}
          <div className="course-preview-box">
            <div className="course-preview-title">Live Card Preview</div>
            <div className="course-card" style={{ maxWidth: "320px", margin: "0 auto", pointerEvents: "none" }}>
              <span className="course-badge-new">NEW</span>
              <div className={`course-cover ${form.color}`}>
                <BookOpen size={30} />
                <span>{form.board || "CBSE"}</span>
              </div>
              <div className="course-body">
                <div className="course-meta">
                  <span>{form.subject}</span>
                  <span>★ 5.0</span>
                </div>
                <h3>{form.title || "Course Title Preview"}</h3>
                <p>{form.teacher || "Faculty Instructor"}</p>
                <div className="mini-progress"><i style={{ width: "20%" }} /></div>
                <div className="card-foot">
                  <b>₹{form.price || 0}</b>
                  <span style={{ fontSize: "11px", color: "#6b21a8", fontWeight: 700 }}>{form.lessons || 24} Lessons</span>
                </div>
              </div>
            </div>
          </div>

          <button className="btn primary full" style={{ marginTop: "14px", padding: "12px" }} disabled={loading}>
            {loading ? "Publishing Course..." : "✨ Publish & Add Course to Platform"}
          </button>
        </form>
      ) : (
        <div style={{ maxHeight: "350px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px" }}>
          {courses.map(c => (
            <div key={c.id} className="chapter-item">
              <div>
                <b>{c.title}</b>
                <small>{c.subject} · {c.lessons} lessons · ₹{c.price}</small>
              </div>
              <button className="btn small primary" onClick={() => onEnroll(c)}>
                Enroll Now
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
export default AddCourseModal;
