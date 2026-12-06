import React, { useState, useMemo, useEffect } from "react";
import { NavLink, Link, Outlet } from "react-router-dom";
import { Bell, BarChart3, Users, Settings, LogOut, Menu, X, Search, GraduationCap, Sun, Moon } from "lucide-react";
import { TEST_MODE_FREE_PAYMENT } from "../../constants/config";
import { navGroups } from "./navConfig";
import { getSocket } from "../../socket";
import { getTeacherName } from "../../utils/courseHelpers";

export function Shell({ user, setUser, logout, courses, setCourses, liveList, setLiveList, recordedList, setRecordedList, quizList, setQuizList, showToast, theme, toggleTheme }) {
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

  useEffect(() => {
    const socket = getSocket();

    const handleClassAnnounced = (classData) => {
      if (!classData?.id) return;
      const normalized = {
        ...classData,
        teacher: getTeacherName(classData.teacher),
        date: classData.startAt ? new Date(classData.startAt).toLocaleDateString() : classData.date || "Today",
        time: classData.isLiveNow
          ? "🔴 In Progress"
          : classData.startAt
            ? new Date(classData.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : classData.time || "Now",
        isLiveNow: classData.isLiveNow ?? true,
        students: classData.students || 1
      };

      setLiveList(prev => {
        const exists = prev.some(item => String(item.id) === String(normalized.id));
        if (exists) {
          return prev.map(item => String(item.id) === String(normalized.id) ? { ...item, ...normalized } : item);
        }
        return [normalized, ...prev];
      });

      if (user?.role === "STUDENT") {
        showToast(`🔴 Live Class Started: ${normalized.title} — Go to Live Classes to join!`);
        setNotifications(prev => {
          const next = [
            {
              id: `live_alert_${normalized.id}_${Date.now()}`,
              title: `Live Class Started: ${normalized.title} (${normalized.teacher})`,
              time: "Just now",
              unread: true,
              category: "live",
              link: `/live?join=${normalized.id}`
            },
            ...prev
          ];
          try { localStorage.setItem("ga_notifications", JSON.stringify(next)); } catch {}
          return next;
        });
      }
    };

    const handleStudentInvited = (payload) => {
      if (!payload) return;
      const isForMe =
        payload.studentId === "all" ||
        (user?.id && String(payload.studentId) === String(user.id)) ||
        (user?.email && payload.studentEmail && payload.studentEmail.toLowerCase() === user.email.toLowerCase());

      if (isForMe && user?.role === "STUDENT") {
        showToast(`📩 You were added to Live Class: "${payload.sessionTitle}"!`);
        setNotifications(prev => {
          const next = [
            {
              id: `invite_${Date.now()}`,
              title: `${payload.teacherName || "Teacher"} added you to live class: "${payload.sessionTitle}"`,
              time: "Just now",
              unread: true,
              category: "live",
              link: `/live?join=${payload.roomId}`
            },
            ...prev
          ];
          try { localStorage.setItem("ga_notifications", JSON.stringify(next)); } catch {}
          return next;
        });
      }
    };

    socket.on("live:class-announced", handleClassAnnounced);
    socket.on("live:student-invited", handleStudentInvited);

    return () => {
      socket.off("live:class-announced", handleClassAnnounced);
      socket.off("live:student-invited", handleStudentInvited);
    };
  }, [user?.id, user?.email, user?.role]);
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
export default Shell;
