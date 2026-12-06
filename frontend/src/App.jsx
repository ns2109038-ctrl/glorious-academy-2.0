import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { api, safeGet } from "./api";
import { demoCourses, demoRecorded, demoLive, demoQuizzes } from "./data";
import { getTeacherName, normalizeCourse } from "./utils/courseHelpers";
import { TEST_MODE_FREE_PAYMENT } from "./constants/config";
import { disconnectSocket, reconnectSocket } from "./socket";

// Common & Layout
import ErrorBoundary from "./components/common/ErrorBoundary";
import Shell from "./components/layout/Shell";
import NotFound from "./components/common/NotFound";

// Pages
import Auth from "./pages/auth/Auth";
import Dashboard from "./pages/dashboard/Dashboard";
import Courses from "./pages/courses/Courses";
import Recorded from "./pages/recorded/Recorded";
import Pdfs from "./pages/pdfs/Pdfs";
import Quizzes from "./pages/quizzes/Quizzes";
import LiveClasses from "./pages/live/LiveClasses";
import AIChat from "./pages/ai/AIChat";
import Notifications from "./pages/notifications/Notifications";
import Profile from "./pages/profile/Profile";
import Subscription from "./pages/subscription/Subscription";
import Progress from "./pages/progress/Progress";
import TeacherPanel from "./pages/teacher/TeacherPanel";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Reports from "./pages/reports/Reports";

export { TEST_MODE_FREE_PAYMENT };
export { ErrorBoundary };

function LogoutAction({ logout }) {
  useEffect(() => {
    logout();
  }, [logout]);
  return null;
}

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ga_user")) || null; } catch { return null; }
  });
  const [courses, setCourses] = useState(() => {
    try {
      const custom = JSON.parse(localStorage.getItem("ga_custom_courses") || "[]");
      const base = demoCourses.map(normalizeCourse);
      const customIds = new Set(custom.map(c => c.id));
      return [...custom, ...base.filter(b => !customIds.has(b.id))];
    } catch {
      return demoCourses.map(normalizeCourse);
    }
  });
  const [liveList, setLiveList] = useState(() => {
    try {
      const custom = JSON.parse(localStorage.getItem("ga_live_classes"));
      if (Array.isArray(custom) && custom.length > 0) {
        return custom.map(l => (l.broadcastType === "meet" ? { ...l, broadcastType: "webcam", streamUrl: "" } : l));
      }
    } catch {}
    return demoLive.map(l => ({ ...l, isLiveNow: l.id === 1, broadcastType: "webcam" }));
  });
  const [recordedList, setRecordedList] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ga_recorded_lectures"));
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return demoRecorded;
  });

  useEffect(() => {
    try {
      // Persist lectures (skip oversized data URLs only if quota exceeded)
      localStorage.setItem("ga_recorded_lectures", JSON.stringify(recordedList));
    } catch {
      try {
        const compact = recordedList.map(r =>
          typeof r.videoUrl === "string" && r.videoUrl.startsWith("data:")
            ? { ...r, videoUrl: "" }
            : r
        );
        localStorage.setItem("ga_recorded_lectures", JSON.stringify(compact));
      } catch {}
    }
  }, [recordedList]);
  const [quizList, setQuizList] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ga_quiz_list"));
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return demoQuizzes.map(q => ({
      ...q,
      subject: q.subject || (q.title.includes("Physics") ? "Physics" : q.title.includes("Economics") ? "Economics" : "Mathematics")
    }));
  });
  const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("ga_theme") || "light"; } catch { return "light"; }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("ga_theme", theme); } catch {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme(t => (t === "light" ? "dark" : "light"));
  };

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    safeGet("/courses", demoCourses).then(d => {
      if (Array.isArray(d)) {
        try {
          const custom = JSON.parse(localStorage.getItem("ga_custom_courses") || "[]");
          const backendCourses = d.map(normalizeCourse);
          const customIds = new Set(custom.map(c => c.id));
          setCourses([...custom, ...backendCourses.filter(b => !customIds.has(b.id))]);
        } catch {
          setCourses(d.map(normalizeCourse));
        }
      }
    });
    safeGet("/live", demoLive).then(d => {
      if (Array.isArray(d)) {
        try {
          const custom = JSON.parse(localStorage.getItem("ga_live_classes") || "[]");
          const backendLive = d.map(item => ({
            ...item,
            teacher: getTeacherName(item.teacher),
            date: item.startAt ? new Date(item.startAt).toLocaleDateString() : item.date || "Today",
            time: item.startAt ? new Date(item.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : item.time || "6:00 PM",
            students: item.students || 128
          }));
          const combined = [...custom, ...backendLive];
          if (combined.length > 0) {
            setLiveList(combined);
          } else {
            setLiveList(demoLive.map(l => ({ ...l, isLiveNow: l.id === 1 })));
          }
        } catch {
          if (d.length > 0) {
            setLiveList(d.map(item => ({
              ...item,
              teacher: getTeacherName(item.teacher),
              date: item.startAt ? new Date(item.startAt).toLocaleDateString() : item.date || "Today",
              time: item.startAt ? new Date(item.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : item.time || "6:00 PM",
              students: item.students || 128
            })));
          } else {
            setLiveList(demoLive.map(l => ({ ...l, isLiveNow: l.id === 1 })));
          }
        }
      }
    });
  }, []);

  const logout = () => {
    localStorage.removeItem("ga_token");
    localStorage.removeItem("ga_user");
    disconnectSocket();
    setUser(null);
  };

  if (!user) return <Auth onLogin={(u) => { reconnectSocket(); setUser(u); }} theme={theme} toggleTheme={toggleTheme} />;

  return (
    <ErrorBoundary>
      {toast && (
        <div className={`toast-box ${toast.type === "info" ? "toast-info" : "toast-success"}`}>
          <CheckCircle2 size={16} color={toast.type === "info" ? "#c084fc" : "#4ade80"} />
          <span>{toast.message}</span>
        </div>
      )}
      <Routes>
        <Route element={<Shell
          user={user}
          setUser={setUser}
          logout={logout}
          courses={courses}
          setCourses={setCourses}
          liveList={liveList}
          setLiveList={setLiveList}
          recordedList={recordedList}
          setRecordedList={setRecordedList}
          quizList={quizList}
          setQuizList={setQuizList}
          showToast={showToast}
          theme={theme}
          toggleTheme={toggleTheme}
        />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/recorded" element={<Recorded />} />
          <Route path="/pdfs" element={<Pdfs />} />
          <Route path="/quizzes" element={<Quizzes />} />
          <Route path="/live" element={<LiveClasses />} />
          <Route path="/ai" element={<AIChat />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/subscription" element={<Subscription />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/teacher" element={<TeacherPanel />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/logout" element={<LogoutAction logout={logout} />} />
          <Route path="/login" element={<LogoutAction logout={logout} />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

export default App;
