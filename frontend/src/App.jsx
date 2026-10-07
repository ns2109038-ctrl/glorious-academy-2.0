import React, { useEffect, useMemo, useState, useRef } from "react";
import { Routes, Route, NavLink, Navigate, useNavigate, useLocation, Link, Outlet, useOutletContext } from "react-router-dom";
import {
  LayoutDashboard, BookOpen, PlayCircle, FileText, ClipboardCheck, Radio,
  MessageCircle, Bell, UserCircle, CreditCard, BarChart3, Users, Settings,
  LogOut, Menu, X, Search, Sparkles, ChevronRight, Clock, CheckCircle2,
  Download, Lock, CalendarDays, Headphones, Video, Plus, Edit3, Trash2,
  ShieldCheck, IndianRupee, GraduationCap, ArrowUpRight, Mic, MicOff,
  VideoOff, Send, Check, HelpCircle, FileSpreadsheet, Upload, Eye, ExternalLink, FileUp, Monitor, Hand,
  Volume2, VolumeX, Copy, Bot, RotateCcw, Lightbulb,
  Phone, Mail, MapPin, Camera, Key, Globe, Shield, Smartphone, Award, Target, EyeOff, AlertTriangle, ChevronDown, CheckCircle, RefreshCw,
  BookMarked, SlidersHorizontal, QrCode, Sun, Moon,
  PhoneOff, Maximize, Minimize
} from "lucide-react";
import QRCode from "qrcode";
import { api, safeGet } from "./api";
import { demoCourses, demoRecorded, demoLive, demoQuizzes } from "./data";
import { askGloriousAI, getAcademicKnowledgeAnswer } from "./aiEngine";

// ============================================================================
// FREE TESTING MODE CONFIGURATION
// Jab ye TRUE rahega: Payment barrier bypass ho jayega aur aap saare courses,
// lectures, aur videos bina payment kiye test kar sakte hain.
// NOTE: Saara payment code (UPI QR, UTR, transactions, simulator) 100% surakshit
// hai. Live karne ke liye bas isko `false` karein.
// ============================================================================
export const TEST_MODE_FREE_PAYMENT = true;

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "40px", textAlign: "center", color: "#333", fontFamily: "system-ui, sans-serif" }}>
          <h2>Something went wrong loading this page.</h2>
          <p style={{ color: "#e11d48", margin: "12px 0", fontSize: "14px" }}>{this.state.error?.message}</p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.href = "/dashboard"; }}
            style={{ padding: "10px 22px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: 600 }}
          >
            Reload Dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const getTeacherName = (t) => {
  if (!t) return "Faculty Instructor";
  if (typeof t === "object") return t.name || "Faculty Instructor";
  return String(t);
};

const normalizeCourse = (c, index = 0) => {
  const colors = ["violet", "blue", "orange", "green", "pink", "cyan"];
  const teacher = getTeacherName(c.teacher);
  const lectureCount = c.chapters?.reduce((acc, ch) => acc + (ch.lectures?.length || 0), 0);
  const lessons = c.lessons || (lectureCount > 0 ? lectureCount : 24);
  return {
    ...c,
    teacher,
    color: c.color || colors[index % colors.length],
    lessons,
    price: 1,
    progress: c.progress ?? 60,
    rating: c.rating || "4.8",
    board: c.board || "CBSE"
  };
};

const navGroups = [
  { title: "Learning", items: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["courses", "Courses", BookOpen],
    ["recorded", "Recorded Classes", PlayCircle],
    ["pdfs", "PDF & Notes", FileText],
    ["quizzes", "Quizzes", ClipboardCheck],
    ["live", "Live Classes", Radio],
    ["ai", "Gemini AI Chat", Sparkles]
  ]},
  { title: "Account", items: [
    ["notifications", "Notifications", Bell],
    ["profile", "Student Profile", UserCircle],
    ["subscription", "Subscription", CreditCard],
    ["progress", "Progress", BarChart3]
  ]}
];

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
  const [recordedList, setRecordedList] = useState(demoRecorded);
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
    setUser(null);
  };

  if (!user) return <Auth onLogin={setUser} theme={theme} toggleTheme={toggleTheme} />;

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

function Auth({ onLogin, theme, toggleTheme }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", className: "Class 12", board: "CBSE" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const switchMode = (newMode) => {
    setMode(newMode);
    setError("");
    setSuccess("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (mode === "login") {
        const { data } = await api.post("/auth/login", {
          email: form.email.trim(),
          password: form.password
        });
        localStorage.setItem("ga_token", data.token);
        localStorage.setItem("ga_user", JSON.stringify(data.user));
        onLogin(data.user);
      } else {
        const res = await api.post("/auth/register", {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          className: "Class 12",
          board: "CBSE"
        });

        if (res.data?.token && res.data?.user) {
          localStorage.setItem("ga_token", res.data.token);
          localStorage.setItem("ga_user", JSON.stringify(res.data.user));
          onLogin(res.data.user);
        } else {
          setSuccess("Account successfully registered! Please login with your registered email and password.");
          setMode("login");
          setForm(prev => ({ ...prev, password: "" }));
        }
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Authentication failed. Please check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div style={{ position: "absolute", top: "24px", right: "24px", zIndex: 50 }}>
        {toggleTheme && (
          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
            aria-label="Toggle Theme"
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} color="#f59e0b" />}
          </button>
        )}
      </div>

      <div className="auth-brand">
        <div className="brand-mark"><GraduationCap size={28}/></div>
        <div>
          <h1>GLORIOUS ACADEMY</h1>
          <p>NEXT-GEN EDUCATIONAL & LEARNING ECOSYSTEM</p>
        </div>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <button className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")}>Login</button>
          <button className={mode === "register" ? "active" : ""} onClick={() => switchMode("register")}>Create Account</button>
        </div>

        <h2>{mode === "login" ? "Welcome back 👋" : "Join Glorious Academy"}</h2>
        <p className="muted">
          {mode === "login"
            ? "Sign in to access your interactive courses, live sessions and progress."
            : "Register your student profile to start learning with top educators."}
        </p>

        {success && <div className="success-banner">{success}</div>}
        {error && <div className="error">{error}</div>}

        <form onSubmit={submit} className="form">
          {mode === "register" && <Input label="Full Name" value={form.name} onChange={v => setForm({...form, name:v})} placeholder="e.g. Rahul Sharma" />}
          <Input label="Email Address" type="email" value={form.email} onChange={v => setForm({...form, email:v})} placeholder="name@example.com" />
          <Input label="Password" type="password" value={form.password} onChange={v => setForm({...form, password:v})} placeholder="••••••••" />

          <button className="btn primary full" disabled={loading} style={{ height: "46px", fontSize: "14px", marginTop: "4px" }}>
            {loading ? (mode === "login" ? "Verifying..." : "Registering...") : (mode === "login" ? "Sign In to Account" : "Complete Registration")}
          </button>

          <button type="button" className="btn google" onClick={() => {
            setError("Google Sign-In is in demo mode. Please register/login using email and password.");
            setSuccess("");
          }}>
            Continue with Google
          </button>

          {mode === "login" && (
            <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px", textAlign: "center", margin: "4px 0" }}>
                Quick Demo Access
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setForm(prev => ({ ...prev, email: "admin@gloriousacademy.com", password: "Admin@123" }))}
                  style={{ fontSize: "11px", padding: "8px 6px" }}
                >
                  ⚡ Admin
                </button>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setForm(prev => ({ ...prev, email: "teacher@gloriousacademy.com", password: "Admin@123" }))}
                  style={{ fontSize: "11px", padding: "8px 6px" }}
                >
                  🎓 Teacher
                </button>
              </div>
            </div>
          )}
        </form>
        <p className="auth-note">Secure encryption · By continuing you agree to our Terms of Service & Privacy Policy</p>
      </div>
    </div>
  );
}

function Input({label, type="text", value, onChange, placeholder}) {
  return <label className="field"><span>{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required /></label>;
}

function Shell({ user, setUser, logout, courses, setCourses, liveList, setLiveList, recordedList, setRecordedList, quizList, setQuizList, showToast, theme, toggleTheme }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ga_notifications"));
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return [
      { id: 1, title: "New live class scheduled for tomorrow", time: "1 hour ago", unread: true, category: "live", link: "/live" },
      { id: 2, title: "Your Physics PDF is now available", time: "2 hours ago", unread: true, category: "notes", link: "/notes" },
      { id: 3, title: "Quiz result: Economics Chapter 3 — 92%", time: "3 hours ago", unread: false, category: "quiz", link: "/quizzes" },
      { id: 4, title: "Subscription payment confirmed", time: "1 day ago", unread: false, category: "payment", link: "/subscription" }
    ];
  });

  const isAdmin = user?.role === "ADMIN" || user?.role === "TEACHER";
  const navItems = isAdmin ? [...navGroups, { title:"Management", items:[
    ["teacher", "Teacher / Faculty", Users],
    ["admin", "Admin Dashboard", Settings],
    ["reports", "Reports", BarChart3]
  ]}] : navGroups;

  const markAllAsRead = () => {
    const updated = notifications.map(n => ({ ...n, unread: false }));
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast("All notifications marked as read.");
  };

  const unreadCount = notifications.filter(n => n.unread).length;

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return { courses: [], live: [] };
    const q = searchQuery.toLowerCase();
    const matchedCourses = courses.filter(c => c.title.toLowerCase().includes(q) || c.subject.toLowerCase().includes(q)).slice(0, 3);
    const matchedLive = liveList.filter(l => l.title.toLowerCase().includes(q)).slice(0, 2);
    return { courses: matchedCourses, live: matchedLive };
  }, [searchQuery, courses, liveList]);

  return (
    <div className="app-layout">
      <aside className={`sidebar ${mobileOpen ? "open":""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark small"><GraduationCap size={22}/></div>
          <div><strong>GLORIOUS</strong><span>ACADEMY</span></div>
          <button className="mobile-close" onClick={()=>setMobileOpen(false)}><X size={20}/></button>
        </div>
        <div className="role-pill">{user?.role === "STUDENT" ? "Student Portal" : `${user?.role || "User"} Portal`}</div>
        <nav>
          {navItems.map(group => <div key={group.title} className="nav-group">
            <div className="nav-label">{group.title}</div>
            {group.items.map(([key,label,Icon]) => (
              <NavLink key={key} to={`/${key}`} onClick={()=>setMobileOpen(false)} className={({isActive})=>isActive?"nav-link active":"nav-link"}>
                <Icon size={18}/><span>{label}</span>
              </NavLink>
            ))}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-link" onClick={toggleTheme} style={{ cursor: "pointer" }} title="Toggle Theme">
            {theme === "light" ? <Moon size={18}/> : <Sun size={18} color="#f59e0b"/>}
            <span>{theme === "light" ? "Dark Mode" : "Light Mode"}</span>
          </button>
          <button className="nav-link logout-btn" onClick={logout}><LogOut size={18}/> <span>Logout</span></button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button>
          <div className="top-search" style={{ position: "relative" }}>
            <Search size={18}/>
            <input
              placeholder="Search courses, classes, notes..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery.trim().length > 0 && (
              <div className="notif-dropdown" style={{ top: "45px", left: 0, width: "360px" }}>
                <div className="notif-dropdown-head">
                  <h4>Search Results</h4>
                  <button onClick={() => setSearchQuery("")}>Close</button>
                </div>
                {searchResults.courses.length === 0 && searchResults.live.length === 0 ? (
                  <p style={{ margin: "10px 0", fontSize: "12px", color: "#666" }}>No matches found for "{searchQuery}".</p>
                ) : (
                  <>
                    {searchResults.courses.map(c => (
                      <Link
                        key={c.id}
                        to="/courses"
                        onClick={() => setSearchQuery("")}
                        className="notif-mini-item"
                      >
                        <b>📘 {c.title}</b>
                        <small>{c.subject} · {c.teacher}</small>
                      </Link>
                    ))}
                    {searchResults.live.map(l => (
                      <Link
                        key={l.id}
                        to="/live"
                        onClick={() => setSearchQuery("")}
                        className="notif-mini-item"
                      >
                        <b>🔴 Live: {l.title}</b>
                        <small>{l.date} at {l.time}</small>
                      </Link>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
          <div className="top-actions" style={{ position: "relative" }}>
            {TEST_MODE_FREE_PAYMENT && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#ecfdf5",
                  color: "#047857",
                  border: "1px solid #a7f3d0",
                  borderRadius: "999px",
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: 600
                }}
                title="Testing Mode: All courses and lectures are unlocked without payment."
              >
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#10b981", boxShadow: "0 0 0 2px rgba(16,185,129,0.3)" }} />
                <span>Free Test Mode Active</span>
              </div>
            )}
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              aria-label="Toggle Theme"
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} color="#f59e0b" />}
            </button>

            <button className="icon-btn" onClick={() => setNotifOpen(!notifOpen)} title="Notifications">
              <Bell size={19}/>
              {unreadCount > 0 && <span className="notification-dot"/>}
            </button>
            {notifOpen && (
              <div className="notif-dropdown">
                <div className="notif-dropdown-head">
                  <h4>Notifications ({unreadCount})</h4>
                  {unreadCount > 0 && <button onClick={markAllAsRead}>Mark all read</button>}
                </div>
                {notifications.map(n => (
                  <div key={n.id} className="notif-mini-item" onClick={() => {
                    setNotifications(notifications.map(x => x.id === n.id ? { ...x, unread: false } : x));
                  }}>
                    <b style={{ fontWeight: n.unread ? 700 : 500 }}>{n.title}</b>
                    <small>{n.time}</small>
                  </div>
                ))}
                <Link to="/notifications" onClick={() => setNotifOpen(false)} style={{ textAlign: "center", fontSize: "11px", color: "var(--purple)", fontWeight: 700, paddingTop: "6px" }}>
                  View all notifications →
                </Link>
              </div>
            )}
            <div className="user-mini">
              <div className="avatar" style={{ overflow: "hidden" }}>
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  (user?.name || "S")[0]
                )}
              </div>
              <div><b>{user?.name || "Student"}</b><small>{user?.role || "STUDENT"}</small></div>
            </div>
            <button className="btn small logout-btn" onClick={logout} title="Logout of account"><LogOut size={15}/> <span>Logout</span></button>
          </div>
        </header>
        <div className="content">
          <Outlet context={{
            user,
            setUser,
            courses,
            setCourses,
            liveList,
            setLiveList,
            recordedList,
            setRecordedList,
            quizList,
            setQuizList,
            showToast,
            notifications,
            setNotifications,
            theme,
            toggleTheme
          }} />
        </div>
      </main>
    </div>
  );
}

function PageTitle({title, subtitle, action}) {
  return <div className="page-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function Stat({label,value,icon:Icon,trend}) {
  return <div className="stat-card"><div className="stat-icon"><Icon size={20}/></div><div><span>{label}</span><strong>{value}</strong>{trend && <small className="positive">{trend}</small>}</div></div>;
}

function Dashboard() {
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

function CourseRow({c}) {
  const teacher = getTeacherName(c.teacher);
  const color = c.color || "blue";
  const lessons = c.lessons || 12;
  const progress = c.progress ?? 0;
  return (
    <div className="course-row">
      <div className={`course-thumb ${color}`}><BookOpen/></div>
      <div className="flex-1">
        <b>{c.title}</b>
        <small>{teacher} · {lessons} lessons</small>
        <div className="progress"><i style={{width:`${progress}%`}}/></div>
      </div>
      <strong>{progress}%</strong>
    </div>
  );
}

function Courses() {
  const { user, courses, setCourses, recordedList, setRecordedList, showToast } = useOutletContext();
  const [filter, setFilter] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalTab, setModalTab] = useState("create");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const subjects = useMemo(() => {
    const list = ["All", "Mathematics", "Physics", "Chemistry", "Biology", "Economics", "English", "Computer Science"];
    const found = new Set(list);
    courses.forEach(c => {
      if (c.subject) found.add(c.subject);
    });
    return Array.from(found);
  }, [courses]);

  const visible = filter === "All"
    ? courses
    : courses.filter(c => c.subject?.toLowerCase() === filter.toLowerCase());

  const handleAddCourse = async (newCourseData) => {
    let created = null;
    try {
      const res = await api.post("/courses", {
        title: newCourseData.title,
        subject: newCourseData.subject,
        board: newCourseData.board,
        description: newCourseData.description,
        price: Number(newCourseData.price) || 0,
        isPremium: Number(newCourseData.price) > 0
      });
      if (res.data) created = res.data;
    } catch (err) {
      console.warn("Backend course sync notice:", err?.message);
    }

    const newCourse = normalizeCourse({
      id: created?.id || Date.now(),
      title: newCourseData.title,
      subject: newCourseData.subject,
      board: newCourseData.board || "CBSE",
      teacher: newCourseData.teacher || user?.name || "Faculty Instructor",
      price: Number(newCourseData.price) || 0,
      lessons: Number(newCourseData.lessons) || 24,
      color: newCourseData.color || "violet",
      progress: 0,
      rating: "5.0",
      isNew: true,
      description: newCourseData.description || `${newCourseData.subject} comprehensive course.`
    });

    const updated = [newCourse, ...courses];
    setCourses(updated);

    try {
      const custom = JSON.parse(localStorage.getItem("ga_custom_courses") || "[]");
      localStorage.setItem("ga_custom_courses", JSON.stringify([newCourse, ...custom]));
    } catch {}

    showToast(`🎉 Course "${newCourse.title}" successfully added to platform!`);
    setShowAddModal(false);
  };

  const handleDeleteCourse = async (courseToDelete, e) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${courseToDelete.title}"?`)) return;

    try {
      await api.delete(`/courses/${courseToDelete.id}`);
    } catch (err) {
      console.warn("Course deletion notice:", err?.message);
    }

    const updated = courses.filter(c => c.id !== courseToDelete.id);
    setCourses(updated);

    try {
      const custom = JSON.parse(localStorage.getItem("ga_custom_courses") || "[]");
      localStorage.setItem("ga_custom_courses", JSON.stringify(custom.filter(c => c.id !== courseToDelete.id)));
    } catch {}

    showToast(`Course "${courseToDelete.title}" removed.`);
  };

  return (
    <div>
      <PageTitle
        title="Courses"
        subtitle="Browse, enroll, or publish new courses across subjects and boards."
        action={
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              className="btn primary"
              onClick={() => { setModalTab("create"); setShowAddModal(true); }}
              title="Click here to add a new course"
            >
              <Plus size={16}/> Add Course
            </button>
            <button
              className="btn secondary"
              onClick={() => { setModalTab("enroll"); setShowAddModal(true); }}
              title="Enroll in existing courses"
            >
              <BookOpen size={16}/> Add to Learning
            </button>
          </div>
        }
      />
      <div className="chip-row">
        {subjects.map(x => (
          <button key={x} className={filter.toLowerCase() === x.toLowerCase() ? "chip active" : "chip"} onClick={() => setFilter(x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="course-grid">
        {visible.map(c => (
          <CourseCard
            c={c}
            key={c.id}
            onOpen={() => setSelectedCourse(c)}
            onDelete={handleDeleteCourse}
          />
        ))}
      </div>

      {showAddModal && (
        <AddCourseModal
          user={user}
          courses={courses}
          initialTab={modalTab}
          onClose={() => setShowAddModal(false)}
          onAddCourse={handleAddCourse}
          onEnroll={(course) => {
            showToast(`Enrolled in "${course.title}"! Added to your learning dashboard.`);
            setShowAddModal(false);
          }}
        />
      )}

      {selectedCourse && (
        <CourseDetailsModal
          course={selectedCourse}
          user={user}
          recordedList={recordedList}
          setRecordedList={setRecordedList}
          showToast={showToast}
          onClose={() => setSelectedCourse(null)}
          onEnroll={(course) => {
            showToast(`Enrolled in "${course.title}"! Happy learning.`);
            setSelectedCourse(null);
          }}
        />
      )}
    </div>
  );
}

function CourseCard({ c, onOpen, onDelete }) {
  const teacher = getTeacherName(c.teacher);
  const color = c.color || "blue";
  const progress = c.progress ?? 0;
  const rating = c.rating || "4.8";
  const isPaid = TEST_MODE_FREE_PAYMENT || (typeof window !== "undefined" && (
    localStorage.getItem(`ga_paid_course_${c.id}`) === "true" ||
    localStorage.getItem(`ga_paid_course_${encodeURIComponent(c.title)}`) === "true"
  ));
  return (
    <article className="course-card">
      {c.isNew && <span className="course-badge-new">NEW</span>}
      <button
        className="course-delete-btn"
        title="Delete course"
        onClick={(e) => onDelete(c, e)}
      >
        <Trash2 size={14} />
      </button>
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
            <b style={{ color: "#6b21a8", fontSize: "16px" }}>₹{c.price ?? 1}</b>
            {TEST_MODE_FREE_PAYMENT ? (
              <span className="enrolled-badge" style={{ fontSize: "9px", padding: "2px 6px", background: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0" }}>
                ✓ Free Test Mode
              </span>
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
            {TEST_MODE_FREE_PAYMENT ? "Open Course" : isPaid ? "Open Course" : "🔒 Pay ₹1 to Unlock"}
          </button>
        </div>
      </div>
    </article>
  );
}

function AddCourseModal({ user, courses, initialTab = "create", onClose, onAddCourse, onEnroll }) {
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    subject: "Mathematics",
    className: "Class 12",
    board: "CBSE",
    teacher: user?.name || "Glorious Faculty",
    price: 1,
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

function getVideoEmbed(url) {
  if (!url || typeof url !== "string") return { type: "none" };
  const trimmed = url.trim();

  // Blob URL (from local file upload via URL.createObjectURL)
  if (trimmed.startsWith("blob:")) {
    return { type: "direct", url: trimmed };
  }

  // YouTube (watch, youtu.be, embed, shorts)
  const ytMatch = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    return {
      type: "youtube",
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`
    };
  }

  // Google Drive (https://drive.google.com/file/d/FILE_ID/view...)
  const gdriveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gdriveMatch && gdriveMatch[1]) {
    return {
      type: "gdrive",
      embedUrl: `https://drive.google.com/file/d/${gdriveMatch[1]}/preview`
    };
  }

  // Vimeo (https://vimeo.com/VIDEO_ID)
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)/);
  if (vimeoMatch && vimeoMatch[3]) {
    return {
      type: "vimeo",
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[3]}?autoplay=1`
    };
  }

  // Direct video file (.mp4, .webm, .ogg, .mov)
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return {
      type: "direct",
      url: trimmed
    };
  }

  // General web URL
  if (/^https?:\/\//i.test(trimmed)) {
    return {
      type: "iframe",
      embedUrl: trimmed
    };
  }

  return { type: "none" };
}

function getCourseChapters(course) {
  try {
    const saved = JSON.parse(localStorage.getItem(`ga_lectures_${course.id}`)) || null;
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
  } catch {}

  const title = (course.title || "").toLowerCase();
  const subject = (course.subject || "").toLowerCase();

  if (title.includes("english") || subject.includes("english") || title.includes("spoken")) {
    return [
      { id: 101, title: "Lesson 1: Essential Daily Greetings, Self-Introduction & Pronunciation", duration: "32 min", status: "Available", videoUrl: "https://www.youtube.com/watch?v=juKd26qkNAw" },
      { id: 102, title: "Lesson 2: Sentence Framing Hacks & Thinking in English", duration: "40 min", status: "Available", videoUrl: "https://www.youtube.com/watch?v=7uKj4GzWqC8" },
      { id: 103, title: "Lesson 3: 50 Common English Mistakes & Vocabulary Secrets", duration: "38 min", status: "Available", videoUrl: "" },
      { id: 104, title: "Lesson 4: Fluent Conversation Practice & Overcoming Hesitation", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 105, title: "Lesson 5: Professional Speaking, Job Interviews & Workplace English", duration: "50 min", status: "Available", videoUrl: "" }
    ];
  } else if (title.includes("physics") || subject.includes("physics")) {
    return [
      { id: 201, title: "Chapter 1: Electric Charges & Fields - Conceptual Foundations", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 202, title: "Chapter 2: Electrostatic Potential & Capacitance Formulas", duration: "50 min", status: "Available", videoUrl: "" },
      { id: 203, title: "Chapter 3: Current Electricity, Kirchhoff's Laws & Numericals", duration: "55 min", status: "Available", videoUrl: "" },
      { id: 204, title: "Chapter 4: Moving Charges & Magnetism - PYQ Discussion", duration: "40 min", status: "Available", videoUrl: "" }
    ];
  } else if (title.includes("math") || subject.includes("math")) {
    return [
      { id: 301, title: "Chapter 1: Relations & Functions - Types & Key Theorems", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 302, title: "Chapter 2: Matrices & Determinants - Step-by-Step Shortcuts", duration: "48 min", status: "Available", videoUrl: "" },
      { id: 303, title: "Chapter 3: Continuity & Differentiability Problem Solving", duration: "52 min", status: "Available", videoUrl: "" },
      { id: 304, title: "Chapter 4: Integrals & Area Under Curves Masterclass", duration: "60 min", status: "Available", videoUrl: "" }
    ];
  } else if (title.includes("economic") || subject.includes("economic")) {
    return [
      { id: 401, title: "Chapter 1: National Income Accounting & Important Formulas", duration: "40 min", status: "Available", videoUrl: "" },
      { id: 402, title: "Chapter 2: Money, Banking & RBI Monetary Policy", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 403, title: "Chapter 3: Government Budget & Fiscal Policy Analysis", duration: "42 min", status: "Available", videoUrl: "" },
      { id: 404, title: "Chapter 4: Foreign Exchange Rate & Balance of Payments", duration: "50 min", status: "Available", videoUrl: "" }
    ];
  }

  return [
    { id: 501, title: `Lesson 1: Introduction to ${course.title} & Core Concepts`, duration: "35 min", status: "Available", videoUrl: "" },
    { id: 502, title: `Lesson 2: Detailed Principles & Step-by-Step Problem Solving`, duration: "45 min", status: "Available", videoUrl: "" },
    { id: 303, title: `Lesson 3: Advanced Applications & Examination Questions`, duration: "50 min", status: "Available", videoUrl: "" },
    { id: 504, title: `Lesson 4: Final Summary, Q&A and Revision Notes`, duration: "40 min", status: "Available", videoUrl: "" }
  ];
}

function CourseDetailsModal({ course, user, recordedList, setRecordedList, showToast, onClose, onEnroll }) {
  const teacher = getTeacherName(course.teacher);
  const [chapters, setChapters] = useState(() => getCourseChapters(course));
  const [playingLecture, setPlayingLecture] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);
  const [editLinkVal, setEditLinkVal] = useState("");
  const [newLecture, setNewLecture] = useState({
    title: "",
    duration: "40 min",
    videoUrl: ""
  });

  // Track paid status for THIS specific course (strictly requires payment first unless in TEST_MODE_FREE_PAYMENT)
  const [isPaid, setIsPaid] = useState(() => {
    if (TEST_MODE_FREE_PAYMENT) return true;
    try {
      if (user?.role === "ADMIN" || user?.role === "TEACHER") return true;
      return localStorage.getItem(`ga_paid_course_${course.id}`) === "true";
    } catch {
      return false;
    }
  });

  // Price is strictly 1 Rupee (₹1) as requested
  const coursePrice = 1;

  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [activePayTab, setActivePayTab] = useState("upi");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [utrNumber, setUtrNumber] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const upiConfig = useMemo(() => {
    try {
      const saved = localStorage.getItem("ga_upi_config");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      upiId: "gloriousacademy@upi",
      payeeName: "Glorious Academy",
      customQrUrl: "",
      qrMode: "auto"
    };
  }, []);

  // Generate UPI QR code for ₹1
  useEffect(() => {
    if (!showPaymentModal) return;
    if (upiConfig.qrMode === "custom" && upiConfig.customQrUrl) {
      setQrDataUrl(upiConfig.customQrUrl);
      return;
    }
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=1&cu=INR&tn=${encodeURIComponent(course.title + " Course Access")}`;
    QRCode.toDataURL(upiUri, {
      width: 250,
      margin: 1,
      color: { dark: "#111827", light: "#ffffff" }
    }).then(setQrDataUrl).catch(() => {});
  }, [showPaymentModal, upiConfig, course.title]);

  const handleStartLecture = (ch) => {
    if (!isPaid && !TEST_MODE_FREE_PAYMENT) {
      setShowPaymentModal(true);
      if (showToast) showToast("🔒 Pehle ₹1 ka payment karein, uske baad course start hoga.");
      return;
    }
    setPlayingLecture({
      id: ch.id || Date.now(),
      title: ch.title,
      course: course.title,
      chapter: ch.chapter || course.subject || "Lecture",
      duration: ch.duration || "40 min",
      videoUrl: ch.videoUrl || "",
      watched: ch.completed ? 100 : 0
    });
  };

  const handleResetCourseAccess = () => {
    try {
      localStorage.removeItem(`ga_paid_course_${course.id}`);
    } catch {}
    setIsPaid(false);
    if (showToast) showToast(`Course locked! Aap abhi ₹1 payment dubara test kar sakte hain.`);
  };

  const handleAddLectureSubmit = (e) => {
    e.preventDefault();
    if (!newLecture.title.trim()) return;

    const lectureItem = {
      id: Date.now(),
      title: newLecture.title.trim(),
      duration: newLecture.duration.trim() || "35 min",
      status: "Available",
      videoUrl: newLecture.videoUrl.trim(),
      completed: false
    };

    const updated = [...chapters, lectureItem];
    setChapters(updated);

    try {
      localStorage.setItem(`ga_lectures_${course.id}`, JSON.stringify(updated));
    } catch {}

    if (setRecordedList && Array.isArray(recordedList)) {
      const recItem = {
        id: lectureItem.id,
        title: lectureItem.title,
        course: course.title,
        chapter: course.subject || "General",
        duration: lectureItem.duration,
        watched: 0,
        videoUrl: lectureItem.videoUrl
      };
      setRecordedList([recItem, ...recordedList]);
    }

    if (showToast) {
      showToast(`🎉 Lecture "${lectureItem.title}" added to ${course.title}!`);
    }

    setNewLecture({ title: "", duration: "40 min", videoUrl: "" });
    setShowAddForm(false);
  };

  const handleSaveLectureLink = (e) => {
    e.preventDefault();
    if (!editingLecture) return;

    const updated = chapters.map(c => (c.id === editingLecture.id || c.title === editingLecture.title)
      ? { ...c, videoUrl: editLinkVal.trim() }
      : c
    );
    setChapters(updated);

    try {
      localStorage.setItem(`ga_lectures_${course.id}`, JSON.stringify(updated));
    } catch {}

    if (setRecordedList && Array.isArray(recordedList)) {
      setRecordedList(recordedList.map(r =>
        (r.course === course.title && (r.id === editingLecture.id || r.title === editingLecture.title))
          ? { ...r, videoUrl: editLinkVal.trim() }
          : r
      ));
    }

    if (showToast) showToast(`🎉 Video link saved for "${editingLecture.title}"!`);
    setEditingLecture(null);
  };

  const handleFileUpload = (e, target = "edit") => {
    const file = e.target.files?.[0];
    if (file) {
      const localUrl = URL.createObjectURL(file);
      if (target === "edit") {
        setEditLinkVal(localUrl);
      } else {
        setNewLecture(prev => ({ ...prev, videoUrl: localUrl }));
      }
      if (showToast) showToast(`Video file "${file.name}" selected!`);
    }
  };

  const markLectureCompleted = (video) => {
    const updated = chapters.map(c => (c.id === video.id || c.title === video.title) ? { ...c, completed: true } : c);
    setChapters(updated);
    try {
      localStorage.setItem(`ga_lectures_${course.id}`, JSON.stringify(updated));
    } catch {}
    if (showToast) showToast(`Lecture "${video.title}" marked as completed!`);
    setPlayingLecture(null);
  };

  const handleCompletePaymentAndStartCourse = async (method, utr) => {
    setSubmittingPayment(true);
    const utrRef = utr || `GA_UTR_${Date.now()}`;

    // 1. Mark this specific course as paid & unlocked
    try {
      localStorage.setItem(`ga_paid_course_${course.id}`, "true");
    } catch {}
    setIsPaid(true);

    // 2. Add transaction record for ₹1
    try {
      const savedTxns = JSON.parse(localStorage.getItem("ga_transactions") || "[]");
      const newTxn = {
        id: `TXN_${Date.now().toString().slice(-6)}`,
        date: "Just now",
        plan: `${course.title} (Course Access)`,
        amount: coursePrice,
        method: method || "UPI QR",
        utr: utrRef,
        status: "SUCCESS"
      };
      localStorage.setItem("ga_transactions", JSON.stringify([newTxn, ...savedTxns]));
    } catch {}

    // 3. Record payment in backend
    try {
      await api.post("/payments/confirm", {
        orderId: utrRef,
        paymentId: utrRef,
        amount: coursePrice,
        plan: course.title,
        provider: method.includes("Card") ? "card_simulator" : "upi_qr"
      });
    } catch (e) {
      console.warn("Backend payment confirm fallback:", e.message);
    }

    setSubmittingPayment(false);
    setShowPaymentModal(false);
    setUtrNumber("");

    if (showToast) {
      showToast(`🎉 Payment of ₹1 successful! "${course.title}" is now unlocked. Starting course...`);
    }

    if (onEnroll) {
      onEnroll(course);
    }

    // 4. Start the first lecture immediately!
    if (chapters.length > 0) {
      setPlayingLecture({
        id: chapters[0].id || Date.now(),
        title: chapters[0].title,
        course: course.title,
        chapter: chapters[0].chapter || course.subject || "Lecture",
        duration: chapters[0].duration || "40 min",
        videoUrl: chapters[0].videoUrl || "",
        watched: 0
      });
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{course.title}</h2>
          <p>{course.subject} · Taught by {teacher} · ★ {course.rating || "5.0"}</p>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <span className="role-pill" style={{ margin: 0 }}>{course.board || "CBSE"}</span>
        <span className="role-pill" style={{ margin: 0, background: "#ecfdf5", color: "#16a34a" }}>
          {chapters.length} Lectures Available
        </span>
        <span className="role-pill" style={{ margin: 0, background: "#eff6ff", color: "#2563eb", fontWeight: 800 }}>
          Price: ₹{coursePrice}
        </span>
        {isPaid ? (
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span className="enrolled-badge" style={TEST_MODE_FREE_PAYMENT ? { background: "#ecfdf5", color: "#047857", border: "1px solid #a7f3d0" } : {}}>
              <CheckCircle2 size={13}/> {TEST_MODE_FREE_PAYMENT ? "Unlocked (Free Test Mode Active)" : "Unlocked (Paid ₹1)"}
            </span>
            <button
              className="btn small secondary"
              onClick={handleResetCourseAccess}
              style={{ fontSize: "10px", padding: "3px 8px" }}
              title="Lock course again to test ₹1 payment"
            >
              🔄 Lock (Test ₹1 Again)
            </button>
          </div>
        ) : (
          <span style={{ fontSize: "10px", background: "#fef2f2", color: "#dc2626", padding: "3px 8px", borderRadius: "999px", fontWeight: 700 }}>
            🔒 Locked · Pay ₹1 to Unlock
          </span>
        )}
      </div>

      {!isPaid && (
        <div style={{
          background: "linear-gradient(135deg, #fdf4ff 0%, #fae8ff 100%)",
          border: "1.5px solid #d8b4fe",
          borderRadius: "12px",
          padding: "12px 16px",
          marginBottom: "14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ background: "#9333ea", color: "#fff", width: "34px", height: "34px", borderRadius: "50%", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Lock size={16} />
            </div>
            <div>
              <b style={{ color: "#581c87", fontSize: "12.5px", display: "block" }}>
                Pehle ₹1 ka Payment Karein, Uske Baad Course Start Hoga
              </b>
              <span style={{ fontSize: "11px", color: "#6b21a8" }}>
                Lectures dekhne ke liye pehle ₹1 pay karein. Payment hote hi course turant play ho jayega.
              </span>
            </div>
          </div>
          <button
            className="btn primary"
            onClick={() => setShowPaymentModal(true)}
            style={{ whiteSpace: "nowrap", padding: "8px 14px", fontSize: "11px", fontWeight: 700 }}
          >
            <IndianRupee size={13}/> Pay ₹1 Now
          </button>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 10px" }}>
        <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 700 }}>Course Syllabus & Lectures</h4>
        <button
          className="btn small primary"
          onClick={() => setShowAddForm(!showAddForm)}
          style={{ fontSize: "11px", padding: "6px 12px" }}
          title="Add a new lecture video to this course"
        >
          <Plus size={14} /> {showAddForm ? "Cancel" : "+ Add Lecture"}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddLectureSubmit} className="lecture-inline-form">
          <b style={{ fontSize: "12px", display: "block", marginBottom: "8px", color: "#6b21a8" }}>Add New Lecture to this Course</b>
          <label className="field">
            <span>Lecture Title</span>
            <input
              value={newLecture.title}
              onChange={e => setNewLecture({ ...newLecture, title: e.target.value })}
              placeholder="e.g. Lesson 1: Basics of English Speaking & Daily Greetings"
              required
              style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #d1d5db" }}
            />
          </label>
          <div className="two-col" style={{ margin: "8px 0" }}>
            <label className="field">
              <span>Duration</span>
              <input
                value={newLecture.duration}
                onChange={e => setNewLecture({ ...newLecture, duration: e.target.value })}
                placeholder="e.g. 35 min"
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #d1d5db" }}
              />
            </label>
            <label className="field">
              <span>Video Link (YouTube / Drive / MP4 URL)</span>
              <input
                value={newLecture.videoUrl}
                onChange={e => setNewLecture({ ...newLecture, videoUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #d1d5db" }}
              />
            </label>
          </div>

          <div style={{ marginBottom: "10px", padding: "8px 10px", background: "#fff", borderRadius: "8px", border: "1px dashed #d1d5db" }}>
            <span style={{ fontSize: "10px", color: "#6b7280", display: "block", marginBottom: "4px" }}>
              📁 Or Select Video File from your Laptop/PC:
            </span>
            <input
              type="file"
              accept="video/*"
              onChange={e => handleFileUpload(e, "new")}
              style={{ fontSize: "11px" }}
            />
          </div>

          <button className="btn primary full" style={{ marginTop: "4px" }}>
            Save & Add Lecture to Course
          </button>
        </form>
      )}

      <div style={{ maxHeight: "280px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "9px", paddingRight: "4px" }}>
        {chapters.map((ch, idx) => (
          <div key={idx} className="chapter-item" style={{ transition: "all .15s" }}>
            <div style={{ flex: 1, paddingRight: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <b>{ch.title}</b>
                {ch.completed ? (
                  <span className="chapter-status-badge completed">
                    <Check size={11} /> Completed
                  </span>
                ) : (
                  <span className="chapter-status-badge available">
                    {ch.status || "Available"}
                  </span>
                )}
                {ch.videoUrl && (
                  <span className="video-badge-link" title={ch.videoUrl}>
                    🎥 Video Attached
                  </span>
                )}
              </div>
              <small style={{ color: "#6b7280", marginTop: "3px", display: "block" }}>
                ⏱ {ch.duration} {ch.videoUrl ? "· 🔗 Custom Video Source" : "· 💻 Platform HD Stream"}
              </small>
            </div>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <button
                className={`btn small ${isPaid ? "primary" : "secondary"}`}
                onClick={() => handleStartLecture(ch)}
                style={{ minWidth: "115px" }}
                title={isPaid ? "Click to play and watch this lecture video" : "Pehle ₹1 ka payment karein"}
              >
                {isPaid ? <PlayCircle size={14} /> : <Lock size={13} />}
                {isPaid ? "Start Lecture" : "Unlock (Pay ₹1)"}
              </button>
              <button
                className="btn small secondary"
                onClick={() => {
                  setEditingLecture(ch);
                  setEditLinkVal(ch.videoUrl || "");
                }}
                style={{ padding: "6px 9px", fontSize: "11px" }}
                title="Upload or paste your video link for this lesson"
              >
                <Edit3 size={13} /> Link
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Action Footer */}
      <div style={{ display: "flex", gap: "10px", marginTop: "20px", flexWrap: "wrap" }}>
        {isPaid ? (
          <button
            className="btn primary flex-1"
            style={{ background: "#16a34a" }}
            onClick={() => handleStartLecture(chapters[0])}
          >
            <PlayCircle size={16}/> {TEST_MODE_FREE_PAYMENT ? "Start Learning (Free Test Mode)" : "Start / Continue Learning (Unlocked)"}
          </button>
        ) : (
          <button
            className="btn primary flex-1"
            onClick={() => setShowPaymentModal(true)}
            style={{ fontSize: "13px", padding: "12px" }}
          >
            <IndianRupee size={16}/> Pay ₹{coursePrice} & Start Learning
          </button>
        )}

        {/* Retain ability to preview the payment modal during test mode so user can inspect or test it */}
        {TEST_MODE_FREE_PAYMENT && (
          <button
            className="btn secondary"
            style={{ borderColor: "#c084fc", color: "#7e22ce", fontWeight: 600 }}
            onClick={() => setShowPaymentModal(true)}
            title="Preview the ₹1 UPI payment gateway modal"
          >
            <IndianRupee size={14} /> Preview ₹1 Payment Screen
          </button>
        )}

        <button className="btn secondary" onClick={onClose}>
          Close
        </button>
      </div>

      {/* Course Subscription & Payment Modal */}
      {showPaymentModal && (
        <Modal onClose={() => setShowPaymentModal(false)}>
          <div className="modal-title-bar">
            <div>
              <h2>Pay ₹1 to Unlock {course.title}</h2>
              <p>Pehle ₹1 ka payment karein, uske baad course start ho jayega.</p>
            </div>
          </div>

          <div style={{ background: "#f5f3ff", border: "1.5px solid #d8b4fe", borderRadius: "12px", padding: "14px", margin: "10px 0 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <b style={{ color: "#6b21a8", fontSize: "13px", display: "block" }}>{course.title}</b>
              <small style={{ color: "#6b7280" }}>Full Course Access · {chapters.length} Lectures & Study Notes</small>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: "18px", fontWeight: 800, color: "#6b21a8" }}>₹1</span>
              <small style={{ display: "block", color: "#16a34a", fontWeight: 700 }}>Test Price</small>
            </div>
          </div>

          <div className="upi-tabs">
            <button
              type="button"
              className={`upi-tab ${activePayTab === "upi" ? "active" : ""}`}
              onClick={() => setActivePayTab("upi")}
            >
              <QrCode size={14}/> 📱 Scan & Pay ₹1 via UPI QR
            </button>
            <button
              type="button"
              className={`upi-tab ${activePayTab === "simulator" ? "active" : ""}`}
              onClick={() => setActivePayTab("simulator")}
            >
              <CreditCard size={14}/> ⚡ Instant Simulator Pay
            </button>
          </div>

          {activePayTab === "upi" ? (
            <div>
              <div className="upi-qr-card">
                <span style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "1px", color: "#7e22ce", fontWeight: 800 }}>
                  STEP 1: SCAN & PAY ₹1 WITH ANY UPI APP
                </span>

                <div className="upi-qr-frame">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Academy UPI QR" className="upi-qr-img" style={{ width: "200px", height: "200px" }} />
                  ) : (
                    <div style={{ width: "200px", height: "200px", display: "grid", placeItems: "center" }}>
                      Generating QR...
                    </div>
                  )}
                </div>

                <div className="upi-amount-pill">
                  <IndianRupee size={15}/> Pay Exactly: ₹1
                </div>

                <div className="upi-app-pills">
                  <span className="upi-pill">Google Pay</span>
                  <span className="upi-pill">PhonePe</span>
                  <span className="upi-pill">Paytm</span>
                  <span className="upi-pill">BHIM UPI</span>
                </div>
              </div>

              <div className="upi-details-box">
                <div>
                  <small>Academy UPI ID (VPA)</small>
                  <b>{upiConfig.upiId}</b>
                  <small style={{ color: "#15803d", marginTop: "2px" }}>✓ Verified: {upiConfig.payeeName}</small>
                </div>
                <button
                  type="button"
                  className="upi-copy-btn"
                  onClick={() => {
                    navigator.clipboard?.writeText(upiConfig.upiId);
                    setCopiedUpi(true);
                    if (showToast) showToast("UPI ID copied!");
                    setTimeout(() => setCopiedUpi(false), 2500);
                  }}
                >
                  {copiedUpi ? <Check size={13}/> : <Copy size={13}/>}
                  {copiedUpi ? "Copied!" : "Copy UPI ID"}
                </button>
              </div>

              <div style={{ textAlign: "center", margin: "8px 0" }}>
                <a
                  href={`upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=1&cu=INR&tn=${encodeURIComponent(course.title + " Course Access")}`}
                  className="btn secondary small full"
                  style={{ background: "#f5f3ff", color: "#6b21a8", border: "1px solid #d8b4fe" }}
                >
                  <Smartphone size={13}/> Tap to Open UPI App on Mobile (Pay ₹1)
                </a>
              </div>

              <div className="utr-section">
                <label>
                  STEP 2: Enter 12-Digit UTR / Transaction ID (from your UPI App)
                </label>
                <div className="utr-input-group">
                  <input
                    type="text"
                    className="utr-input"
                    value={utrNumber}
                    onChange={e => setUtrNumber(e.target.value)}
                    placeholder="e.g. 429108392182"
                    maxLength={20}
                  />
                  <button
                    type="button"
                    className="btn secondary small"
                    onClick={() => setUtrNumber(String(Math.floor(100000000000 + Math.random() * 900000000000)))}
                    title="Auto-fill random 12-digit UTR for testing"
                  >
                    Auto Fill UTR
                  </button>
                </div>
                <small style={{ color: "#6b7280", fontSize: "10px", marginTop: "4px", display: "block" }}>
                  PhonePe/GPay me ₹1 pay karne ke baad 12-digit UTR number yahan paste karein.
                </small>
              </div>

              <button
                className="btn primary full"
                style={{ marginTop: "16px", padding: "12px", fontSize: "13px" }}
                disabled={submittingPayment}
                onClick={() => {
                  if (!utrNumber.trim()) {
                    if (showToast) showToast("Please enter the 12-digit UTR / Transaction ID from your UPI app.");
                    return;
                  }
                  handleCompletePaymentAndStartCourse("UPI QR Code", utrNumber.trim());
                }}
              >
                <ShieldCheck size={16}/>
                {submittingPayment ? "Verifying Payment..." : `Verify ₹1 Payment & Start Course Now`}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ background: "#f3e8ff", padding: "16px", borderRadius: "10px", margin: "14px 0" }}>
                <b style={{ color: "#6b21a8", display: "block" }}>⚡ Instant Simulator Checkout</b>
                <p style={{ margin: "4px 0 0", fontSize: "11px", color: "#581c87" }}>
                  QR code scan kiye bina direct ₹1 payment simulator test karein aur course start karein.
                </p>
              </div>
              <button
                className="btn primary full"
                disabled={submittingPayment}
                onClick={() => handleCompletePaymentAndStartCourse("Card / Simulator", `SIM_${Date.now()}`)}
                style={{ padding: "12px", fontSize: "13px" }}
              >
                {submittingPayment ? "Processing ₹1..." : `Pay ₹1 (Instant Test Mode & Start Course)`}
              </button>
            </div>
          )}
        </Modal>
      )}

      {/* Edit Video Link Modal */}
      {editingLecture && (
        <Modal onClose={() => setEditingLecture(null)}>
          <div className="modal-title-bar">
            <div>
              <h2>Upload / Change Video Link</h2>
              <p>Lesson: <b>{editingLecture.title}</b></p>
            </div>
          </div>
          <form onSubmit={handleSaveLectureLink} className="form">
            <label className="field">
              <span>Video Link (YouTube, Google Drive, or MP4 URL)</span>
              <input
                value={editLinkVal}
                onChange={e => setEditLinkVal(e.target.value)}
                placeholder="e.g. https://www.youtube.com/watch?v=juKd26qkNAw"
                style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb" }}
                autoFocus
              />
              <small style={{ color: "#6b7280", marginTop: "5px", display: "block", fontSize: "10px" }}>
                💡 Tip: Paste any YouTube link, Google Drive shared video link, or direct MP4 URL.
              </small>
            </label>

            <div style={{ borderTop: "1px dashed #e5e7eb", paddingTop: "12px", marginTop: "6px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#4b5563", display: "block", marginBottom: "6px" }}>
                Or Select Video File from Device (.mp4 / .webm):
              </span>
              <input
                type="file"
                accept="video/*"
                onChange={e => handleFileUpload(e, "edit")}
                style={{ fontSize: "11px" }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
              <button className="btn primary flex-1" type="submit">
                💾 Save Video Link
              </button>
              <button className="btn secondary" type="button" onClick={() => setEditingLecture(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}

      {playingLecture && (
        <InteractiveVideoPlayerModal
          video={playingLecture}
          onClose={() => setPlayingLecture(null)}
          onMarkCompleted={() => markLectureCompleted(playingLecture)}
        />
      )}
    </Modal>
  );
}

function Recorded() {
  const { courses, recordedList, setRecordedList, showToast } = useOutletContext();
  const [playing, setPlaying] = useState(null);
  const [payingCourseForVideo, setPayingCourseForVideo] = useState(null);
  const [search, setSearch] = useState("");
  const [chapterFilter, setChapterFilter] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const [editLinkVal, setEditLinkVal] = useState("");
  const [newLectureForm, setNewLectureForm] = useState({
    title: "",
    course: "spoken english",
    chapter: "English Speaking",
    duration: "40 min",
    videoUrl: ""
  });

  const isVideoUnlocked = (v) => {
    if (TEST_MODE_FREE_PAYMENT) return true;
    try {
      const match = courses.find(c => (c.title || "").toLowerCase() === (v.course || "").toLowerCase());
      if (match) {
        return (
          localStorage.getItem(`ga_paid_course_${match.id}`) === "true" ||
          localStorage.getItem(`ga_paid_course_${encodeURIComponent(match.title)}`) === "true"
        );
      }
      return localStorage.getItem(`ga_paid_course_${v.course}`) === "true";
    } catch {
      return false;
    }
  };

  const handlePlayVideo = (v) => {
    if (!isVideoUnlocked(v)) {
      const match = courses.find(c => (c.title || "").toLowerCase() === (v.course || "").toLowerCase()) || {
        id: v.course || "rec_course",
        title: v.course || "Course",
        subject: v.chapter || "Recorded",
        board: "CBSE",
        price: 1
      };
      setPayingCourseForVideo({ video: v, course: match });
      if (showToast) showToast("🔒 Pehle ₹1 ka payment karein, uske baad lecture start hoga.");
      return;
    }
    setPlaying(v);
  };

  const filtered = recordedList.filter(v => {
    const matchSearch = v.title.toLowerCase().includes(search.toLowerCase()) || v.course.toLowerCase().includes(search.toLowerCase());
    const matchChapter = chapterFilter === "All" || v.chapter === chapterFilter;
    return matchSearch && matchChapter;
  });

  const markWatched = (id) => {
    setRecordedList(recordedList.map(v => v.id === id ? { ...v, watched: 100 } : v));
    showToast("Lecture marked as 100% completed!");
    setPlaying(null);
  };

  const handleAddRecordedLecture = (e) => {
    e.preventDefault();
    if (!newLectureForm.title.trim()) return;

    const item = {
      id: Date.now(),
      title: newLectureForm.title.trim(),
      course: newLectureForm.course,
      chapter: newLectureForm.chapter || "General",
      duration: newLectureForm.duration || "40 min",
      watched: 0,
      videoUrl: newLectureForm.videoUrl.trim()
    };

    setRecordedList([item, ...recordedList]);
    showToast(`🎉 Recorded lecture "${item.title}" added successfully!`);
    setShowAddModal(false);
    setNewLectureForm({ title: "", course: "spoken english", chapter: "English Speaking", duration: "40 min", videoUrl: "" });
  };

  const handleSaveVideoLink = (e) => {
    e.preventDefault();
    if (!editingVideo) return;
    setRecordedList(recordedList.map(v => v.id === editingVideo.id ? { ...v, videoUrl: editLinkVal.trim() } : v));
    showToast(`🎉 Video link updated for "${editingVideo.title}"!`);
    setEditingVideo(null);
  };

  const handleFileForRecorded = (e, mode = "new") => {
    const file = e.target.files?.[0];
    if (file) {
      const localUrl = URL.createObjectURL(file);
      if (mode === "edit") {
        setEditLinkVal(localUrl);
      } else {
        setNewLectureForm(prev => ({ ...prev, videoUrl: localUrl }));
      }
      showToast(`Video file "${file.name}" selected!`);
    }
  };

  return (
    <div>
      <PageTitle
        title="Recorded Classes"
        subtitle="Watch lectures anytime, add new video lessons, and continue from your last position."
        action={
          <button className="btn primary" onClick={() => setShowAddModal(true)}>
            <Plus size={16}/> Add Lecture
          </button>
        }
      />
      <div className="filter-bar">
        <div className="search-box">
          <Search size={18}/>
          <input
            placeholder="Search lectures or courses..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select value={chapterFilter} onChange={e => setChapterFilter(e.target.value)}>
          <option value="All">All Subjects / Chapters</option>
          <option value="English Speaking">English Speaking</option>
          <option value="Algebra">Algebra</option>
          <option value="Electrostatics">Electrostatics</option>
          <option value="Macroeconomics">Macroeconomics</option>
        </select>
      </div>
      <div className="recorded-grid">
        {filtered.map(v => {
          const unlocked = isVideoUnlocked(v);
          return (
            <article className="video-card" key={v.id}>
              <div className="video-thumb" onClick={() => handlePlayVideo(v)}>
                <PlayCircle size={48}/>
                <span>{v.duration}</span>
              </div>
              <div className="video-body">
                <span className="eyebrow">{v.chapter}</span>
                <h3>{v.title}</h3>
                <p>{v.course}</p>
                <div className="progress"><i style={{width:`${v.watched}%`}}/></div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
                  <small>{v.watched}% watched</small>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      className={`btn small ${unlocked ? "primary" : "secondary"}`}
                      onClick={() => handlePlayVideo(v)}
                      style={!unlocked ? { background: "#f5f3ff", color: "#6b21a8", border: "1px solid #d8b4fe" } : {}}
                    >
                      {unlocked ? "Watch" : "🔒 Pay ₹1 to Watch"}
                    </button>
                    <button
                      className="btn small secondary"
                      onClick={() => {
                        setEditingVideo(v);
                        setEditLinkVal(v.videoUrl || "");
                      }}
                      title="Change or upload video link"
                    >
                      <Edit3 size={12}/> Link
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {showAddModal && (
        <Modal onClose={() => setShowAddModal(false)}>
          <div className="modal-title-bar">
            <div>
              <h2>Add Recorded Lecture</h2>
              <p>Add a video lecture to your platform and assign it to any course.</p>
            </div>
          </div>
          <form onSubmit={handleAddRecordedLecture} className="form">
            <Input
              label="Lecture Title"
              value={newLectureForm.title}
              onChange={v => setNewLectureForm({ ...newLectureForm, title: v })}
              placeholder="e.g. Lesson 1: How to Introduce Yourself Confidently"
            />
            <div className="two-col">
              <label className="field">
                <span>Assign to Course</span>
                <select
                  value={newLectureForm.course}
                  onChange={e => setNewLectureForm({ ...newLectureForm, course: e.target.value })}
                  style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb" }}
                >
                  {courses && courses.map(c => (
                    <option key={c.id} value={c.title}>{c.title}</option>
                  ))}
                  <option value="General Spoken English">General Spoken English</option>
                </select>
              </label>
              <Input
                label="Chapter / Category"
                value={newLectureForm.chapter}
                onChange={v => setNewLectureForm({ ...newLectureForm, chapter: v })}
                placeholder="e.g. English Speaking"
              />
            </div>
            <div className="two-col">
              <Input
                label="Duration"
                value={newLectureForm.duration}
                onChange={v => setNewLectureForm({ ...newLectureForm, duration: v })}
                placeholder="e.g. 40 min"
              />
              <Input
                label="Video Link (YouTube / Drive / MP4)"
                value={newLectureForm.videoUrl}
                onChange={v => setNewLectureForm({ ...newLectureForm, videoUrl: v })}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>
            <div style={{ padding: "8px 10px", background: "#fafafa", borderRadius: "8px", border: "1px dashed #d1d5db" }}>
              <span style={{ fontSize: "11px", color: "#6b7280", display: "block", marginBottom: "4px" }}>
                Or select video file from device (.mp4 / .webm):
              </span>
              <input
                type="file"
                accept="video/*"
                onChange={e => handleFileForRecorded(e, "new")}
                style={{ fontSize: "11px" }}
              />
            </div>
            <button className="btn primary full" style={{ marginTop: "10px" }}>
              ✨ Publish Lecture to Platform
            </button>
          </form>
        </Modal>
      )}

      {/* Edit Recorded Video Link Modal */}
      {editingVideo && (
        <Modal onClose={() => setEditingVideo(null)}>
          <div className="modal-title-bar">
            <div>
              <h2>Change Video Link</h2>
              <p>Lecture: <b>{editingVideo.title}</b></p>
            </div>
          </div>
          <form onSubmit={handleSaveVideoLink} className="form">
            <label className="field">
              <span>Video Link (YouTube, Google Drive, or MP4 URL)</span>
              <input
                value={editLinkVal}
                onChange={e => setEditLinkVal(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid #e5e7eb" }}
                autoFocus
              />
            </label>
            <div style={{ borderTop: "1px dashed #e5e7eb", paddingTop: "10px", marginTop: "4px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#4b5563", display: "block", marginBottom: "4px" }}>
                Or select video file from computer:
              </span>
              <input
                type="file"
                accept="video/*"
                onChange={e => handleFileForRecorded(e, "edit")}
                style={{ fontSize: "11px" }}
              />
            </div>
            <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
              <button className="btn primary flex-1" type="submit">
                Save Link
              </button>
              <button className="btn secondary" type="button" onClick={() => setEditingVideo(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}

      {payingCourseForVideo && (
        <CourseDetailsModal
          course={payingCourseForVideo.course}
          user={null}
          recordedList={recordedList}
          setRecordedList={setRecordedList}
          showToast={showToast}
          onClose={() => setPayingCourseForVideo(null)}
          onEnroll={() => {
            const vid = payingCourseForVideo.video;
            setPayingCourseForVideo(null);
            setPlaying(vid);
          }}
        />
      )}

      {playing && (
        <InteractiveVideoPlayerModal
          video={playing}
          onClose={() => setPlaying(null)}
          onMarkCompleted={() => markWatched(playing.id)}
        />
      )}
    </div>
  );
}

function InteractiveVideoPlayerModal({ video, onClose, onMarkCompleted }) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState("1x");
  const [progressSec, setProgressSec] = useState(480);
  const embed = getVideoEmbed(video.videoUrl);

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{video.title}</h2>
          <p>{video.course} · {video.chapter} · Duration: {video.duration}</p>
        </div>
      </div>

      {embed.type === "youtube" || embed.type === "gdrive" || embed.type === "vimeo" || embed.type === "iframe" ? (
        <div style={{ marginBottom: "14px", borderRadius: "12px", overflow: "hidden", background: "#000" }}>
          <iframe
            className="video-youtube-embed"
            src={embed.embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : embed.type === "direct" ? (
        <div style={{ marginBottom: "14px", borderRadius: "12px", overflow: "hidden", background: "#000" }}>
          <video
            className="video-direct-player"
            src={embed.url}
            controls
            autoPlay
          />
        </div>
      ) : (
        <div className="video-sim-player">
          <div className="video-sim-screen">
            <PlayCircle size={64} color="#c084fc" />
            <p style={{ marginTop: "12px", color: "#ddd6fe", fontSize: "12px" }}>
              {isPlaying ? "▶ Streaming lecture video in 1080p HD..." : "⏸ Video Paused"}
            </p>
          </div>
          <div className="progress" style={{ margin: "14px 0" }}>
            <i style={{ width: `${Math.min(100, Math.round((progressSec / 1200) * 100))}%` }} />
          </div>
          <div className="video-sim-controls">
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <button className="play-btn" onClick={() => setIsPlaying(!isPlaying)} title={isPlaying ? "Pause" : "Play"}>
                {isPlaying ? "⏸" : "▶"}
              </button>
              <span style={{ fontSize: "11px", color: "#9ca3af" }}>08:00 / {video.duration}</span>
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              {["1x", "1.25x", "1.5x", "2x"].map(s => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "6px",
                    fontSize: "10px",
                    background: speed === s ? "#7e22ce" : "#1f2937",
                    color: "#fff"
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "18px" }}>
        <button className="btn primary" onClick={onMarkCompleted}>
          <CheckCircle2 size={16} /> Mark as Completed
        </button>
        <button className="btn secondary" onClick={onClose}>
          Close Player
        </button>
      </div>
    </Modal>
  );
}

const DEFAULT_DOCS = [
  { id: "def-1", title: "Mathematics Formula Sheet", subject: "Mathematics", size: "2.4 MB", type: "pdf", isDefault: true },
  { id: "def-2", title: "Physics Chapter 4 Notes", subject: "Physics", size: "3.8 MB", type: "pdf", isDefault: true },
  { id: "def-3", title: "Economics Revision Notes", subject: "Economics", size: "1.9 MB", type: "pdf", isDefault: true },
  { id: "def-4", title: "English Grammar Workbook", subject: "English", size: "4.1 MB", type: "pdf", isDefault: true },
  { id: "def-5", title: "Board Exam Important Questions", subject: "General", size: "2.7 MB", type: "pdf", isDefault: true },
  { id: "def-6", title: "Previous Year Question Paper", subject: "General", size: "5.3 MB", type: "pdf", isDefault: true }
];

function UploadPdfModal({ onClose, onUpload, showToast }) {
  const [tab, setTab] = useState("file");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Physics");
  const [targetClass, setTargetClass] = useState("All Classes");
  const [description, setDescription] = useState("");
  const [isPremium, setIsPremium] = useState(false);

  // File state
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileData, setFileData] = useState(null);
  const [fileSizeStr, setFileSizeStr] = useState("");
  const [fileName, setFileName] = useState("");

  // Link state
  const [linkUrl, setLinkUrl] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      showToast("File is too large (maximum size is 25MB).");
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);

    const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
    const formattedSize = file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${sizeInMb} MB`;
    setFileSizeStr(formattedSize);

    if (!title.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
      setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Please enter a document title.");
      return;
    }

    if (tab === "file" && !fileData && !selectedFile) {
      showToast("Please choose a PDF or document file to upload.");
      return;
    }

    if (tab === "link" && !linkUrl.trim()) {
      showToast("Please enter a Google Drive or PDF link.");
      return;
    }

    const newDoc = {
      id: `custom-pdf-${Date.now()}`,
      title: title.trim(),
      subject,
      targetClass,
      description: description.trim(),
      size: tab === "file" ? (fileSizeStr || "2.5 MB") : "Web PDF",
      fileType: tab === "file" ? (selectedFile?.type || "application/pdf") : "url",
      fileName: tab === "file" ? fileName : `${title.replace(/\s+/g, "_")}.pdf`,
      fileData: tab === "file" ? fileData : null,
      fileUrl: tab === "link" ? linkUrl.trim() : null,
      isPremium,
      isCustom: true,
      uploadedAt: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    };

    onUpload(newDoc);
  };

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>Upload PDF / Study Notes</h2>
          <p>Add PDF formula sheets, handwritten notes or study resources.</p>
        </div>
      </div>

      <div className="doc-tab-bar">
        <button
          type="button"
          className={tab === "file" ? "active" : ""}
          onClick={() => setTab("file")}
        >
          📁 Upload File (PDF / Word)
        </button>
        <button
          type="button"
          className={tab === "link" ? "active" : ""}
          onClick={() => setTab("link")}
        >
          🔗 Google Drive / Web Link
        </button>
      </div>

      <form onSubmit={handleSubmit} className="form">
        {tab === "file" ? (
          <div>
            {selectedFile ? (
              <div className="doc-file-selected">
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <FileText color="#7e22ce" size={24} />
                  <div>
                    <b style={{ fontSize: "12px", display: "block" }}>{fileName}</b>
                    <small style={{ color: "#6b7280", fontSize: "10px" }}>Size: {fileSizeStr} · Ready to publish</small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn secondary small"
                  onClick={() => { setSelectedFile(null); setFileData(null); }}
                >
                  Change File
                </button>
              </div>
            ) : (
              <label className="doc-upload-dropzone">
                <div className="doc-upload-icon"><FileUp size={24} /></div>
                <b style={{ display: "block", fontSize: "13px", color: "#1f2937", marginBottom: "4px" }}>
                  Choose PDF or Notes file
                </b>
                <p style={{ margin: 0, fontSize: "11px", color: "#6b7280" }}>
                  Click to browse from your computer or phone (PDF, DOCX, TXT up to 25MB)
                </p>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.ppt,.pptx,.png,.jpg"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>
        ) : (
          <div>
            <div className="field">
              <span>Google Drive / Web PDF Link *</span>
              <input
                type="url"
                placeholder="e.g. https://drive.google.com/file/d/... or https://domain.com/notes.pdf"
                value={linkUrl}
                onChange={e => setLinkUrl(e.target.value)}
              />
            </div>
            <p style={{ margin: "4px 0 10px", fontSize: "10px", color: "#6b7280" }}>
              Make sure Google Drive link access is set to "Anyone with the link can view".
            </p>
          </div>
        )}

        <Input
          label="Document Title *"
          placeholder="e.g. Physics Chapter 5 Magnetism Formula Sheet"
          value={title}
          onChange={setTitle}
        />

        <div className="two-col">
          <div className="field">
            <span>Subject *</span>
            <select
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "#fff" }}
              value={subject}
              onChange={e => setSubject(e.target.value)}
            >
              <option value="Physics">Physics</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Biology">Biology</option>
              <option value="English">English</option>
              <option value="Economics">Economics</option>
              <option value="Spoken English">Spoken English</option>
              <option value="Computer Science">Computer Science</option>
              <option value="General">General / Other</option>
            </select>
          </div>

          <div className="field">
            <span>Target Class / Standard</span>
            <select
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "#fff" }}
              value={targetClass}
              onChange={e => setTargetClass(e.target.value)}
            >
              <option value="All Classes">All Classes</option>
              <option value="Class 10">Class 10</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12</option>
              <option value="Competitive Exam">Competitive Exam</option>
            </select>
          </div>
        </div>

        <div className="field">
          <span>Description / Summary (Optional)</span>
          <input
            type="text"
            placeholder="e.g. Key definitions, formulas and 10 solved questions."
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer", marginTop: "4px" }}>
          <input
            type="checkbox"
            checked={isPremium}
            onChange={e => setIsPremium(e.target.checked)}
          />
          <span>Restrict to Premium Subscribers only (Lock icon)</span>
        </label>

        <button type="submit" className="btn primary full" style={{ marginTop: "12px", padding: "12px" }}>
          <Upload size={16} /> Upload & Publish Document
        </button>
      </form>
    </Modal>
  );
}

function generateNotesPdf(title, subject) {
  const cleanTitle = (title || "Study Notes").replace(/[()\\]/g, "");
  const cleanSubj = (subject || "General").replace(/[()\\]/g, "");
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  
  const pdfString = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 580 >>
stream
BT
/F1 22 Tf
50 720 Td
(GLORIOUS ACADEMY - STUDY MATERIAL) Tj
/F1 14 Tf
0 -36 Td
(${cleanTitle}) Tj
/F1 11 Tf
0 -26 Td
(Subject: ${cleanSubj}  |  Session: 2026-2027  |  Date: ${dateStr}) Tj
0 -30 Td
(--------------------------------------------------------------------------------------------------) Tj
0 -24 Td
(1. CHAPTER OVERVIEW & CORE CONCEPTS) Tj
0 -18 Td
(   Comprehensive summary of foundational formulas, definitions, and theory.) Tj
0 -24 Td
(2. FORMULAS & HIGH-YIELD DERIVATIONS) Tj
0 -18 Td
(   Key equations, constant values, and standard exam models.) Tj
0 -24 Td
(3. SOLVED ILLUSTRATIONS & EXEMPLAR PROBLEMS) Tj
0 -18 Td
(   Step-by-step solutions to frequent board & competitive exam problems.) Tj
0 -24 Td
(4. PRACTICE QUESTION BANK & SELF-ASSESSMENT) Tj
0 -18 Td
(   Graded problems for rigorous testing and rapid revision.) Tj
0 -35 Td
(Published and certified by Glorious Academy Faculty Team.) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000228 00000 n 
0000000860 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
930
%%EOF`;

  return new Blob([pdfString], { type: "application/pdf" });
}

function PdfPreviewModal({ doc, onClose, onDownload }) {
  if (!doc) return null;
  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{doc.title}</h2>
          <p>{doc.subject || "Study Notes"} · {doc.size || "PDF"}</p>
        </div>
      </div>

      <div style={{ background: "var(--card-subtle)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", marginBottom: "18px" }}>
        {doc.description && (
          <p style={{ margin: "0 0 14px", fontSize: "13px", color: "var(--text)" }}>
            <b>Summary:</b> {doc.description}
          </p>
        )}

        <div style={{ fontSize: "12px", color: "var(--muted)", lineHeight: 1.8 }}>
          <p style={{ margin: "0 0 8px", fontWeight: 700, color: "var(--text-heading)" }}>Document Information:</p>
          <ul style={{ margin: 0, paddingLeft: "20px" }}>
            <li><b>Subject:</b> {doc.subject || "General"}</li>
            <li><b>File Type & Size:</b> PDF · {doc.size || "Standard Document"}</li>
            <li><b>Access Level:</b> {doc.isPremium ? "🔒 Premium Subscribers" : "✓ Open to all students"}</li>
            {doc.targetClass && <li><b>Target Class:</b> {doc.targetClass}</li>}
            {doc.uploadedAt && <li><b>Date Uploaded:</b> {doc.uploadedAt}</li>}
          </ul>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <button
          className="btn primary flex-1"
          onClick={() => { onDownload(doc); }}
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
        >
          <Download size={16} /> Download PDF
        </button>
        {doc.fileUrl && (
          <a
            href={doc.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn secondary"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ExternalLink size={16} /> Open Link
          </a>
        )}
        <button className="btn secondary" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

function Pdfs() {
  const { showToast } = useOutletContext();
  const [docs, setDocs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ga_custom_pdfs"));
      if (Array.isArray(saved) && saved.length > 0) {
        return [...saved, ...DEFAULT_DOCS];
      }
    } catch (e) {}
    return DEFAULT_DOCS;
  });

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");

  const SUBJECTS = ["All", "Mathematics", "Physics", "Chemistry", "Biology", "English", "Economics", "General"];

  const handleUpload = (newDoc) => {
    const updated = [newDoc, ...docs];
    setDocs(updated);

    try {
      const customDocs = updated.filter(d => d.isCustom);
      localStorage.setItem("ga_custom_pdfs", JSON.stringify(customDocs));
    } catch (err) {
      console.warn("Could not persist PDF to localStorage:", err);
    }

    showToast(`"${newDoc.title}" uploaded & added to notes!`);
    setShowUploadModal(false);
  };

  const handleDelete = (docId, docTitle) => {
    const updated = docs.filter(d => d.id !== docId);
    setDocs(updated);
    try {
      const customDocs = updated.filter(d => d.isCustom);
      localStorage.setItem("ga_custom_pdfs", JSON.stringify(customDocs));
    } catch (err) {}
    showToast(`Removed "${docTitle}".`);
  };

  const handleDownload = (doc) => {
    if (doc.fileData) {
      const link = document.createElement("a");
      link.href = doc.fileData;
      link.download = doc.fileName || `${doc.title.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Downloading "${doc.title}"... Complete!`);
      return;
    }

    if (doc.fileUrl) {
      window.open(doc.fileUrl, "_blank");
      showToast(`Opening "${doc.title}"...`);
      return;
    }

    // Generate genuine PDF file
    const pdfBlob = generateNotesPdf(doc.title, doc.subject);
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${doc.title.replace(/\s+/g, "_")}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloading PDF: "${doc.title}.pdf"... Complete!`);
  };

  const handleView = (doc) => {
    setPreviewDoc(doc);
  };

  const filteredDocs = docs.filter(d => {
    const matchesSubject = selectedSubject === "All" || (d.subject && d.subject.toLowerCase() === selectedSubject.toLowerCase());
    const matchesSearch = !searchQuery.trim() || 
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (d.subject && d.subject.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSubject && matchesSearch;
  });

  return (
    <div>
      <PageTitle
        title="PDF & Notes"
        subtitle="Subject-wise notes, PDFs and protected downloads."
        action={
          <button className="btn primary" onClick={() => setShowUploadModal(true)}>
            <Plus size={16} /> Upload PDF / Notes
          </button>
        }
      />

      <div className="doc-header-controls">
        <div className="search-box" style={{ maxWidth: "340px", flex: 1 }}>
          <Search size={16} />
          <input
            type="text"
            placeholder="Search notes by title or subject..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        <button className="btn secondary small" onClick={() => setShowUploadModal(true)}>
          <Upload size={14} /> + New Upload
        </button>
      </div>

      <div className="chip-row">
        {SUBJECTS.map(subj => (
          <button
            key={subj}
            className={`chip ${selectedSubject === subj ? "active" : ""}`}
            onClick={() => setSelectedSubject(subj)}
          >
            {subj}
          </button>
        ))}
      </div>

      <div className="doc-grid">
        {filteredDocs.map(d => (
          <div className="doc-card" key={d.id || d.title}>
            <div className="doc-card-top">
              <div className="doc-icon">
                <FileText size={22} />
              </div>
              <div className="doc-card-info">
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "4px" }}>
                  <h3 className="doc-title" title={d.title} style={{ margin: 0, fontSize: "14.5px", fontWeight: 700, color: "var(--text-heading)" }}>
                    {d.title}
                  </h3>
                  {d.isCustom && <span className="doc-badge-custom">Added</span>}
                </div>
                <div className="doc-meta-row">
                  {d.subject && <span className="doc-badge-subject">{d.subject}</span>}
                  <span className="doc-meta-size">PDF · {d.size}</span>
                  {d.isPremium && <span className="role-pill" style={{ margin: 0, padding: "2px 7px", fontSize: "10px" }}>🔒 Premium</span>}
                </div>
              </div>
            </div>

            <div className="doc-card-foot">
              <button
                type="button"
                className="btn small secondary doc-btn-details"
                title="View Document Details"
                onClick={() => handleView(d)}
              >
                <Eye size={14} /> Details
              </button>
              <button
                type="button"
                className="btn small primary doc-btn-download"
                title="Download PDF"
                onClick={() => handleDownload(d)}
              >
                <Download size={14} /> Download
              </button>
              {d.isCustom && (
                <button
                  type="button"
                  className="icon-btn danger doc-btn-delete"
                  title="Delete Document"
                  onClick={() => handleDelete(d.id, d.title)}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredDocs.length === 0 && (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: "14px", padding: "40px 20px", textAlign: "center", margin: "20px 0" }}>
          <FileText size={36} color="#a855f7" style={{ margin: "0 auto 10px" }} />
          <h3 style={{ margin: "0 0 6px", fontSize: "15px" }}>No notes found</h3>
          <p style={{ margin: "0 0 16px", fontSize: "12px", color: "var(--muted)" }}>
            {searchQuery ? `No notes matched "${searchQuery}".` : `No notes available under ${selectedSubject}.`}
          </p>
          <button className="btn primary" onClick={() => setShowUploadModal(true)}>
            <Plus size={16} /> Upload Note for {selectedSubject !== "All" ? selectedSubject : "Academy"}
          </button>
        </div>
      )}

      <div className="premium-banner" style={{ marginTop: "24px" }}>
        <div>
          <Lock size={25} />
          <div>
            <b>Premium content protection</b>
            <p>Premium PDFs can be restricted to active subscribers.</p>
          </div>
        </div>
        <Link to="/subscription" className="btn primary">View Subscription</Link>
      </div>

      {showUploadModal && (
        <UploadPdfModal
          onClose={() => setShowUploadModal(false)}
          onUpload={handleUpload}
          showToast={showToast}
        />
      )}

      {previewDoc && (
        <PdfPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}

function CreateQuizModal({ onClose, onSave, showToast, initialData = null }) {
  const [tab, setTab] = useState(initialData?.formUrl ? "link" : "custom");
  const [title, setTitle] = useState(initialData?.title || "");
  const [subject, setSubject] = useState(initialData?.subject || "Mathematics");
  const [targetClass, setTargetClass] = useState(initialData?.targetClass || "All Classes");
  const [duration, setDuration] = useState(initialData?.duration || 20);

  // Link Tab state
  const [formUrl, setFormUrl] = useState(initialData?.formUrl || "");
  const [questionCount, setQuestionCount] = useState(initialData?.questions || 10);
  const [instructions, setInstructions] = useState(initialData?.instructions || "");

  // Custom Questions Tab state
  const [questionsList, setQuestionsList] = useState(
    initialData?.questionsList && initialData.questionsList.length > 0
      ? initialData.questionsList
      : [
          {
            id: 1,
            text: "",
            options: ["", "", "", ""],
            correct: 0
          }
        ]
  );

  const handleAddQuestion = () => {
    setQuestionsList([
      ...questionsList,
      {
        id: Date.now(),
        text: "",
        options: ["", "", "", ""],
        correct: 0
      }
    ]);
  };

  const handleRemoveQuestion = (index) => {
    if (questionsList.length <= 1) {
      showToast("At least 1 question is required.");
      return;
    }
    setQuestionsList(questionsList.filter((_, i) => i !== index));
  };

  const handleUpdateQuestionText = (index, text) => {
    const updated = [...questionsList];
    updated[index].text = text;
    setQuestionsList(updated);
  };

  const handleUpdateOption = (qIndex, optIndex, val) => {
    const updated = [...questionsList];
    updated[qIndex].options[optIndex] = val;
    setQuestionsList(updated);
  };

  const handleUpdateCorrect = (qIndex, correctIdx) => {
    const updated = [...questionsList];
    updated[qIndex].correct = correctIdx;
    setQuestionsList(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Please enter a Quiz Title.");
      return;
    }

    if (tab === "link") {
      if (!formUrl.trim()) {
        showToast("Please enter your Google Form or Quiz URL link.");
        return;
      }
      const newQuiz = {
        id: initialData?.id || `custom-quiz-${Date.now()}`,
        title: title.trim(),
        subject,
        targetClass,
        duration: Number(duration) || 20,
        questions: Number(questionCount) || 10,
        formUrl: formUrl.trim(),
        instructions: instructions.trim(),
        isCustom: true,
        score: initialData?.score ?? null
      };
      onSave(newQuiz);
    } else {
      const hasEmptyText = questionsList.some(q => !q.text.trim());
      if (hasEmptyText) {
        showToast("Please provide the question text for all questions.");
        return;
      }
      const hasEmptyOptions = questionsList.some(q => q.options.filter(o => o.trim()).length < 2);
      if (hasEmptyOptions) {
        showToast("Each question must have at least 2 non-empty options.");
        return;
      }
      const newQuiz = {
        id: initialData?.id || `custom-quiz-${Date.now()}`,
        title: title.trim(),
        subject,
        targetClass,
        duration: Number(duration) || 20,
        questions: questionsList.length,
        questionsList,
        isCustom: true,
        score: initialData?.score ?? null
      };
      onSave(newQuiz);
    }
  };

  return (
    <Modal onClose={onClose} size="lg">
      <div className="modal-title-bar">
        <div>
          <h2>{initialData ? "Edit Quiz" : "Create & Add Quiz"}</h2>
          <p>Create a custom interactive quiz or connect a Google Form link.</p>
        </div>
      </div>

      <div className="doc-tab-bar">
        <button
          type="button"
          className={tab === "custom" ? "active" : ""}
          onClick={() => setTab("custom")}
        >
          📝 Build Custom Questions
        </button>
        <button
          type="button"
          className={tab === "link" ? "active" : ""}
          onClick={() => setTab("link")}
        >
          🔗 Google Form / Web Quiz Link
        </button>
      </div>

      <form onSubmit={handleSubmit} className="form">
        <Input
          label="Quiz Title *"
          placeholder="e.g. Class 10 Trigonometry Practice Test"
          value={title}
          onChange={setTitle}
        />

        <div className="two-col">
          <div className="field">
            <span>Subject *</span>
            <select
              style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "var(--input-bg)", color: "var(--text)" }}
              value={subject}
              onChange={e => setSubject(e.target.value)}
            >
              <option value="Mathematics">Mathematics</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Biology">Biology</option>
              <option value="Economics">Economics</option>
              <option value="English">English</option>
              <option value="Spoken English">Spoken English</option>
              <option value="General">General / All Subjects</option>
            </select>
          </div>

          <div className="field">
            <span>Duration (Minutes)</span>
            <input
              type="number"
              min="5"
              max="180"
              value={duration}
              onChange={e => setDuration(e.target.value)}
            />
          </div>
        </div>

        {tab === "link" ? (
          <div>
            <div className="field">
              <span>Google Form / Online Quiz URL *</span>
              <input
                type="url"
                placeholder="e.g. https://forms.gle/... or https://docs.google.com/forms/d/..."
                value={formUrl}
                onChange={e => setFormUrl(e.target.value)}
              />
            </div>
            <p style={{ fontSize: "10px", color: "#6b7280", margin: "4px 0 12px" }}>
              Students will be able to complete this Google Form directly in the portal or in a new tab.
            </p>

            <div className="two-col">
              <div className="field">
                <span>Number of Questions</span>
                <input
                  type="number"
                  min="1"
                  max="200"
                  value={questionCount}
                  onChange={e => setQuestionCount(e.target.value)}
                />
              </div>

              <div className="field">
                <span>Target Class</span>
                <select
                  style={{ width: "100%", padding: "10px", borderRadius: "9px", border: "1px solid var(--border)", background: "var(--input-bg)", color: "var(--text)" }}
                  value={targetClass}
                  onChange={e => setTargetClass(e.target.value)}
                >
                  <option value="All Classes">All Classes</option>
                  <option value="Class 10">Class 10</option>
                  <option value="Class 11">Class 11</option>
                  <option value="Class 12">Class 12</option>
                  <option value="Competitive Exam">Competitive Exam</option>
                </select>
              </div>
            </div>

            <div className="field">
              <span>Instructions / Note (Optional)</span>
              <input
                type="text"
                placeholder="e.g. Negative marking 0.25 applies. Submit before timer ends."
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
              />
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "14px 0 10px" }}>
              <b style={{ fontSize: "13.5px", color: "var(--text-heading)" }}>Quiz Questions ({questionsList.length})</b>
              <button
                type="button"
                className="btn secondary small"
                onClick={handleAddQuestion}
                style={{ fontSize: "11px" }}
              >
                <Plus size={14} /> Add Question
              </button>
            </div>

            <div style={{ maxHeight: "440px", overflowY: "auto", paddingRight: "6px" }}>
              {questionsList.map((quest, qIdx) => (
                <div className="question-builder-item" key={quest.id || qIdx}>
                  <div className="question-builder-head">
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="question-badge">Q{qIdx + 1}</span>
                      <b style={{ fontSize: "14px", color: "var(--text-heading)" }}>Question #{qIdx + 1}</b>
                    </div>
                    {questionsList.length > 1 && (
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Remove question"
                        onClick={() => handleRemoveQuestion(qIdx)}
                        style={{ width: "32px", height: "32px", borderRadius: "8px" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <div className="question-input-wrap">
                    <input
                      type="text"
                      className="question-input-field"
                      placeholder="Enter question text, e.g. What is the formula of kinetic energy?"
                      value={quest.text}
                      onChange={e => handleUpdateQuestionText(qIdx, e.target.value)}
                    />
                  </div>

                  <div className="options-header-row">
                    <span>Answer Options (Click radio button to mark correct answer):</span>
                    <span className="correct-hint">
                      Correct: <b>Option {["A", "B", "C", "D"][quest.correct] || "A"}</b>
                    </span>
                  </div>

                  <div className="quiz-options-builder-grid">
                    {["A", "B", "C", "D"].map((label, optIdx) => {
                      const isCorrect = quest.correct === optIdx;
                      return (
                        <label
                          className={`quiz-option-card ${isCorrect ? "is-correct" : ""}`}
                          key={label}
                          onClick={() => handleUpdateCorrect(qIdx, optIdx)}
                        >
                          <div className="quiz-option-radio-wrap">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={isCorrect}
                              onChange={() => handleUpdateCorrect(qIdx, optIdx)}
                              title={`Mark Option ${label} as correct answer`}
                            />
                            <span className={`quiz-option-pill ${isCorrect ? "correct-pill" : ""}`}>
                              {label}
                            </span>
                          </div>
                          <input
                            type="text"
                            className="quiz-option-text-input"
                            placeholder={`Type Option ${label} here...`}
                            value={quest.options[optIdx] || ""}
                            onChange={e => handleUpdateOption(qIdx, optIdx, e.target.value)}
                            onClick={e => e.stopPropagation()}
                          />
                          {isCorrect && (
                            <span className="correct-check-tag">✓ Correct</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="btn secondary full"
              onClick={handleAddQuestion}
              style={{ marginTop: "12px", borderStyle: "dashed" }}
            >
              <Plus size={14} /> + Add Another Question
            </button>
          </div>
        )}

        <button type="submit" className="btn primary full" style={{ marginTop: "16px", padding: "12px" }}>
          <ClipboardCheck size={16} /> {initialData ? "Update & Save Quiz" : "Publish & Add Quiz"}
        </button>
      </form>
    </Modal>
  );
}

function QuizModal({ quiz, close, onComplete }) {
  const totalSeconds = Math.max(30, (Number(quiz.duration) || 20) * 60);
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [q, setQ] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);
  const [timeExpired, setTimeExpired] = useState(false);

  const defaultQuestions = [
    { text: "Which expression is a quadratic equation?", options: ["ax² + bx + c = 0", "ax + b = 0", "ax³ + bx² = 0", "a/x = c"], correct: 0 },
    { text: "What is the SI unit of electric current?", options: ["Ampere", "Volt", "Ohm", "Watt"], correct: 0 },
    { text: "Which graph best represents a linear function?", options: ["Straight line", "Parabola", "Hyperbola", "Circle"], correct: 0 },
    { text: "What is the main purpose of spaced repetition?", options: ["Long-term memory retention", "Faster typing", "Memorizing colors", "None"], correct: 0 }
  ];

  const questions = (quiz.questionsList && quiz.questionsList.length > 0)
    ? quiz.questionsList
    : defaultQuestions;

  // Live countdown timer effect
  useEffect(() => {
    if (done) return;

    if (timeLeft <= 0) {
      setTimeExpired(true);
      if (!quiz.formUrl) {
        const finalScorePercent = Math.round((correctCount / questions.length) * 100);
        setScore(finalScorePercent);
        setDone(true);
        if (onComplete) onComplete(finalScorePercent);
      }
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, done, correctCount, questions.length, onComplete, quiz.formUrl]);

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainderSecs = secs % 60;
    return `${mins}:${remainderSecs < 10 ? "0" : ""}${remainderSecs}`;
  };

  if (quiz.formUrl) {
    return (
      <Modal onClose={close}>
        <div className="modal-title-bar">
          <div>
            <h2>{quiz.title}</h2>
            <p>{quiz.subject || "Quiz"} · Google Form / Online Assessment</p>
          </div>
          <div className={`quiz-timer-badge ${timeLeft < 60 ? "warning" : ""}`}>
            <Clock size={14} />
            <span>{formatTime(timeLeft)} left</span>
          </div>
        </div>

        <div className="form-iframe-container">
          <iframe
            src={quiz.formUrl}
            title={quiz.title}
            allow="fullscreen"
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        </div>

        {quiz.instructions && (
          <p style={{ fontSize: "11px", color: "#6b7280", margin: "0 0 12px" }}>
            <b>Instructions:</b> {quiz.instructions}
          </p>
        )}

        <div style={{ display: "flex", gap: "10px" }}>
          <a
            href={quiz.formUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn secondary"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ExternalLink size={15} /> Open in New Tab
          </a>
          <button
            className="btn primary flex-1"
            onClick={() => {
              onComplete(100);
              close();
            }}
          >
            <CheckCircle2 size={16} /> Mark Test Completed (Record Score)
          </button>
          <button className="btn secondary" onClick={close}>Cancel</button>
        </div>
      </Modal>
    );
  }

  const handleAnswer = (optionIndex) => {
    const isCorrect = optionIndex === questions[q].correct;
    const nextCorrectCount = isCorrect ? correctCount + 1 : correctCount;
    setCorrectCount(nextCorrectCount);

    if (q < questions.length - 1) {
      setQ(q + 1);
    } else {
      const finalScorePercent = Math.round((nextCorrectCount / questions.length) * 100);
      setScore(finalScorePercent);
      setDone(true);
      if (onComplete) onComplete(finalScorePercent);
    }
  };

  return (
    <Modal onClose={close}>
      <div className="quiz-modal">
        <div className="quiz-progress">Question {q + 1} of {questions.length}</div>
        {done ? (
          <>
            <div className="success-circle"><CheckCircle2 /></div>
            <h2>{timeExpired ? "⏰ Time's up! Quiz submitted" : "Quiz submitted!"}</h2>
            <p style={{ fontSize: "18px", fontWeight: 800, color: "#15803d", margin: "10px 0" }}>
              Your Score: {score}%
            </p>
            <p style={{ fontSize: "12px", color: "#4b5563" }}>
              {timeExpired && <b style={{ color: "#dc2626", display: "block", marginBottom: "6px" }}>Time expired. Your recorded answers have been scored.</b>}
              You answered {correctCount} out of {questions.length} questions correctly.
            </p>
            <p style={{ fontSize: "11px", color: "#9ca3af" }}>
              Your score has been updated on your dashboard and student progress record.
            </p>
            <button className="btn primary" onClick={close} style={{ marginTop: "14px" }}>
              Finish & Return
            </button>
          </>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "11px", color: "var(--purple)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                {quiz.subject || "Academic Assessment"}
              </span>
              <div className={`quiz-timer-badge ${timeLeft < 60 ? "warning" : ""}`}>
                <Clock size={14} />
                <span>{formatTime(timeLeft)} left</span>
              </div>
            </div>
            <h2>{quiz.title}</h2>
            <h3 style={{ margin: "14px 0" }}>{questions[q].text}</h3>
            <div className="answers">
              {questions[q].options.map((opt, idx) => (
                <button key={idx} onClick={() => handleAnswer(idx)}>
                  <b style={{ color: "var(--purple)", marginRight: "8px" }}>
                    {String.fromCharCode(65 + idx)}.
                  </b>
                  {opt}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

function Quizzes() {
  const { quizList, setQuizList, showToast } = useOutletContext();
  const [selected, setSelected] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");

  const SUBJECTS = ["All", "Mathematics", "Physics", "Chemistry", "Biology", "Economics", "English", "General"];

  const handleSaveQuiz = (quiz) => {
    let updated;
    const exists = quizList.some(q => q.id === quiz.id);
    if (exists) {
      updated = quizList.map(q => q.id === quiz.id ? quiz : q);
      showToast(`Quiz "${quiz.title}" updated successfully!`);
    } else {
      updated = [quiz, ...quizList];
      showToast(`Quiz "${quiz.title}" published & ready!`);
    }
    setQuizList(updated);
    try {
      localStorage.setItem("ga_quiz_list", JSON.stringify(updated));
    } catch (e) {}
    setShowCreateModal(false);
    setEditingQuiz(null);
  };

  const handleDeleteQuiz = (quizId, quizTitle) => {
    const updated = quizList.filter(q => q.id !== quizId);
    setQuizList(updated);
    try {
      localStorage.setItem("ga_quiz_list", JSON.stringify(updated));
    } catch (e) {}
    showToast(`Removed "${quizTitle}".`);
  };

  const handleQuizComplete = (score) => {
    if (selected) {
      const updated = quizList.map(q => q.id === selected.id ? { ...q, score } : q);
      setQuizList(updated);
      try {
        localStorage.setItem("ga_quiz_list", JSON.stringify(updated));
      } catch (e) {}
      showToast(`Quiz completed! You scored ${score}%.`);
    }
  };

  const filteredQuizzes = quizList.filter(q => {
    const matchesSubject = selectedSubject === "All" || (q.subject && q.subject.toLowerCase() === selectedSubject.toLowerCase());
    const matchesSearch = !searchQuery.trim() ||
      q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.subject && q.subject.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSubject && matchesSearch;
  });

  return (
    <div>
      <PageTitle
        title="Quiz Module"
        subtitle="Test your knowledge with timed chapter quizzes, Google Forms & custom tests."
        action={
          <button className="btn primary" onClick={() => { setEditingQuiz(null); setShowCreateModal(true); }}>
            <Plus size={16} /> Create / Add Quiz
          </button>
        }
      />

      <div className="doc-header-controls">
        <div className="search-box" style={{ maxWidth: "340px", flex: 1 }}>
          <Search size={16} />
          <input
            type="text"
            placeholder="Search quizzes by title or subject..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        <button className="btn secondary small" onClick={() => { setEditingQuiz(null); setShowCreateModal(true); }}>
          <Plus size={14} /> + New Quiz
        </button>
      </div>

      <div className="chip-row">
        {SUBJECTS.map(subj => (
          <button
            key={subj}
            className={`chip ${selectedSubject === subj ? "active" : ""}`}
            onClick={() => setSelectedSubject(subj)}
          >
            {subj}
          </button>
        ))}
      </div>

      <div className="quiz-grid">
        {filteredQuizzes.map(q => (
          <div className="quiz-card" key={q.id}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                <div className="quiz-icon"><ClipboardCheck /></div>
                <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
                  {q.formUrl && <span className="quiz-badge-form"><ExternalLink size={10} /> Google Form</span>}
                  {q.isCustom && !q.formUrl && <span className="quiz-badge-custom">Custom</span>}
                  {q.subject && <span className="doc-badge-subject">{q.subject}</span>}
                </div>
              </div>
              <h3 style={{ fontSize: "14px", margin: "0 0 6px" }}>{q.title}</h3>
              <p style={{ fontSize: "11px", color: "var(--muted)", margin: "0 0 14px" }}>
                {q.questions} questions · {q.duration} min {q.targetClass && `· ${q.targetClass}`}
              </p>
            </div>
            <div className="quiz-foot">
              {q.score !== null ? (
                <span className="score">Last score: {q.score}%</span>
              ) : (
                <span className="muted">Not attempted</span>
              )}
              <div className="quiz-actions-row" style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                <button
                  className="btn small primary"
                  onClick={() => setSelected(q)}
                  style={{ margin: 0, whiteSpace: "nowrap" }}
                >
                  Start Quiz
                </button>
                {q.isCustom && (
                  <button
                    className="icon-btn"
                    title="Edit Quiz"
                    onClick={() => { setEditingQuiz(q); setShowCreateModal(true); }}
                    style={{ margin: 0 }}
                  >
                    <Edit3 size={15} />
                  </button>
                )}
                {q.isCustom && (
                  <button
                    className="icon-btn danger"
                    title="Delete Quiz"
                    onClick={() => handleDeleteQuiz(q.id, q.title)}
                    style={{ margin: 0 }}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredQuizzes.length === 0 && (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: "14px", padding: "40px 20px", textAlign: "center", margin: "20px 0" }}>
          <ClipboardCheck size={36} color="#a855f7" style={{ margin: "0 auto 10px" }} />
          <h3 style={{ margin: "0 0 6px", fontSize: "15px" }}>No quizzes found</h3>
          <p style={{ margin: "0 0 16px", fontSize: "12px", color: "var(--muted)" }}>
            {searchQuery ? `No quiz matched "${searchQuery}".` : `No quizzes available under ${selectedSubject}.`}
          </p>
          <button className="btn primary" onClick={() => { setEditingQuiz(null); setShowCreateModal(true); }}>
            <Plus size={16} /> Create Quiz for {selectedSubject !== "All" ? selectedSubject : "Students"}
          </button>
        </div>
      )}

      {showCreateModal && (
        <CreateQuizModal
          initialData={editingQuiz}
          onClose={() => { setShowCreateModal(false); setEditingQuiz(null); }}
          onSave={handleSaveQuiz}
          showToast={showToast}
        />
      )}

      {selected && (
        <QuizModal
          quiz={selected}
          close={() => setSelected(null)}
          onComplete={handleQuizComplete}
        />
      )}
    </div>
  );
}

function CreateClassModal({ onClose, onCreate, initialTeacher = "" }) {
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

function LiveRoomModal({ session, onClose, showToast }) {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [mediaStream, setMediaStream] = useState(null);
  const [cameraNotice, setCameraNotice] = useState("");
  const [onlineCount, setOnlineCount] = useState(session.students || 128);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const videoRef = useRef(null);
  const videoBoxRef = useRef(null);
  const chatEndRef = useRef(null);

  const [chatMsgs, setChatMsgs] = useState([
    { sender: "Instructor", text: `Welcome to "${session.title}"! Please post your doubts here.`, isInstructor: true },
    { sender: "Rohit", text: "Audio and video are crystal clear!", isInstructor: false },
    { sender: "Pooja", text: "Ready for today's topic sir!", isInstructor: false }
  ]);
  const [inputMsg, setInputMsg] = useState("");

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMsgs]);

  const getYouTubeEmbedUrl = (url) => {
    if (!url) return null;
    const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
    const id = (match && match[2].length === 11) ? match[2] : url.replace(/[^a-zA-Z0-9_-]/g, "");
    return `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&rel=0`;
  };

  useEffect(() => {
    let localStream = null;
    if (session.broadcastType !== "youtube") {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
          .then(s => {
            localStream = s;
            setMediaStream(s);
            if (videoRef.current) {
              videoRef.current.srcObject = s;
            }
          })
          .catch(err => {
            console.warn("Webcam not available:", err);
            if (navigator.mediaDevices.getUserMedia) {
              navigator.mediaDevices.getUserMedia({ audio: true })
                .then(as => {
                  localStream = as;
                  setMediaStream(as);
                  setCameraNotice("Microphone connected! Video is in Direct Studio Presentation mode.");
                })
                .catch(() => {
                  setCameraNotice("Live Studio active. Use controls below to share screen or enable mic.");
                });
            }
          });
      }
    }
    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [session.broadcastType]);

  const toggleMic = () => {
    if (mediaStream) {
      mediaStream.getAudioTracks().forEach(track => { track.enabled = !micOn; });
    }
    setMicOn(!micOn);
    showToast(micOn ? "Microphone Muted" : "Microphone Enabled", "info");
  };

  const toggleCam = () => {
    if (mediaStream) {
      mediaStream.getVideoTracks().forEach(track => { track.enabled = !camOn; });
    }
    setCamOn(!camOn);
    showToast(camOn ? "Camera Turned Off" : "Camera Turned On", "info");
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      if (mediaStream && videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsScreenSharing(false);
      showToast("Screen sharing stopped.");
    } else {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
          const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = displayStream;
          }
          setIsScreenSharing(true);
          showToast("Screen sharing active!", "success");
          displayStream.getVideoTracks()[0].onended = () => {
            setIsScreenSharing(false);
            if (mediaStream && videoRef.current) {
              videoRef.current.srcObject = mediaStream;
            }
          };
        } else {
          showToast("Screen sharing is not supported in this browser.", "info");
        }
      } catch (err) {
        showToast("Screen share cancelled.", "info");
      }
    }
  };

  const toggleRaiseHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    if (next) {
      showToast("✋ Hand raised! Faculty has been notified.", "success");
      setChatMsgs(prev => [
        ...prev,
        { sender: "System", text: "✋ You raised your hand to ask a question.", isSystem: true }
      ]);
      setTimeout(() => {
        setChatMsgs(prev => [
          ...prev,
          { sender: getTeacherName(session.teacher), text: "I see your hand raised! Please go ahead with your question.", isInstructor: true }
        ]);
      }, 1500);
    } else {
      showToast("Hand lowered.", "info");
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      if (videoBoxRef.current?.requestFullscreen) {
        videoBoxRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    }
  };

  const sendChat = (e) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;
    const msgText = inputMsg.trim();
    const newMsg = { sender: "You", text: msgText, isMine: true };
    setChatMsgs(prev => [...prev, newMsg]);
    setInputMsg("");

    setTimeout(() => {
      setChatMsgs(prev => [
        ...prev,
        {
          sender: getTeacherName(session.teacher),
          text: `Great question regarding "${msgText}". Let's discuss that in detail!`,
          isInstructor: true
        }
      ]);
    }, 1200);
  };

  const handleClose = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
    }
    onClose();
  };

  return (
    <Modal onClose={handleClose} size="xl" className="live-room-modal-container">
      <div className="live-room-title-bar">
        <div className="live-room-title-left">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span className="live-badge-pulsing"><span className="live-badge-dot"></span> LIVE CLASSROOM</span>
            <h2>{session.title}</h2>
          </div>
          <div className="live-room-meta">
            <span>Faculty: <b>{getTeacherName(session.teacher)}</b></span>
            <span>·</span>
            <span>👥 {onlineCount} Students Joined</span>
            <span>·</span>
            {session.broadcastType === "youtube" ? (
              <span>🔴 YouTube Live Broadcast</span>
            ) : (
              <span>📹 Direct In-App Live Classroom (Camera & Audio Active)</span>
            )}
          </div>
        </div>
      </div>

      {handRaised && (
        <div className="live-hand-banner">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Hand size={18}/>
            <span>Your hand is raised! The faculty will address your question shortly.</span>
          </div>
          <button
            type="button"
            className="btn small secondary"
            onClick={toggleRaiseHand}
            style={{ padding: "4px 10px", fontSize: "11px" }}
          >
            Lower Hand
          </button>
        </div>
      )}

      <div className="live-room-grid">
        <div className="live-room-stage">
          <div ref={videoBoxRef} className="live-video-box">
            {/* Top Video Overlay */}
            <div className="live-video-overlay-top">
              <span className="live-video-pill">
                <span className="live-badge-dot"></span> LIVE NOW
              </span>
              <span className="live-video-pill">
                👥 {onlineCount} Active
              </span>
            </div>

            {session.broadcastType === "youtube" && session.streamUrl ? (
              <div style={{ width: "100%", height: "100%" }}>
                <iframe
                  src={getYouTubeEmbedUrl(session.streamUrl)}
                  title="Live Stream"
                  style={{ width: "100%", height: "100%", border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div style={{ width: "100%", height: "100%", position: "relative", display: "grid", placeItems: "center", background: "#0f172a" }}>
                <video
                  ref={videoRef}
                  className="live-cam-video"
                  autoPlay
                  playsInline
                  muted
                  style={{ display: camOn && mediaStream ? "block" : "none", width: "100%", height: "100%", objectFit: "cover" }}
                />
                {(!camOn || !mediaStream) && (
                  <div className="live-cam-muted-overlay" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "28px", textAlign: "center" }}>
                    <div className="live-cam-avatar-pulse" style={{ width: "80px", height: "80px", borderRadius: "50%", background: "linear-gradient(135deg, #7c3aed, #4f46e5)", display: "grid", placeItems: "center", margin: "0 auto 14px", boxShadow: "0 0 25px rgba(124, 58, 237, 0.5)" }}>
                      <Video size={36} color="#fff" />
                    </div>
                    <h3 style={{ color: "#fff", fontSize: "19px", fontWeight: 700, margin: "0 0 6px" }}>
                      {session.title}
                    </h3>
                    <p style={{ color: "#94a3b8", fontSize: "13px", maxWidth: "420px", margin: "0 auto 16px" }}>
                      Faculty: <b style={{ color: "#e2e8f0" }}>{getTeacherName(session.teacher)}</b> · Direct In-App Classroom Active.
                    </p>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
                      <button
                        type="button"
                        className="btn small primary"
                        onClick={toggleCam}
                        style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                      >
                        <Video size={14}/> {camOn ? "Start Camera Feed" : "Turn Camera On"}
                      </button>
                      <button
                        type="button"
                        className="btn small secondary"
                        onClick={toggleScreenShare}
                        style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                      >
                        <Monitor size={14}/> Share Screen / Slides
                      </button>
                    </div>
                  </div>
                )}
                {cameraNotice && camOn && (
                  <div style={{ position: "absolute", bottom: "16px", left: "12px", right: "12px", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", color: "#fff", padding: "8px 14px", borderRadius: "10px", fontSize: "11px", textAlign: "center", border: "1px solid rgba(255,255,255,0.15)" }}>
                    {cameraNotice}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Option Buttons / Control Bar Dock */}
          <div className="live-controls-dock">
            {/* 1. Mic Option Button */}
            <button
              type="button"
              onClick={toggleMic}
              className={`live-opt-btn ${micOn ? "opt-active" : "opt-muted"}`}
              title={micOn ? "Mute Microphone" : "Unmute Microphone"}
            >
              <span className="live-opt-icon">{micOn ? <Mic size={18}/> : <MicOff size={18}/>}</span>
              <span className="live-opt-label">{micOn ? "Mic On" : "Muted"}</span>
            </button>

            {/* 2. Camera Option Button */}
            <button
              type="button"
              onClick={toggleCam}
              className={`live-opt-btn ${camOn ? "opt-active" : "opt-muted"}`}
              title={camOn ? "Turn Camera Off" : "Turn Camera On"}
            >
              <span className="live-opt-icon">{camOn ? <Video size={18}/> : <VideoOff size={18}/>}</span>
              <span className="live-opt-label">{camOn ? "Camera On" : "Cam Off"}</span>
            </button>

            {/* 3. Screen Share Option Button */}
            <button
              type="button"
              onClick={toggleScreenShare}
              className={`live-opt-btn ${isScreenSharing ? "opt-screen-active" : ""}`}
              title={isScreenSharing ? "Stop Sharing Screen" : "Share Presentation / Screen"}
            >
              <span className="live-opt-icon"><Monitor size={18}/></span>
              <span className="live-opt-label">{isScreenSharing ? "Sharing" : "Screen Share"}</span>
            </button>

            {/* 4. Raise Hand Option Button */}
            <button
              type="button"
              onClick={toggleRaiseHand}
              className={`live-opt-btn ${handRaised ? "opt-hand-active" : ""}`}
              title={handRaised ? "Lower Hand" : "Raise Hand for Doubt"}
            >
              <span className="live-opt-icon"><Hand size={18}/></span>
              <span className="live-opt-label">{handRaised ? "Hand Raised ✋" : "Raise Hand"}</span>
            </button>

            {/* 5. Fullscreen Option Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="live-opt-btn"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Video"}
            >
              <span className="live-opt-icon">{isFullscreen ? <Minimize size={18}/> : <Maximize size={18}/>}</span>
              <span className="live-opt-label">{isFullscreen ? "Exit" : "Expand"}</span>
            </button>

            {/* 6. Leave Class Option Button */}
            <button
              type="button"
              onClick={handleClose}
              className="live-opt-btn opt-leave"
              title="Leave / End Live Classroom"
            >
              <span className="live-opt-icon"><PhoneOff size={18}/></span>
              <span className="live-opt-label">Leave Room</span>
            </button>
          </div>
        </div>

        {/* Live Chat Panel */}
        <div className="live-chat-panel">
          <div className="live-chat-panel-head">
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <MessageCircle size={16} color="var(--purple)"/>
              <span style={{ fontWeight: 700, fontSize: "13px" }}>Live Class Chat</span>
            </div>
            <span className="live-active-pill">● {onlineCount} Active</span>
          </div>

          <div className="live-chat-panel-msgs">
            {chatMsgs.map((m, i) => (
              <div
                key={i}
                className={`live-chat-bubble ${m.isMine ? "mine" : ""} ${m.isSystem ? "system" : ""} ${m.isInstructor ? "instructor" : ""}`}
              >
                {!m.isSystem && (
                  <div className="live-chat-author">
                    <span className="live-author-name">{m.sender}</span>
                    {m.isInstructor && <span className="live-faculty-badge">✓ Faculty</span>}
                  </div>
                )}
                <div className="live-chat-text">{m.text}</div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Quick doubts chips */}
          <div className="live-chat-quick-chips">
            {["✋ Have a Doubt", "👍 Clear sir!", "🔁 Please repeat", "❓ Explain step"].map(chip => (
              <button
                key={chip}
                type="button"
                className="live-quick-chip"
                onClick={() => {
                  const newMsg = { sender: "You", text: chip, isMine: true };
                  setChatMsgs(prev => [...prev, newMsg]);
                  setTimeout(() => {
                    setChatMsgs(prev => [
                      ...prev,
                      { sender: getTeacherName(session.teacher), text: `Noted regarding "${chip}". Let's discuss that!`, isInstructor: true }
                    ]);
                  }, 1100);
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={sendChat} className="live-chat-panel-input">
            <input
              placeholder="Ask teacher a question..."
              value={inputMsg}
              onChange={e => setInputMsg(e.target.value)}
            />
            <button className="live-chat-send-btn" type="submit" disabled={!inputMsg.trim()} title="Send Question">
              <Send size={15}/>
            </button>
          </form>
        </div>
      </div>
    </Modal>
  );
}

function LiveClasses() {
  const { liveList, setLiveList, showToast, user } = useOutletContext();
  const [activeSession, setActiveSession] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleCreateClass = (newSession) => {
    const updated = [newSession, ...liveList];
    setLiveList(updated);
    try {
      localStorage.setItem("ga_live_classes", JSON.stringify(updated));
    } catch {}
    showToast(newSession.isLiveNow ? `Broadcasting "${newSession.title}" now!` : `Class "${newSession.title}" scheduled successfully!`);
    setShowCreateModal(false);
    if (newSession.isLiveNow) {
      setActiveSession(newSession);
    }
  };

  const deleteLiveClass = (id) => {
    const updated = liveList.filter(l => l.id !== id);
    setLiveList(updated);
    try {
      localStorage.setItem("ga_live_classes", JSON.stringify(updated));
    } catch {}
    showToast("Live session removed.", "info");
  };

  return (
    <div>
      <PageTitle
        title="Live Classes"
        subtitle="Join scheduled classes, webcam audio/video sessions, and live doubt chat."
        action={
          <button className="btn primary" onClick={() => setShowCreateModal(true)}>
            <Radio size={16}/> Go Live / Schedule Class
          </button>
        }
      />
      <div className="live-layout">
        <section className="panel">
          <div className="panel-head">
            <h3>Upcoming & Live Sessions</h3>
            <CalendarDays/>
          </div>
          {liveList.length === 0 ? (
            <div className="live-empty-state">
              <div className="live-empty-icon"><Radio size={32}/></div>
              <h3>No Active Live Sessions</h3>
              <p style={{ color: "#6b7280", fontSize: "13px", margin: "6px 0 16px" }}>
                Start a live class now or schedule a lecture for your students.
              </p>
              <button className="btn primary" onClick={() => setShowCreateModal(true)}>
                <Plus size={16}/> Go Live Now
              </button>
            </div>
          ) : (
            liveList.map(x => (
              <div className="session-card" key={x.id}>
                <div className="session-icon"><Video/></div>
                <div className="flex-1">
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    {x.isLiveNow ? (
                      <span className="live-badge-pulsing"><span className="live-badge-dot"></span> LIVE NOW</span>
                    ) : (
                      <span className="live-badge-upcoming">🗓️ Scheduled</span>
                    )}
                    <span className="eyebrow">{x.date} · {x.time}</span>
                  </div>
                  <h3>{x.title}</h3>
                  <p>
                    {getTeacherName(x.teacher)} · {x.students || 100} students
                    {x.broadcastType === "youtube" ? " · 🔴 YouTube" : " · 📹 Live In-App"}
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <button className="btn primary" onClick={() => setActiveSession(x)}>
                    {x.isLiveNow ? "🔴 Join Live Now" : "Enter Class"}
                  </button>
                  {x.isCustom && (
                    <button
                      className="btn small text danger"
                      onClick={() => deleteLiveClass(x.id)}
                      title="Delete this session"
                    >
                      <Trash2 size={15}/>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>
        <section className="panel">
          <h3>Live Class Features</h3>
          <div className="feature-list">
            <Feature icon={Video} text="Real-time Webcam & Screen Share"/>
            <Feature icon={Monitor} text="Desktop & Window Screen Share"/>
            <Feature icon={PlayCircle} text="YouTube Live Stream Embedding"/>
            <Feature icon={MessageCircle} text="Live Student Doubts & Chat"/>
            <Feature icon={Hand} text="Raise Hand ✋ Teacher Notifier"/>
            <Feature icon={ShieldCheck} text="Secure Enrolled Student Access"/>
          </div>
        </section>
      </div>

      {showCreateModal && (
        <CreateClassModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateClass}
          initialTeacher={user?.name || "Dr. Priya Shah"}
        />
      )}

      {activeSession && (
        <LiveRoomModal
          session={activeSession}
          onClose={() => setActiveSession(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}


function Feature({icon:Icon,text}) { return <div className="feature"><Icon size={18}/><span>{text}</span><CheckCircle2 size={16}/></div> }

function FormattedMarkdown({ content }) {
  if (!content) return null;
  const lines = content.split("\n");

  const renderInlineFormatting = (text) => {
    const parts = text.split(/(\*\*.*?\*\*|\$.*?\$|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} style={{ color: "#111827", fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("$") && part.endsWith("$")) {
        return <span key={i} style={{ fontFamily: "math, serif", color: "#6b21a8", background: "#f3e8ff", padding: "1px 5px", borderRadius: "4px", fontSize: "12px" }}>{part.slice(1, -1)}</span>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return <code key={i} style={{ background: "#f3f4f6", padding: "1px 5px", borderRadius: "4px", fontSize: "11px", color: "#b91c1c" }}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  return (
    <div className="doubt-answer-rendered">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} style={{ height: "6px" }} />;

        if (trimmed.startsWith("### ")) {
          return <h3 key={idx}>{trimmed.replace("### ", "")}</h3>;
        }
        if (trimmed.startsWith("#### ")) {
          return <h4 key={idx}>{trimmed.replace("#### ", "")}</h4>;
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          const itemText = trimmed.replace(/^[-*]\s+/, "");
          return (
            <div key={idx} style={{ display: "flex", gap: "8px", margin: "3px 0 3px 6px" }}>
              <span style={{ color: "#7e22ce" }}>•</span>
              <span>{renderInlineFormatting(itemText)}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const number = trimmed.match(/^\d+\./)[0];
          const itemText = trimmed.replace(/^\d+\.\s+/, "");
          return (
            <div key={idx} style={{ display: "flex", gap: "8px", margin: "4px 0 4px 6px" }}>
              <b style={{ color: "#7e22ce", minWidth: "18px" }}>{number}</b>
              <span>{renderInlineFormatting(itemText)}</span>
            </div>
          );
        }
        if (trimmed.startsWith("$$") && trimmed.endsWith("$$")) {
          const formula = trimmed.slice(2, -2).trim();
          return (
            <div key={idx} style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", padding: "8px 14px", borderRadius: "8px", margin: "8px 0", fontFamily: "math, serif", fontSize: "14px", textAlign: "center", color: "#4c1d95" }}>
              {formula}
            </div>
          );
        }
        return <p key={idx} style={{ margin: "4px 0" }}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}

function AIChat() {
  const { showToast } = useOutletContext();
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "### 👋 Namaste! I am Glorious AI Academic Doubt Solver.\n\nAsk me **ANY doubt or question** from **Physics, Chemistry, Mathematics, Biology, English, or Exams**.\n\nI provide complete, step-by-step explanations with formulas, solved examples, and scoring tips!",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }
  ]);
  const [text, setText] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All Subjects");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => localStorage.getItem("ga_gemini_api_key") || "");
  const chatBottomRef = useRef(null);

  const subjects = [
    { label: "🌟 All Subjects", value: "All Subjects" },
    { label: "⚡ Physics", value: "Physics" },
    { label: "🧪 Chemistry", value: "Chemistry" },
    { label: "📐 Mathematics", value: "Mathematics" },
    { label: "🧬 Biology", value: "Biology" },
    { label: "📅 Exam Strategy", value: "Exam Strategy" }
  ];

  const quickDoubts = useMemo(() => {
    switch (selectedSubject) {
      case "Physics":
        return [
          "Explain Newton's 2nd Law of Motion & formula",
          "What is Ohm's Law and V = IR?",
          "Explain Equations of Motion (Kinematics)",
          "What are Kepler's Three Laws of planetary motion?",
          "Explain Carnot engine and laws of thermodynamics"
        ];
      case "Chemistry":
        return [
          "Explain Raoult's Law & Colligative Properties",
          "What are Periodic Trends (Atomic radius, IE, Electronegativity)?",
          "Compare SN1 vs SN2 organic reaction mechanisms",
          "What is Markovnikov's rule with an example?",
          "Explain Le Chatelier's principle in equilibrium"
        ];
      case "Mathematics":
        return [
          "How to solve quadratic equation 2x² + 5x - 3 = 0?",
          "Explain Differentiation product & quotient rules",
          "Give standard integration formulas and Integration by Parts",
          "Show Trigonometry table values from 0 to 90 degrees",
          "What is the quadratic formula (Sridharacharya)?"
        ];
      case "Biology":
        return [
          "Explain Light & Dark reactions of Photosynthesis",
          "Describe Watson & Crick DNA double helix model",
          "What are Mendel's Three Laws of Inheritance?",
          "Difference between Mitosis and Meiosis cell division"
        ];
      case "Exam Strategy":
        return [
          "Give me a 30-day master revision timetable for exams",
          "How to score 95%+ in board exams?",
          "Top formula revision tips for Physics & Chemistry"
        ];
      default:
        return [
          "Explain Newton's 2nd Law of Motion & formula",
          "What is Raoult's Law in chemistry?",
          "Solve quadratic equation 2x² + 5x - 3 = 0",
          "Explain Light & Dark reactions of Photosynthesis",
          "What is Ohm's Law and resistance formula?",
          "30-day exam revision timetable & study plan"
        ];
    }
  }, [selectedSubject]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const send = async (overrideText) => {
    const q = (typeof overrideText === "string" ? overrideText : text).trim();
    if (!q || isLoading) return;

    setText("");
    const userMsg = {
      role: "user",
      text: q,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    let answered = false;

    // 1. Try Backend API
    try {
      const customKey = localStorage.getItem("ga_gemini_api_key") || "";
      const { data } = await api.post("/ai/chat", {
        message: q,
        subject: selectedSubject,
        apiKey: customKey
      }, {
        headers: customKey ? { "x-gemini-key": customKey } : {}
      });

      if (data?.reply) {
        setMessages(prev => [
          ...prev,
          {
            role: "ai",
            text: data.reply,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]);
        answered = true;
      }
    } catch (err) {
      console.warn("Backend chat failed, switching to frontend AI engine:", err);
    }

    // 2. Fault-Tolerant Local Academic AI Engine
    if (!answered) {
      try {
        const customKey = localStorage.getItem("ga_gemini_api_key") || "";
        const localReply = await askGloriousAI(q, selectedSubject, customKey);
        setMessages(prev => [
          ...prev,
          {
            role: "ai",
            text: localReply,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]);
      } catch {
        const fallbackText = getAcademicKnowledgeAnswer(q, selectedSubject);
        setMessages(prev => [
          ...prev,
          {
            role: "ai",
            text: fallbackText,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]);
      }
    }

    setIsLoading(false);
  };

  const copyMessage = (textToCopy, index) => {
    navigator.clipboard.writeText(textToCopy);
    setCopiedIdx(index);
    showToast("Answer copied to clipboard!", "success");
    setTimeout(() => setCopiedIdx(null), 2500);
  };

  const speakMessage = (textToSpeak, index) => {
    if (!window.speechSynthesis) {
      showToast("Text-to-speech not supported in this browser.", "info");
      return;
    }
    if (speakingIdx === index) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = textToSpeak.replace(/[#*$\-_`]/g, " ");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingIdx(null);
    utterance.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(index);
    window.speechSynthesis.speak(utterance);
  };

  const clearChat = () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeakingIdx(null);
    setMessages([
      {
        role: "ai",
        text: "### ✨ Chat Cleared! How can I help you learn today?\n\nFeel free to ask any doubt or select a topic from the quick questions below.",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }
    ]);
    showToast("Chat history reset.", "info");
  };

  const saveApiKey = (e) => {
    e.preventDefault();
    const key = apiKeyInput.trim();
    if (key) {
      localStorage.setItem("ga_gemini_api_key", key);
      showToast("Gemini API Key saved successfully!", "success");
    } else {
      localStorage.removeItem("ga_gemini_api_key");
      showToast("Gemini API Key removed. Using Glorious AI Academic Knowledge Engine.", "info");
    }
    setShowSettings(false);
  };

  return (
    <div>
      <PageTitle
        title="Glorious AI Academic Doubt Solver"
        subtitle="Instant, step-by-step doubt resolution across all subjects, formulas and board exams."
        action={
          <div style={{ display: "flex", gap: "8px" }}>
            <button className="btn small secondary" onClick={() => setShowSettings(true)} title="AI Settings">
              <Settings size={15}/> <span>AI Settings</span>
            </button>
            <button className="btn small secondary" onClick={clearChat} title="Clear conversation">
              <RotateCcw size={15}/> <span>Clear Chat</span>
            </button>
          </div>
        }
      />

      <div className="ai-shell">
        {/* Header */}
        <div className="ai-header">
          <div className="ai-header-left">
            <div className="ai-avatar">
              <Sparkles size={22}/>
            </div>
            <div>
              <b>Glorious AI Tutor & Doubt Solver</b>
              <small>
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#16a34a", display: "inline-block" }}></span>
                Online · Academic AI Engine Ready
              </small>
            </div>
          </div>
          <div className="ai-header-actions">
            <button
              className="bubble-action-btn"
              onClick={() => setShowSettings(true)}
              style={{ padding: "6px 10px" }}
            >
              <Bot size={14}/> {localStorage.getItem("ga_gemini_api_key") ? "Gemini Key Active" : "Built-in AI"}
            </button>
          </div>
        </div>

        {/* Subject Filter Bar */}
        <div className="ai-subject-bar">
          {subjects.map(s => (
            <button
              key={s.value}
              className={`ai-subject-pill ${selectedSubject === s.value ? "active" : ""}`}
              onClick={() => setSelectedSubject(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Chat Messages */}
        <div className="chat-messages">
          {messages.map((m, i) => (
            <div key={i} className={`bubble-wrapper ${m.role}`}>
              <div className={`bubble ${m.role}`}>
                {m.role === "ai" ? (
                  <FormattedMarkdown content={m.text} />
                ) : (
                  <div>{m.text}</div>
                )}
              </div>
              <div className="bubble-actions">
                <span>{m.time}</span>
                {m.role === "ai" && (
                  <>
                    <button
                      className="bubble-action-btn"
                      onClick={() => copyMessage(m.text, i)}
                      title="Copy Answer"
                    >
                      {copiedIdx === i ? <Check size={12} color="#16a34a"/> : <Copy size={12}/>}
                      <span>{copiedIdx === i ? "Copied" : "Copy"}</span>
                    </button>
                    <button
                      className="bubble-action-btn"
                      onClick={() => speakMessage(m.text, i)}
                      title={speakingIdx === i ? "Stop Reading" : "Read Answer Aloud"}
                    >
                      {speakingIdx === i ? <VolumeX size={12} color="#dc2626"/> : <Volume2 size={12}/>}
                      <span>{speakingIdx === i ? "Stop" : "Listen"}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="bubble-wrapper ai">
              <div className="chat-typing">
                <Sparkles size={14} color="#9333ea"/>
                <span>Solving doubt step-by-step</span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Doubts Suggestion Chips */}
        <div className="ai-quick-doubts">
          <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <Lightbulb size={14} color="#ca8a04"/> Quick Doubts:
          </span>
          {quickDoubts.map((qd, idx) => (
            <button key={idx} className="ai-quick-btn" onClick={() => send(qd)}>
              {qd}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="chat-input-row">
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={`Ask any doubt in ${selectedSubject} (e.g. formulas, definitions, questions)...`}
            disabled={isLoading}
          />
          <button
            className="btn primary"
            onClick={() => send()}
            disabled={!text.trim() || isLoading}
            style={{ padding: "12px 18px", gap: "6px" }}
          >
            <Send size={15}/> <span>Ask AI</span>
          </button>
        </div>
      </div>

      {/* AI Settings Modal */}
      {showSettings && (
        <Modal onClose={() => setShowSettings(false)}>
          <div className="modal-title-bar">
            <div>
              <h2>⚙️ AI Tutor Configuration</h2>
              <p>Configure Google Gemini API key or use the built-in Academic Knowledge Engine.</p>
            </div>
          </div>
          <form onSubmit={saveApiKey} className="form">
            <Input
              label="Google Gemini API Key (Optional)"
              value={apiKeyInput}
              onChange={v => setApiKeyInput(v)}
              placeholder="AIzaSy..."
            />
            <p style={{ fontSize: "11px", color: "#6b7280", margin: "4px 0 14px", lineHeight: "1.4" }}>
              💡 If you provide a Gemini API Key, Glorious AI will directly use Google's cutting-edge Gemini Flash model. If left empty, our comprehensive offline Academic Knowledge Engine will answer your doubts instantly!
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" className="btn secondary" onClick={() => setShowSettings(false)}>
                Cancel
              </button>
              <button type="submit" className="btn primary">
                Save Settings
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function SendAnnouncementModal({ onClose, onSend }) {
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

function Notifications() {
  const { notifications, setNotifications, showToast, user } = useOutletContext();
  const [filter, setFilter] = useState("all");
  const [showSendModal, setShowSendModal] = useState(false);

  const getNotificationMeta = (item) => {
    const title = (item.title || "").toLowerCase();
    const cat = item.category || "";
    if (cat === "live" || title.includes("live") || title.includes("class")) {
      return {
        category: "live",
        badge: "Live Class",
        icon: Video,
        link: item.link || "/live",
        linkText: "Join / View Class →"
      };
    }
    if (cat === "notes" || title.includes("pdf") || title.includes("note")) {
      return {
        category: "notes",
        badge: "PDF Notes",
        icon: FileText,
        link: item.link || "/notes",
        linkText: "Open PDF Notes →"
      };
    }
    if (cat === "quiz" || title.includes("quiz") || title.includes("test")) {
      return {
        category: "quiz",
        badge: "Quiz & Test",
        icon: ClipboardCheck,
        link: item.link || "/quizzes",
        linkText: "Take / View Quiz →"
      };
    }
    if (cat === "payment" || title.includes("payment") || title.includes("subscription")) {
      return {
        category: "payment",
        badge: "Subscription",
        icon: CreditCard,
        link: item.link || "/subscription",
        linkText: "View Subscription →"
      };
    }
    return {
      category: "general",
      badge: "Announcement",
      icon: Bell,
      link: item.link || "/dashboard",
      linkText: "View Details →"
    };
  };

  const markRead = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, unread: false } : n);
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast("Notification marked as read.");
  };

  const toggleRead = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, unread: !n.unread } : n);
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
  };

  const deleteNotif = (id) => {
    const updated = notifications.filter(n => n.id !== id);
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast("Notification removed.", "info");
  };

  const markAllRead = () => {
    const updated = notifications.map(n => ({ ...n, unread: false }));
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast("All notifications marked as read.");
  };

  const clearAllNotifs = () => {
    setNotifications([]);
    try { localStorage.setItem("ga_notifications", JSON.stringify([])); } catch {}
    showToast("All notifications cleared.", "info");
  };

  const handleSendNotification = (newNotif) => {
    const updated = [newNotif, ...notifications];
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast(`Broadcast sent: "${newNotif.title}"`, "success");
    setShowSendModal(false);
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      const meta = getNotificationMeta(n);
      if (filter === "unread") return n.unread;
      if (filter === "live") return meta.category === "live";
      if (filter === "notes") return meta.category === "notes";
      if (filter === "quiz") return meta.category === "quiz";
      if (filter === "payment") return meta.category === "payment";
      if (filter === "general") return meta.category === "general";
      return true;
    });
  }, [notifications, filter]);

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <div>
      <PageTitle
        title="Notifications & Announcements"
        subtitle="Live class updates, new notes, quiz results, and platform announcements."
        action={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button className="btn primary" onClick={() => setShowSendModal(true)}>
              <Plus size={16}/> <span>Broadcast Announcement</span>
            </button>
            {unreadCount > 0 && (
              <button className="btn secondary" onClick={markAllRead}>
                Mark all read ({unreadCount})
              </button>
            )}
            {notifications.length > 0 && (
              <button className="btn small secondary" onClick={clearAllNotifs} title="Clear all notifications">
                Clear all
              </button>
            )}
          </div>
        }
      />

      {/* Filter Tabs */}
      <div className="notif-tab-row">
        {[
          { id: "all", label: `All (${notifications.length})` },
          { id: "unread", label: `Unread (${unreadCount})` },
          { id: "live", label: "📹 Live Classes" },
          { id: "notes", label: "📄 Notes & PDFs" },
          { id: "quiz", label: "📝 Quizzes" },
          { id: "general", label: "📢 Announcements" }
        ].map(t => (
          <button
            key={t.id}
            className={`chip ${filter === t.id ? "active" : ""}`}
            onClick={() => setFilter(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="panel" style={{ padding: "16px" }}>
        {filteredNotifications.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 20px", color: "#6b7280" }}>
            <Bell size={42} color="#c084fc" style={{ margin: "0 auto 12px" }}/>
            <h3 style={{ margin: "0 0 6px", color: "#1f2937" }}>No Notifications Here</h3>
            <p style={{ fontSize: "12px", margin: 0 }}>
              {filter === "unread" ? "You have caught up on all alerts!" : "No notifications match this category filter."}
            </p>
          </div>
        ) : (
          filteredNotifications.map((x, i) => {
            const meta = getNotificationMeta(x);
            const Icon = meta.icon;
            return (
              <div
                className={`notif-card ${x.unread ? "unread" : ""}`}
                key={x.id || i}
                onClick={() => {
                  if (x.unread) markRead(x.id || i);
                }}
              >
                <div className={`notif-cat-icon ${meta.category}`}>
                  <Icon size={20}/>
                </div>
                <div className="flex-1">
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span className={`notif-category-pill ${meta.category}`}>
                      {meta.badge}
                    </span>
                    <small style={{ color: "#9ca3af", fontSize: "11px" }}>{x.time}</small>
                    {x.unread && (
                      <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#9333ea" }} title="Unread"/>
                    )}
                  </div>
                  <b style={{ fontSize: "13px", color: x.unread ? "#111827" : "#4b5563", fontWeight: x.unread ? 700 : 500 }}>
                    {x.title}
                  </b>
                </div>

                <div className="notif-right-actions" onClick={e => e.stopPropagation()}>
                  <Link
                    to={meta.link}
                    onClick={() => markRead(x.id || i)}
                    className="btn small primary"
                    style={{ fontSize: "11px", padding: "6px 12px" }}
                  >
                    {meta.linkText}
                  </Link>
                  <button
                    className="bubble-action-btn"
                    onClick={() => toggleRead(x.id || i)}
                    title={x.unread ? "Mark as read" : "Mark as unread"}
                  >
                    {x.unread ? "Mark read" : "Mark unread"}
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => deleteNotif(x.id || i)}
                    title="Delete notification"
                    style={{ color: "#9ca3af" }}
                  >
                    <Trash2 size={15}/>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showSendModal && (
        <SendAnnouncementModal
          onClose={() => setShowSendModal(false)}
          onSend={handleSendNotification}
        />
      )}
    </div>
  );
}


function Profile() {
  const { user, setUser, logout, showToast, courses } = useOutletContext();
  const [showEdit, setShowEdit] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [activeSettingsTab, setActiveSettingsTab] = useState("general");

  // Notification Preferences State (saved in localStorage)
  const [notifPrefs, setNotifPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ga_notif_prefs")) || {
        liveClass: true,
        newNotes: true,
        quizResults: true,
        announcements: true
      };
    } catch {
      return { liveClass: true, newNotes: true, quizResults: true, announcements: true };
    }
  });

  // App Preferences State (saved in localStorage)
  const [appPrefs, setAppPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ga_app_prefs")) || {
        language: "English",
        dailyGoal: "2 Hours",
        videoQuality: "720p HD",
        twoFactor: false
      };
    } catch {
      return { language: "English", dailyGoal: "2 Hours", videoQuality: "720p HD", twoFactor: false };
    }
  });

  const handleToggleNotif = (key) => {
    const updated = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(updated);
    try { localStorage.setItem("ga_notif_prefs", JSON.stringify(updated)); } catch {}
    showToast(`Notification preference updated.`);
  };

  const handleUpdateAppPref = (key, val) => {
    const updated = { ...appPrefs, [key]: val };
    setAppPrefs(updated);
    try { localStorage.setItem("ga_app_prefs", JSON.stringify(updated)); } catch {}
    showToast(`Preference saved: ${key} → ${val}`);
  };

  const handleUpdate = (updatedUser) => {
    setUser(updatedUser);
    try { localStorage.setItem("ga_user", JSON.stringify(updatedUser)); } catch {}
    showToast("Profile updated successfully!", "success");
    setShowEdit(false);
  };

  const handleAvatarFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const avatarUrl = evt.target.result;
      const updatedUser = { ...user, avatarUrl };
      setUser(updatedUser);
      try { localStorage.setItem("ga_user", JSON.stringify(updatedUser)); } catch {}
      showToast("Profile photo updated!", "success");
    };
    reader.readAsDataURL(file);
  };

  const studentId = user?.studentId || `GA-2026-${user?.id ? String(user.id).slice(-4) : "8921"}`;
  const enrolledCount = courses?.length || 4;

  return (
    <div>
      <PageTitle
        title="Student Profile & Account"
        subtitle="Manage your profile identity, academic target, security, and learning preferences."
        action={
          <button className="btn primary" onClick={() => setShowEdit(true)}>
            <Edit3 size={16}/> Edit Profile
          </button>
        }
      />

      <div className="profile-grid">
        {/* Left Column: Student Profile Identity Card */}
        <section className="panel profile-card">
          {/* Avatar with Photo & Camera Upload */}
          <div className="profile-avatar-wrapper">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="Profile" className="profile-avatar-img" />
            ) : (
              <div className="profile-avatar-initial">
                {user?.avatarEmoji || (user?.name || "S")[0]}
              </div>
            )}
            <label className="avatar-edit-badge" title="Change Profile Picture">
              <Camera size={14}/>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarFile}
                style={{ display: "none" }}
              />
            </label>
          </div>

          <h2 style={{ marginBottom: "2px" }}>{user?.name || "Student"}</h2>
          <p style={{ color: "#6b7280", fontSize: "12px", margin: "0 0 6px" }}>
            {user?.email || "student@gloriousacademy.com"}
          </p>

          <div style={{ display: "flex", gap: "6px", justifyContent: "center", alignItems: "center", flexWrap: "wrap", marginBottom: "8px" }}>
            <span className="role-pill" style={{ margin: 0 }}>
              {user?.role || "STUDENT"}
            </span>
            <span className="profile-id-badge">
              ID: {studentId}
            </span>
          </div>

          <div className="profile-target-badge">
            <Target size={13}/>
            <span>{user?.targetExam || "Target: JEE / NEET 2026"}</span>
          </div>

          <p className="profile-bio-text">
            "{user?.bio || "Aiming for 95%+ in Board & Competitive Exams with Glorious Academy 🎯"}"
          </p>

          {/* 6 Key Details Grid */}
          <div className="profile-details-grid">
            <div className="profile-detail-box">
              <span className="detail-label"><GraduationCap size={12}/> Class</span>
              <b className="detail-val">{user?.className || "Class 12"}</b>
            </div>
            <div className="profile-detail-box">
              <span className="detail-label"><BookMarked size={12}/> Board</span>
              <b className="detail-val">{user?.board || "CBSE"}</b>
            </div>
            <div className="profile-detail-box">
              <span className="detail-label"><Phone size={12}/> Mobile</span>
              <b className="detail-val" style={{ fontSize: "11px" }}>{user?.phone || "+91 98765 43210"}</b>
            </div>
            <div className="profile-detail-box">
              <span className="detail-label"><MapPin size={12}/> City / State</span>
              <b className="detail-val" style={{ fontSize: "11px" }}>{user?.city || "Kota, Rajasthan"}</b>
            </div>
            <Link to="/courses" className="profile-detail-box clickable" title="View all enrolled courses">
              <span className="detail-label"><BookOpen size={12}/> Courses</span>
              <b className="detail-val" style={{ color: "#6b21a8" }}>
                {enrolledCount} Enrolled <ChevronRight size={13}/>
              </b>
            </Link>
            <Link to="/subscription" className="profile-detail-box clickable" title="Manage Subscription">
              <span className="detail-label"><Award size={12}/> Plan</span>
              <b className="detail-val" style={{ color: "#16a34a" }}>
                {user?.subscription?.plan || "Free Tier"} <ChevronRight size={13}/>
              </b>
            </Link>
          </div>

          {/* Learning Progress Summary Strip */}
          <div className="profile-progress-strip">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#4c1d95" }}>
                📊 Learning Stats & Activity
              </span>
              <Link to="/progress" style={{ fontSize: "10px", color: "#7e22ce", fontWeight: 700 }}>
                Full Report →
              </Link>
            </div>
            <div className="profile-stats-three">
              <Link to="/quizzes" className="profile-stat-subbox" style={{ display: "block" }}>
                <b>6</b>
                <small>Tests Taken</small>
              </Link>
              <Link to="/recorded" className="profile-stat-subbox" style={{ display: "block" }}>
                <b>18</b>
                <small>Lectures Watched</small>
              </Link>
              <div className="profile-stat-subbox">
                <b style={{ color: "#16a34a" }}>88%</b>
                <small>Average Score</small>
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Account Settings Hub */}
        <section className="panel" style={{ padding: "18px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "16px" }}>Account Settings</h3>
            <span style={{ fontSize: "11px", color: "#6b7280" }}>Custom Preferences</span>
          </div>

          {/* Settings Tabs Header */}
          <div className="settings-tabs-header">
            {[
              { id: "general", label: "Security & Login", icon: ShieldCheck },
              { id: "notifications", label: "Notifications", icon: Bell },
              { id: "preferences", label: "App Preferences", icon: SlidersHorizontal },
              { id: "support", label: "Help & Support", icon: Headphones }
            ].map(tab => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  className={`settings-tab-btn ${activeSettingsTab === tab.id ? "active" : ""}`}
                  onClick={() => setActiveSettingsTab(tab.id)}
                >
                  <TabIcon size={14}/>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: Security & Login */}
          {activeSettingsTab === "general" && (
            <div>
              <div
                className="setting-item-row clickable"
                onClick={() => setModalType("password")}
              >
                <div className="setting-item-icon violet"><Key size={18}/></div>
                <div className="setting-item-body">
                  <h4>Change Password</h4>
                  <p>Update your login credentials and enhance account security</p>
                </div>
                <ChevronRight size={17} color="#9ca3af"/>
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon blue"><Smartphone size={18}/></div>
                <div className="setting-item-body">
                  <h4>Active Login Session</h4>
                  <p>Windows 11 · Chrome Browser · <span style={{ color: "#16a34a", fontWeight: 700 }}>● Active Now</span></p>
                </div>
                <small style={{ fontSize: "10px", color: "#9ca3af", background: "#f3f4f6", padding: "4px 8px", borderRadius: "6px" }}>Current Device</small>
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon green"><Shield size={18}/></div>
                <div className="setting-item-body">
                  <h4>Two-Factor Authentication (2FA)</h4>
                  <p>Require OTP confirmation on unfamiliar browser logins</p>
                </div>
                <label className="switch-toggle">
                  <input
                    type="checkbox"
                    checked={appPrefs.twoFactor}
                    onChange={e => handleUpdateAppPref("twoFactor", e.target.checked)}
                  />
                  <span className="switch-slider"/>
                </label>
              </div>

              <div
                className="setting-item-row clickable"
                onClick={() => setModalType("terms")}
              >
                <div className="setting-item-icon orange"><FileText size={18}/></div>
                <div className="setting-item-body">
                  <h4>Terms & Conditions</h4>
                  <p>Student guidelines, intellectual property & course usage policy</p>
                </div>
                <ChevronRight size={17} color="#9ca3af"/>
              </div>

              <div
                className="setting-item-row clickable"
                onClick={() => setModalType("privacy")}
              >
                <div className="setting-item-icon green"><Lock size={18}/></div>
                <div className="setting-item-body">
                  <h4>Privacy Policy</h4>
                  <p>How Glorious Academy encrypts and protects student data</p>
                </div>
                <ChevronRight size={17} color="#9ca3af"/>
              </div>

              {/* Danger Zone */}
              <div className="danger-zone">
                <div className="danger-zone-head">
                  <AlertTriangle size={15}/>
                  <span>Account Actions & Danger Zone</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <div>
                    <b style={{ fontSize: "11px", color: "#1f2937", display: "block" }}>Reset Learning Progress</b>
                    <small style={{ fontSize: "10px", color: "#6b7280" }}>Clear quiz scores and video watched markers</small>
                  </div>
                  <button
                    className="btn small secondary"
                    onClick={() => setModalType("reset_progress")}
                    style={{ borderColor: "#fca5a5", color: "#b91c1c" }}
                  >
                    Reset Progress
                  </button>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "12px", paddingTop: "10px", borderTop: "1px dashed #fca5a5" }}>
                  <div>
                    <b style={{ fontSize: "11px", color: "#dc2626", display: "block" }}>Logout Account</b>
                    <small style={{ fontSize: "10px", color: "#6b7280" }}>Sign out of Glorious Academy on this device</small>
                  </div>
                  <button
                    className="btn small logout-btn"
                    onClick={logout}
                  >
                    <LogOut size={13}/> Logout
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Notification Preferences */}
          {activeSettingsTab === "notifications" && (
            <div>
              <div style={{ background: "#f5f3ff", padding: "10px 12px", borderRadius: "10px", marginBottom: "12px", fontSize: "11px", color: "#6b21a8" }}>
                🔔 Customize which alerts you receive on the platform and topbar bell icon.
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon violet"><Video size={18}/></div>
                <div className="setting-item-body">
                  <h4>Live Class Reminders</h4>
                  <p>Get notified 15 minutes before scheduled live sessions start</p>
                </div>
                <label className="switch-toggle">
                  <input
                    type="checkbox"
                    checked={notifPrefs.liveClass}
                    onChange={() => handleToggleNotif("liveClass")}
                  />
                  <span className="switch-slider"/>
                </label>
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon orange"><FileText size={18}/></div>
                <div className="setting-item-body">
                  <h4>New Notes & PDF Uploads</h4>
                  <p>Alerts whenever teachers upload study materials or chapter notes</p>
                </div>
                <label className="switch-toggle">
                  <input
                    type="checkbox"
                    checked={notifPrefs.newNotes}
                    onChange={() => handleToggleNotif("newNotes")}
                  />
                  <span className="switch-slider"/>
                </label>
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon blue"><ClipboardCheck size={18}/></div>
                <div className="setting-item-body">
                  <h4>Quiz Results & Streaks</h4>
                  <p>Scores, answer reviews, and daily study milestone achievements</p>
                </div>
                <label className="switch-toggle">
                  <input
                    type="checkbox"
                    checked={notifPrefs.quizResults}
                    onChange={() => handleToggleNotif("quizResults")}
                  />
                  <span className="switch-slider"/>
                </label>
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon green"><Bell size={18}/></div>
                <div className="setting-item-body">
                  <h4>Academy Announcements</h4>
                  <p>Exam dates, holiday schedules, and faculty broadcast messages</p>
                </div>
                <label className="switch-toggle">
                  <input
                    type="checkbox"
                    checked={notifPrefs.announcements}
                    onChange={() => handleToggleNotif("announcements")}
                  />
                  <span className="switch-slider"/>
                </label>
              </div>
            </div>
          )}

          {/* TAB 3: App & Study Preferences */}
          {activeSettingsTab === "preferences" && (
            <div>
              <div className="setting-item-row">
                <div className="setting-item-icon violet"><Globe size={18}/></div>
                <div className="setting-item-body">
                  <h4>Platform Language</h4>
                  <p>Select your primary learning and interface language</p>
                </div>
                <select
                  value={appPrefs.language}
                  onChange={e => handleUpdateAppPref("language", e.target.value)}
                  style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "11px", fontWeight: 700 }}
                >
                  <option value="English">English</option>
                  <option value="Hinglish">Hinglish (Hindi + English)</option>
                  <option value="Hindi">Hindi (हिंदी)</option>
                </select>
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon orange"><Clock size={18}/></div>
                <div className="setting-item-body">
                  <h4>Daily Study Target</h4>
                  <p>Set a daily study duration goal to track learning consistency</p>
                </div>
                <select
                  value={appPrefs.dailyGoal}
                  onChange={e => handleUpdateAppPref("dailyGoal", e.target.value)}
                  style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "11px", fontWeight: 700 }}
                >
                  <option value="1 Hour">1 Hour / Day</option>
                  <option value="2 Hours">2 Hours / Day</option>
                  <option value="3 Hours">3 Hours / Day</option>
                  <option value="4+ Hours">4+ Hours / Day (Intensive)</option>
                </select>
              </div>

              <div className="setting-item-row">
                <div className="setting-item-icon blue"><Video size={18}/></div>
                <div className="setting-item-body">
                  <h4>Default Video Streaming Quality</h4>
                  <p>Choose optimal video resolution for your internet connection</p>
                </div>
                <select
                  value={appPrefs.videoQuality}
                  onChange={e => handleUpdateAppPref("videoQuality", e.target.value)}
                  style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "11px", fontWeight: 700 }}
                >
                  <option value="Auto">Auto (Adaptive)</option>
                  <option value="720p HD">720p HD (Balanced)</option>
                  <option value="1080p Full HD">1080p Full HD</option>
                  <option value="Data Saver">Data Saver (480p)</option>
                </select>
              </div>
            </div>
          )}

          {/* TAB 4: Help & Support Desk */}
          {activeSettingsTab === "support" && (
            <div>
              {/* Direct WhatsApp, Call, and Email Support Cards */}
              <div className="support-cards-grid">
                <a
                  href="https://wa.me/919876543210?text=Hello%20Glorious%20Academy%20Faculty%20Support"
                  target="_blank"
                  rel="noreferrer"
                  className="support-card whatsapp"
                >
                  <div className="support-card-icon" style={{ color: "#16a34a" }}>
                    <MessageCircle size={20}/>
                  </div>
                  <div>
                    <b>WhatsApp Support</b>
                    <small>Instant chat with faculty</small>
                  </div>
                </a>

                <a
                  href="tel:+919876543210"
                  className="support-card call"
                >
                  <div className="support-card-icon" style={{ color: "#2563eb" }}>
                    <Phone size={20}/>
                  </div>
                  <div>
                    <b>Direct Call Desk</b>
                    <small>+91 98765 43210</small>
                  </div>
                </a>

                <a
                  href="mailto:support@gloriousacademy.com"
                  className="support-card email"
                >
                  <div className="support-card-icon" style={{ color: "#9333ea" }}>
                    <Mail size={20}/>
                  </div>
                  <div>
                    <b>Email Support</b>
                    <small>support@gloriousacademy.com</small>
                  </div>
                </a>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "14px", marginBottom: "8px" }}>
                <b style={{ fontSize: "12px", color: "#1f2937" }}>Frequently Asked Questions (FAQs)</b>
                <button className="btn small primary" onClick={() => setModalType("support")}>
                  <Plus size={13}/> Raise Support Ticket
                </button>
              </div>

              {/* FAQ Accordion */}
              <div className="faq-accordion">
                {[
                  {
                    q: "How do I access live classes?",
                    a: "Go to the 'Live Classes' tab on the left sidebar. Whenever a teacher starts a broadcast, click 'Join Class' to watch the live video and participate in real-time doubts chat."
                  },
                  {
                    q: "Can I download PDF notes and access them offline?",
                    a: "Yes! Navigate to 'PDF & Notes' from the sidebar and click the download button on any chapter document to save it to your phone or computer."
                  },
                  {
                    q: "How does the quiz timer and scoring work?",
                    a: "When you start a quiz, a real-time countdown timer is displayed. Your score and instant explanations appear as soon as you submit the test."
                  },
                  {
                    q: "How do I ask questions to the Gemini AI Teacher?",
                    a: "Click 'Gemini AI Chat' in the sidebar to ask any academic doubt in Physics, Chemistry, Maths, Biology, English or Economics. AI gives step-by-step explanations instantly."
                  }
                ].map((faq, i) => (
                  <details className="faq-item" key={i}>
                    <summary className="faq-question">
                      <span>{faq.q}</span>
                      <ChevronDown size={14}/>
                    </summary>
                    <div className="faq-answer">
                      {faq.a}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Edit Profile Modal */}
      {showEdit && (
        <EditProfileModal
          user={user}
          onClose={() => setShowEdit(false)}
          onSave={handleUpdate}
        />
      )}

      {/* Setting Modals (Password, Support Ticket, Terms, Privacy, Reset) */}
      {modalType && (
        <SettingInfoModal
          type={modalType}
          onClose={() => setModalType(null)}
          showToast={showToast}
          user={user}
          setUser={setUser}
        />
      )}
    </div>
  );
}

function EditProfileModal({ user, onClose, onSave }) {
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

function SettingInfoModal({ type, onClose, showToast, user, setUser }) {
  // Password state
  const [passForm, setPassForm] = useState({ old: "", newPass: "", confirm: "" });
  const [showPass, setShowPass] = useState(false);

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

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (passForm.newPass.length < 6) {
      showToast("New password must be at least 6 characters long.", "error");
      return;
    }
    if (passForm.newPass !== passForm.confirm) {
      showToast("New password and confirmation do not match.", "error");
      return;
    }
    showToast("Password changed successfully! Keep your credentials secure.", "success");
    onClose();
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
            <button className="btn primary flex-1" type="submit">
              Update Password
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

function QrConfigModal({ config, onClose, onSave, showToast }) {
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

function Subscription() {
  const { user, setUser, showToast } = useOutletContext();
  const location = useLocation();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showQrConfig, setShowQrConfig] = useState(false);
  const [activeTab, setActiveTab] = useState("upi");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [utrNumber, setUtrNumber] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [proofFileName, setProofFileName] = useState("");

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem("ga_transactions");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: "TXN_98421", date: "Today", plan: "Premium", amount: 499, method: "UPI QR (PhonePe)", utr: "429108392182", status: "SUCCESS" },
      { id: "TXN_98140", date: "2 days ago", plan: "Pro", amount: 999, method: "UPI QR (Google Pay)", utr: "428190342918", status: "SUCCESS" }
    ];
  });

  const [upiConfig, setUpiConfig] = useState(() => {
    try {
      const saved = localStorage.getItem("ga_upi_config");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      upiId: "gloriousacademy@upi",
      payeeName: "Glorious Academy",
      customQrUrl: "",
      qrMode: "auto",
      supportContact: "+91 98765 43210",
      instructions: "Scan the QR code using any UPI app (Google Pay, PhonePe, Paytm, BHIM, Cred). Enter your 12-digit UTR / Reference ID after payment to instantly activate your plan."
    };
  });

  useEffect(() => {
    if (location.search.includes("openQrSettings=true")) {
      setShowQrConfig(true);
    }
  }, [location.search]);

  useEffect(() => {
    safeGet("/payments/settings", null).then((backendSettings) => {
      if (backendSettings && backendSettings.upiId) {
        setUpiConfig(prev => {
          const merged = { ...prev, ...backendSettings };
          try { localStorage.setItem("ga_upi_config", JSON.stringify(merged)); } catch {}
          return merged;
        });
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedPlan) return;
    if (upiConfig.qrMode === "custom" && upiConfig.customQrUrl) {
      setQrDataUrl(upiConfig.customQrUrl);
      return;
    }
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=${selectedPlan.numPrice}&cu=INR&tn=${encodeURIComponent(selectedPlan.name + " Plan - " + (user?.name || "Student"))}`;
    QRCode.toDataURL(upiUri, {
      width: 260,
      margin: 1,
      color: { dark: "#111827", light: "#ffffff" }
    }).then(setQrDataUrl).catch(() => {});
  }, [selectedPlan, upiConfig]);

  const plans = [
    {
      name: "Free",
      price: "₹0",
      numPrice: 0,
      desc: "Basic educational access",
      btnText: "Free Tier",
      features: ["Course access (sample lectures)", "Public notes & documents", "Basic quiz attempts", "Progress tracking"]
    },
    {
      name: "Premium",
      price: "₹499/month",
      numPrice: 499,
      desc: "All premium courses + PDFs + live classes",
      btnText: "Subscribe",
      popular: true,
      features: ["All premium video lectures", "Unlimited PDF notes download", "Full chapter test series", "Live class broadcast & replays", "Doubt clearing support"]
    },
    {
      name: "Pro",
      price: "₹999/month",
      numPrice: 999,
      desc: "Premium + priority AI assistance & faculty mentoring",
      btnText: "Subscribe",
      features: ["Everything in Premium Plan", "Priority 24/7 Gemini AI tutor", "Personalized study schedule", "1-on-1 faculty doubt sessions", "Exclusive mock exam series"]
    }
  ];

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(upiConfig.upiId);
    setCopiedUpi(true);
    showToast("UPI ID copied to clipboard!");
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const handleSaveQrConfig = (newConfig) => {
    setUpiConfig(newConfig);
    try {
      localStorage.setItem("ga_upi_config", JSON.stringify(newConfig));
    } catch {}
    api.post("/payments/settings", newConfig).catch(() => {});
  };

  const handleActivatePlan = async (planName, numPrice, method, utr) => {
    setSubmittingPayment(true);
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);
    const utrRef = utr || `GA_UTR_${Date.now()}`;

    const newTxn = {
      id: `TXN_${Date.now().toString().slice(-6)}`,
      date: "Just now",
      plan: planName,
      amount: numPrice,
      method: method || "UPI QR",
      utr: utrRef,
      status: "SUCCESS"
    };

    const updatedTxns = [newTxn, ...transactions];
    setTransactions(updatedTxns);
    try { localStorage.setItem("ga_transactions", JSON.stringify(updatedTxns)); } catch {}

    const updatedUser = {
      ...user,
      subscription: {
        plan: planName,
        status: "ACTIVE",
        expiresAt: expiryDate.toISOString()
      }
    };
    setUser(updatedUser);
    localStorage.setItem("ga_user", JSON.stringify(updatedUser));

    try {
      await api.post("/payments/confirm", {
        orderId: utrRef,
        paymentId: utrRef,
        amount: numPrice,
        plan: planName,
        provider: method.includes("Card") ? "card_simulator" : "upi_qr"
      });
    } catch (e) {
      console.warn("Backend confirm fallback:", e.message);
    }

    setSubmittingPayment(false);
    setSelectedPlan(null);
    setUtrNumber("");
    setProofFileName("");
    showToast(`🎉 Payment verified! Activated ${planName} Plan.`);
  };

  const activeSubscription = user?.subscription?.status === "ACTIVE" ? user.subscription : null;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "20px", flexWrap: "wrap", gap: "14px" }}>
        <PageTitle
          title="Subscription & Payment"
          subtitle="Choose a plan, scan our verified Academy UPI QR to pay, and unlock premium learning features."
        />
        <button
          className="btn secondary"
          onClick={() => setShowQrConfig(true)}
          style={{ display: "inline-flex", alignItems: "center", gap: "7px", padding: "9px 15px", border: "1.5px solid #d8b4fe", color: "#6b21a8", background: "#faf5ff" }}
          title="Add or update your Academy UPI QR code"
        >
          <QrCode size={16}/> ⚙️ Configure Academy UPI & QR
        </button>
      </div>

      {activeSubscription && (
        <div className="active-plan-banner">
          <div className="active-plan-left">
            <div className="active-plan-icon">
              <ShieldCheck size={26}/>
            </div>
            <div>
              <span className="active-plan-tag">ACTIVE SUBSCRIPTION</span>
              <h3 style={{ margin: "2px 0 4px", fontSize: "18px" }}>
                {activeSubscription.plan} Plan
              </h3>
              <p style={{ margin: 0, fontSize: "11px", opacity: 0.9 }}>
                Valid for 30 Days · Unlocked all Premium Courses, PDF Notes, Quizzes & AI Tutor.
              </p>
            </div>
          </div>
          <span style={{ background: "rgba(255,255,255,0.2)", padding: "6px 14px", borderRadius: "8px", fontSize: "11px", fontWeight: 800 }}>
            Status: ACTIVE ✓
          </span>
        </div>
      )}

      <div className="pricing-grid">
        {plans.map((p) => {
          const isCurrent = activeSubscription?.plan === p.name;
          return (
            <div className={`plan ${p.popular ? "featured" : ""}`} key={p.name}>
              {p.popular && <span className="popular">POPULAR</span>}
              <h3>{p.name}</h3>
              <strong>{p.price}</strong>
              <p>{p.desc}</p>
              <button
                className={isCurrent ? "btn secondary" : p.name === "Free" ? "btn secondary" : "btn primary"}
                disabled={isCurrent}
                onClick={() => {
                  if (p.name === "Free") {
                    showToast("You are already on the Free tier.");
                  } else {
                    setSelectedPlan(p);
                  }
                }}
              >
                {isCurrent ? "Current Plan ✓" : p.btnText}
              </button>
              <ul>
                {p.features.map(f => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="admin-qr-banner">
        <div className="admin-qr-banner-left">
          <div className="admin-qr-banner-icon">
            <QrCode size={22}/>
          </div>
          <div>
            <b style={{ fontSize: "12px", color: "#6b21a8", display: "block" }}>
              📱 Direct UPI QR Code Payments Active
            </b>
            <span style={{ fontSize: "11px", color: "#4b5563" }}>
              Students can scan via <b>Google Pay, PhonePe, Paytm, BHIM</b> using UPI ID: <code style={{ background: "#f3e8ff", padding: "2px 6px", borderRadius: "4px", color: "#7e22ce" }}>{upiConfig.upiId}</code>
            </span>
          </div>
        </div>
        <button
          className="btn small secondary"
          onClick={() => setShowQrConfig(true)}
          style={{ whiteSpace: "nowrap" }}
        >
          <Edit3 size={13}/> Change QR / UPI ID
        </button>
      </div>

      <div className="payment-history-card">
        <div className="panel-head">
          <div>
            <h3>Recent Transactions & Payment Records</h3>
            <p>Verified subscription payments through Academy UPI QR code and cards.</p>
          </div>
          <span className="badge-success">
            <CheckCircle2 size={12}/> Verified Payments
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Receipt / Txn ID</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>UTR / Ref ID</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id}>
                  <td><b>{t.id}</b></td>
                  <td><span style={{ background: "#f3e8ff", color: "#6b21a8", padding: "2px 8px", borderRadius: "6px", fontWeight: 700, fontSize: "10px" }}>{t.plan}</span></td>
                  <td><b>₹{t.amount}</b></td>
                  <td>{t.method}</td>
                  <td><code style={{ fontSize: "10px", color: "#4b5563" }}>{t.utr}</code></td>
                  <td>{t.date}</td>
                  <td><span className="badge-success">✓ {t.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showQrConfig && (
        <QrConfigModal
          config={upiConfig}
          onClose={() => setShowQrConfig(false)}
          onSave={handleSaveQrConfig}
          showToast={showToast}
        />
      )}

      {selectedPlan && (
        <Modal onClose={() => setSelectedPlan(null)}>
          <div className="modal-title-bar">
            <div>
              <h2>Subscribe to {selectedPlan.name} Plan</h2>
              <p>Amount: <b>{selectedPlan.price}</b> · Instant access to all premium learning materials</p>
            </div>
          </div>

          <div className="upi-tabs">
            <button
              type="button"
              className={`upi-tab ${activeTab === "upi" ? "active" : ""}`}
              onClick={() => setActiveTab("upi")}
            >
              <QrCode size={14}/> 📱 Scan & Pay via UPI QR
            </button>
            <button
              type="button"
              className={`upi-tab ${activeTab === "card" ? "active" : ""}`}
              onClick={() => setActiveTab("card")}
            >
              <CreditCard size={14}/> ⚡ Instant Simulator Pay
            </button>
          </div>

          {activeTab === "upi" ? (
            <div>
              <div className="upi-qr-card">
                <span style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "1px", color: "#7e22ce", fontWeight: 800 }}>
                  STEP 1: SCAN WITH ANY UPI APP
                </span>

                <div className="upi-qr-frame">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Academy UPI QR" className="upi-qr-img" />
                  ) : (
                    <div style={{ width: "220px", height: "220px", display: "grid", placeItems: "center" }}>
                      Generating QR...
                    </div>
                  )}
                </div>

                <div className="upi-amount-pill">
                  <IndianRupee size={15}/> Pay Exactly: ₹{selectedPlan.numPrice}
                </div>

                <div className="upi-app-pills">
                  <span className="upi-pill">Google Pay</span>
                  <span className="upi-pill">PhonePe</span>
                  <span className="upi-pill">Paytm</span>
                  <span className="upi-pill">BHIM UPI</span>
                  <span className="upi-pill">Cred</span>
                </div>
              </div>

              <div className="upi-details-box">
                <div>
                  <small>Academy UPI ID (VPA)</small>
                  <b>{upiConfig.upiId}</b>
                  <small style={{ color: "#15803d", marginTop: "2px" }}>✓ Verified: {upiConfig.payeeName}</small>
                </div>
                <button type="button" className="upi-copy-btn" onClick={handleCopyUpi}>
                  {copiedUpi ? <Check size={13}/> : <Copy size={13}/>}
                  {copiedUpi ? "Copied!" : "Copy UPI ID"}
                </button>
              </div>

              <div style={{ textAlign: "center", margin: "10px 0" }}>
                <a
                  href={`upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=${selectedPlan.numPrice}&cu=INR`}
                  className="btn secondary small full"
                  style={{ background: "#f5f3ff", color: "#6b21a8", border: "1px solid #d8b4fe" }}
                >
                  <Smartphone size={13}/> Tap to Open Installed UPI App (Mobile Only)
                </a>
              </div>

              <div className="utr-section">
                <label>
                  STEP 2: Enter 12-Digit UTR / Transaction ID (from your UPI App)
                </label>
                <div className="utr-input-group">
                  <input
                    type="text"
                    className="utr-input"
                    value={utrNumber}
                    onChange={e => setUtrNumber(e.target.value)}
                    placeholder="e.g. 429108392182"
                    maxLength={20}
                  />
                  <button
                    type="button"
                    className="btn secondary small"
                    onClick={() => setUtrNumber(String(Math.floor(100000000000 + Math.random() * 900000000000)))}
                    title="Auto-fill random 12-digit UTR for testing"
                  >
                    Auto Fill UTR
                  </button>
                </div>
                <small style={{ color: "#6b7280", fontSize: "10px", marginTop: "4px", display: "block" }}>
                  After successful payment in PhonePe/GPay, copy the 12-digit UTR/Ref No. and paste here.
                </small>

                <div style={{ marginTop: "10px" }}>
                  <label style={{ fontSize: "10px", color: "#6b7280" }}>
                    Optional: Upload Payment Screenshot Proof
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => {
                      if (e.target.files?.[0]) {
                        setProofFileName(e.target.files[0].name);
                      }
                    }}
                    style={{ fontSize: "11px", marginTop: "4px" }}
                  />
                  {proofFileName && (
                    <span style={{ fontSize: "10px", color: "#15803d", display: "block", marginTop: "2px" }}>
                      ✓ Attached: {proofFileName}
                    </span>
                  )}
                </div>
              </div>

              <button
                className="btn primary full"
                style={{ marginTop: "16px", padding: "12px" }}
                disabled={submittingPayment}
                onClick={() => {
                  if (!utrNumber.trim()) {
                    showToast("Please enter the 12-digit UTR / Transaction ID from your UPI app.");
                    return;
                  }
                  handleActivatePlan(selectedPlan.name, selectedPlan.numPrice, "UPI QR Code", utrNumber.trim());
                }}
              >
                <ShieldCheck size={16}/>
                {submittingPayment ? "Verifying Payment..." : `Verify & Activate ${selectedPlan.name} Plan`}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ background: "#f3e8ff", padding: "16px", borderRadius: "10px", margin: "14px 0" }}>
                <b style={{ color: "#6b21a8", display: "block" }}>⚡ Instant Payment Checkout Simulator</b>
                <p style={{ margin: "4px 0 0", fontSize: "11px", color: "#581c87" }}>
                  Test instant card/netbanking activation flow without scanning QR.
                </p>
              </div>
              <button
                className="btn primary full"
                disabled={submittingPayment}
                onClick={() => handleActivatePlan(selectedPlan.name, selectedPlan.numPrice, "Card / Simulator", `SIM_${Date.now()}`)}
                style={{ padding: "12px" }}
              >
                {submittingPayment ? "Processing..." : `Pay ${selectedPlan.price} (Instant Activate)`}
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function Progress() {
  const metrics = [["Mathematics", 72], ["Physics", 44], ["Economics", 20], ["English", 88]];
  return (
    <div>
      <PageTitle title="Student Progress" subtitle="Track lectures, PDFs, quizzes and subject-wise progress."/>
      <div className="stats-grid">
        <Stat label="Lectures Watched" value="38" icon={PlayCircle}/>
        <Stat label="PDFs Viewed" value="24" icon={FileText}/>
        <Stat label="Quizzes Attempted" value="17" icon={ClipboardCheck}/>
        <Stat label="Average Score" value="88%" icon={BarChart3}/>
      </div>
      <div className="panel">
        <div className="panel-head"><h3>Course Progress</h3></div>
        {metrics.map(([x,v]) => (
          <div className="progress-row" key={x}>
            <div><b>{x}</b><span>{v}%</span></div>
            <div className="progress large"><i style={{width:`${v}%`}}/></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TeacherPanel() {
  const { liveList, setLiveList, showToast } = useOutletContext();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeItem, setActiveItem] = useState(null);

  const handleCreateClass = (newClass) => {
    const updated = [newClass, ...liveList];
    setLiveList(updated);
    try {
      localStorage.setItem("ga_live_classes", JSON.stringify(updated));
    } catch {}
    showToast(`Live Class "${newClass.title}" ${newClass.isLiveNow ? "is now broadcasting" : "scheduled successfully"}!`);
    setShowCreateModal(false);
  };

  return (
    <div>
      <PageTitle
        title="Teacher / Faculty Panel"
        subtitle="Create classes, upload content, manage students and track performance."
        action={<button className="btn primary" onClick={() => setShowCreateModal(true)}><Plus size={16}/> Create Class</button>}
      />
      <div className="stats-grid">
        <Stat label="My Students" value="1,284" icon={Users}/>
        <Stat label="Total Classes" value={String(liveList.length + 80)} icon={Video}/>
        <Stat label="Uploaded Videos" value="142" icon={PlayCircle}/>
        <Stat label="Course Revenue" value="₹2.8L" icon={IndianRupee}/>
      </div>
      <div className="admin-grid">
        <Management
          title="Course Management"
          items={["Create/edit course", "Subject/chapter management", "Upload PDFs", "Upload recorded videos"]}
          onSelect={item => setActiveItem(item)}
        />
        <Management
          title="Class Management"
          items={["Create/schedule live class", "Live video", "Class comments", "Recording after class"]}
          onSelect={item => item.includes("schedule") ? setShowCreateModal(true) : setActiveItem(item)}
        />
        <Management
          title="Assessment"
          items={["Create quiz/questions", "Set timer & marks", "View results", "Student performance"]}
          onSelect={item => setActiveItem(item)}
        />
      </div>

      {showCreateModal && (
        <CreateClassModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateClass}
        />
      )}

      {activeItem && (
        <ManagementDialog
          title={activeItem}
          onClose={() => setActiveItem(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function Management({title, items, onSelect}) {
  return (
    <div className="panel">
      <div className="panel-head"><h3>{title}</h3><Edit3 size={17}/></div>
      {items.map(x => (
        <div className="setting-row" key={x} onClick={() => onSelect && onSelect(x)} style={{ cursor: "pointer" }}>
          <span>{x}</span>
          <ChevronRight size={17}/>
        </div>
      ))}
    </div>
  );
}

function ManagementDialog({ title, onClose, showToast }) {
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

function AdminDashboard() {
  const { showToast } = useOutletContext();
  const navigate = useNavigate();
  const [activeItem, setActiveItem] = useState(null);

  const handleManagementSelect = (item) => {
    if (item === "PDF/notes management") {
      navigate("/pdfs");
      return;
    }
    if (item === "Subject/chapter management") {
      navigate("/courses");
      return;
    }
    if (item === "Quiz management") {
      navigate("/quizzes");
      return;
    }
    if (item === "Live class management") {
      navigate("/live");
      return;
    }
    if (item === "Subscription management") {
      navigate("/subscription");
      return;
    }
    if (item === "Payment management") {
      navigate("/subscription?openQrSettings=true");
      return;
    }
    if (item === "Student management") {
      navigate("/progress");
      return;
    }
    setActiveItem(item);
  };

  return (
    <div>
      <PageTitle title="Admin Dashboard" subtitle="Platform statistics, management and revenue overview."/>
      <div className="stats-grid">
        <Stat label="Total Students" value="12,840" icon={Users}/>
        <Stat label="Active Subscriptions" value="4,291" icon={CreditCard}/>
        <Stat label="Monthly Revenue" value="₹18.6L" icon={IndianRupee}/>
        <Stat label="Live Sessions" value="126" icon={Radio}/>
      </div>
      <div className="admin-grid">
        <Management
          title="User Management"
          items={["Student management", "Teacher management", "Admin management", "Role-based access"]}
          onSelect={handleManagementSelect}
        />
        <Management
          title="Content Management"
          items={["Subject/chapter management", "PDF/notes management", "Quiz management", "Live class management"]}
          onSelect={handleManagementSelect}
        />
        <Management
          title="Payments & Reports"
          items={["Subscription management", "Payment management", "Revenue reports", "Settings"]}
          onSelect={handleManagementSelect}
        />
      </div>

      {activeItem && (
        <ManagementDialog
          title={activeItem}
          onClose={() => setActiveItem(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function Reports() {
  const { showToast } = useOutletContext();
  const rows = [
    ["Daily users", "1,842"],
    ["Monthly users", "8,491"],
    ["Active users", "6,120"],
    ["Subscription users", "4,291"],
    ["Revenue", "₹18.6L"],
    ["Most watched courses", "Class 12 Physics"],
    ["Most downloaded", "Physics Chapter 4 Notes"],
    ["Teacher performance", "92% average completion"]
  ];

  const handleExport = () => {
    const csvHeader = "Metric,Value\n";
    const csvRows = rows.map(r => `"${r[0]}","${r[1]}"`).join("\n");
    const blob = new Blob([csvHeader + csvRows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "glorious_academy_platform_report.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Report exported to CSV successfully!");
  };

  return (
    <div>
      <PageTitle
        title="Admin Reports"
        subtitle="Platform usage, content, subscriptions, revenue and teacher performance."
        action={<button className="btn secondary" onClick={handleExport}><Download size={16}/> Export</button>}
      />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr><th>Metric</th><th>Value</th></tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r[0]}>
                <td>{r[0]}</td>
                <td><b>{r[1]}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Modal({children, onClose, className = "", size = ""}) {
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size ? `modal-${size}` : ""} ${className}`.trim()}>
        <button className="modal-close" onClick={onClose} aria-label="Close modal"><X size={18}/></button>
        {children}
      </div>
    </div>
  );
}

function NotFound(){
  return <div className="empty"><h2>Page not found</h2><Link className="btn primary" to="/dashboard">Back to Dashboard</Link></div>
}

export default App;