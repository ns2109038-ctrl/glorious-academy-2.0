import React, { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { BookOpen, ClipboardCheck, Sparkles, ChevronRight, Clock, CheckCircle2, CalendarDays, ArrowUpRight } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import Stat from "../../components/common/Stat";
import CourseRow from "./CourseRow";
import CourseDetailsModal from "../../components/modals/CourseDetailsModal";
import LiveRoomModal from "../../components/modals/LiveRoomModal";
import { getTeacherName } from "../../utils/courseHelpers";

export function Dashboard() {
  const { user, courses, liveList, recordedList, setRecordedList, showToast } = useOutletContext();
  const [activeCourse, setActiveCourse] = useState(null);
  const [activeLive, setActiveLive] = useState(null);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <div style={{
        background: "var(--accent-gradient)",
        borderRadius: "var(--radius-xl)",
        padding: "26px 30px",
        color: "#ffffff",
        marginBottom: "26px",
        position: "relative",
        overflow: "hidden",
        boxShadow: "var(--shadow-accent)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "20px"
      }}>
        <div style={{ zIndex: 2, maxWidth: "620px" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "rgba(255, 255, 255, 0.2)",
            backdropFilter: "blur(8px)",
            padding: "4px 12px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 800,
            letterSpacing: "0.5px",
            marginBottom: "10px",
            textTransform: "uppercase"
          }}>
            <Sparkles size={14} color="#fde047" /> AI-Powered Academic Hub
          </div>
          <h2 style={{ margin: "0 0 8px", fontSize: "26px", color: "#ffffff", fontFamily: "var(--font-heading)" }}>
            {greeting}, {user?.name?.split(" ")[0] || "Student"}! 👋
          </h2>
          <p style={{ margin: 0, fontSize: "13.5px", opacity: 0.9, lineHeight: 1.6 }}>
            Welcome to your premium learning portal. Explore CBSE/GSEB courses, attend live interactive lectures, or ask doubt questions to our AI assistant.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", zIndex: 2, flexWrap: "wrap" }}>
          <Link className="btn" to="/ai" style={{ background: "#ffffff", color: "var(--purple)", fontWeight: 800 }}>
            <Sparkles size={16} /> Ask AI Doubts
          </Link>
          <Link className="btn" to="/courses" style={{ background: "rgba(255, 255, 255, 0.2)", color: "#ffffff", border: "1px solid rgba(255, 255, 255, 0.4)" }}>
            Explore Courses <ArrowUpRight size={16} />
          </Link>
        </div>
        <div style={{
          position: "absolute",
          right: "-40px",
          top: "-40px",
          width: "240px",
          height: "240px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255, 255, 255, 0.2), transparent 70%)",
          pointerEvents: "none"
        }} />
      </div>

      <div className="stats-grid">
        <Stat label="Courses Enrolled" value={String(courses.length)} icon={BookOpen} trend="+1 this month"/>
        <Stat label="Classes Completed" value="38" icon={CheckCircle2} trend="+8 this week"/>
        <Stat label="Learning Hours" value="46.5h" icon={Clock} trend="+12%"/>
        <Stat label="Average Quiz Score" value="88%" icon={ClipboardCheck} trend="+5%"/>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div><h3>Continue Learning</h3><p>Pick up where you left off.</p></div>
            <Link to="/courses">View all <ChevronRight size={16}/></Link>
          </div>
          <div className="course-list">
            {courses.slice(0,3).map(c => (
              <div key={c.id} onClick={() => setActiveCourse(c)} style={{ cursor: "pointer" }}>
                <CourseRow c={c}/>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div><h3>Upcoming Live Classes</h3><p>Don't miss your next session.</p></div>
            <Link to="/live">Calendar <CalendarDays size={16}/></Link>
          </div>
          {liveList.slice(0, 3).map(x => (
            <div
              className="live-row"
              key={x.id}
              onClick={() => setActiveLive(x)}
              style={{ cursor: "pointer" }}
              title="Click to join this class"
            >
              <div className="live-date"><b>{x.date === "Today" ? "19" : "20"}</b><span>SEP</span></div>
              <div className="flex-1">
                <b>{x.title}</b>
                <small>{getTeacherName(x.teacher)} · {x.time}</small>
              </div>
              <button className="btn small primary" style={{ padding: "5px 10px", fontSize: "10px" }}>
                Join Live
              </button>
            </div>
          ))}
        </section>
      </div>
      <section className="panel">
        <div className="panel-head"><div><h3>Recent Activity</h3><p>Your latest learning activity.</p></div></div>
        <div className="activity-list">
          {["Completed Quadratic Equations - Part 1","Downloaded Physics Formula Notes","Scored 92% in Economics Chapter 3","Joined Live Doubt Session"].map((x,i)=>(
            <div className="activity" key={x}>
              <div className="activity-dot"><CheckCircle2 size={16}/></div>
              <div><b>{x}</b><small>{i+1} day{i===0?"":"s"} ago</small></div>
            </div>
          ))}
        </div>
      </section>

      {activeCourse && (
        <CourseDetailsModal
          course={activeCourse}
          user={user}
          recordedList={recordedList}
          setRecordedList={setRecordedList}
          showToast={showToast}
          onClose={() => setActiveCourse(null)}
          onEnroll={(c) => {
            showToast(`Enrolled in ${c.title}! Ready to learn.`);
            setActiveCourse(null);
          }}
        />
      )}

      {activeLive && (
        <LiveRoomModal
          session={activeLive}
          onClose={() => setActiveLive(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
export default Dashboard;
