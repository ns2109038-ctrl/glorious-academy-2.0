import React from "react";
import { BookOpen, Trash2 } from "lucide-react";
import { getTeacherName } from "../../utils/courseHelpers";
import { TEST_MODE_FREE_PAYMENT } from "../../constants/config";

export function CourseCard({ c, user, onOpen, onDelete }) {
  const teacher = getTeacherName(c.teacher);
  const color = c.color || "blue";
  const progress = c.progress ?? 0;
  const rating = c.rating || "4.8";
  const coursePrice = Math.max(0, Number(c.price ?? 0));
  const hasActiveSub = user?.subscription?.status === "ACTIVE" && user?.subscription?.plan && user.subscription.plan !== "Free";
  const isPaid = TEST_MODE_FREE_PAYMENT || coursePrice === 0 || hasActiveSub || (typeof window !== "undefined" && (
    localStorage.getItem(`ga_paid_course_${c.id}`) === "true" ||
    localStorage.getItem(`ga_paid_course_${encodeURIComponent(c.title)}`) === "true"
  ));
  return (
    <article className="course-card">
      {c.isNew && <span className="course-badge-new">NEW</span>}
      {typeof onDelete === "function" && (
        <button
          className="course-delete-btn"
          title="Delete course"
          onClick={(e) => onDelete(c, e)}
        >
          <Trash2 size={14} />
        </button>
      )}
      <div className={`course-cover ${color}`}>
        <BookOpen size={32}/>
        <span>{c.board || "CBSE"}</span>
      </div>
      <div className="course-body">
        <div className="course-meta">
          <span>{c.subject}</span>
          <span>★ {rating}</span>
        </div>
        <h3>{c.title}</h3>
        <p>{teacher}</p>
        <div className="mini-progress"><i style={{width:`${progress}%`}}/></div>
        <div className="card-foot">
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <b style={{ color: "var(--purple)", fontSize: "16px" }}>
              {coursePrice === 0 ? "Free" : `₹${coursePrice}`}
            </b>
            {TEST_MODE_FREE_PAYMENT ? (
              <span className="enrolled-badge" style={{ fontSize: "9px", padding: "2px 6px", background: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0" }}>
                ✓ Free Test Mode
              </span>
            ) : coursePrice === 0 ? (
              <span className="enrolled-badge" style={{ fontSize: "9px", padding: "2px 6px" }}>✓ Free</span>
            ) : isPaid ? (
              <span className="enrolled-badge" style={{ fontSize: "9px", padding: "2px 6px" }}>✓ Unlocked</span>
            ) : (
              <span style={{ fontSize: "9px", background: "#fef2f2", color: "#dc2626", padding: "2px 6px", borderRadius: "999px", fontWeight: 700 }}>
                🔒 Locked
              </span>
            )}
          </div>
          <button
            className={`btn small ${isPaid ? "primary" : "secondary"}`}
            onClick={onOpen}
            style={!isPaid ? { background: "#7e22ce", color: "#fff", borderColor: "#7e22ce" } : {}}
          >
            {TEST_MODE_FREE_PAYMENT || isPaid ? "Open Course" : `🔒 Pay ₹${coursePrice} to Unlock`}
          </button>
        </div>
      </div>
    </article>
  );
}
export default CourseCard;
