import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useOutletContext } from "react-router-dom";
import {
  PlayCircle,
  Radio,
  MessageCircle,
  CalendarDays,
  Video,
  Plus,
  Trash2,
  ShieldCheck,
  Monitor,
  Hand,
  Users,
  Share2,
  RefreshCw
} from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import Feature from "../../components/common/Feature";
import CreateClassModal from "../../components/modals/CreateClassModal";
import LiveRoomModal from "../../components/modals/LiveRoomModal";
import { getTeacherName } from "../../utils/courseHelpers";
import { api, safeGet } from "../../api";
import { getSocket } from "../../socket";

export function LiveClasses() {
  const { liveList, setLiveList, setRecordedList, setNotifications, courses, showToast, user } = useOutletContext();
  const location = useLocation();
  const [activeSession, setActiveSession] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const isTeacherOrAdmin = user?.role === "TEACHER" || user?.role === "ADMIN";

  const refreshLiveList = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await safeGet("/live", null);
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map(item => ({
          ...item,
          teacher: getTeacherName(item.teacher),
          date: item.startAt ? new Date(item.startAt).toLocaleDateString() : item.date || "Today",
          time: item.isHostActive
            ? "🔴 In Progress"
            : item.startAt
              ? new Date(item.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : item.time || "6:00 PM",
          isLiveNow: item.isHostActive || item.isLiveNow || false,
          students: item.activeStudents ?? item.students ?? 0
        }));

        setLiveList(prev => {
          const customLocal = prev.filter(p => String(p.id).startsWith("live_"));
          const dbIds = new Set(mapped.map(m => String(m.id)));
          return [...mapped, ...customLocal.filter(c => !dbIds.has(String(c.id)))];
        });
      }
    } finally {
      setRefreshing(false);
    }
  }, [setLiveList]);

  useEffect(() => {
    refreshLiveList();
  }, [refreshLiveList]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const joinId = params.get("join");
    if (joinId && liveList.length > 0 && !activeSession) {
      const target = liveList.find(l => String(l.id) === String(joinId));
      if (target) {
        openLiveSession(target);
      }
    }
  }, [location.search, liveList]);

  const upsertLiveRecording = ({ session, videoUrl = "", duration = "Live Replay", isInProgress = false }) => {
    if (!session || typeof setRecordedList !== "function") return;
    const matchedCourse = (courses || []).find(c =>
      (session.course && (c.title || "").toLowerCase() === session.course.toLowerCase()) ||
      (session.title || "").toLowerCase().includes((c.subject || "").toLowerCase())
    );

    const lectureTitle = isInProgress
      ? `${session.title} (Recording Live...)`
      : `${session.title} (Live Recording)`;

    setRecordedList(prev => {
      const existing = prev.find(item => item.liveSessionId === session.id);
      const nextItem = {
        id: existing?.id || `rec_live_${Date.now()}`,
        liveSessionId: session.id,
        title: lectureTitle,
        course: matchedCourse?.title || session.course || "Live Class Replays",
        chapter: session.subject || "Live Recording",
        duration: isInProgress ? "Recording..." : duration,
        watched: existing?.watched || 0,
        videoUrl: videoUrl || existing?.videoUrl || "",
        fromLive: true,
        isRecordingLive: isInProgress,
        teacher: getTeacherName(session.teacher),
        recordedAt: new Date().toISOString()
      };
      return [nextItem, ...prev.filter(item => item.liveSessionId !== session.id)];
    });
  };

  const openLiveSession = (session) => {
    setActiveSession(session);
    if (isTeacherOrAdmin) {
      upsertLiveRecording({ session, isInProgress: true });
    }
  };

  const handleSaveRecording = ({ session, videoUrl, duration }) => {
    upsertLiveRecording({ session, videoUrl, duration, isInProgress: false });

    if (typeof setNotifications === "function") {
      setNotifications(prev => {
        const next = [
          {
            id: Date.now(),
            title: `Recorded lecture saved from live class: "${session.title}"`,
            time: "Just now",
            unread: true,
            category: "notes",
            link: "/recorded"
          },
          ...(Array.isArray(prev) ? prev : [])
        ];
        try { localStorage.setItem("ga_notifications", JSON.stringify(next)); } catch {}
        return next;
      });
    }

    showToast(`🎥 "${session.title}" recorded & added to Recorded Classes!`);
  };

  const handleCreateClass = async (newSession) => {
    let finalSession = newSession;

    try {
      const res = await api.post("/live", {
        title: newSession.title,
        isLiveNow: newSession.isLiveNow,
        broadcastType: newSession.broadcastType,
        meetingUrl: newSession.streamUrl || "",
        startAt: new Date().toISOString()
      });
      if (res?.data?.id) {
        finalSession = {
          ...newSession,
          id: res.data.id,
          teacher: getTeacherName(res.data.teacher) || newSession.teacher,
          date: "Today",
          time: newSession.isLiveNow ? "🔴 In Progress" : newSession.time,
          isCustom: true
        };
      }
    } catch {
      const socket = getSocket();
      socket.emit("live:class-announced", finalSession);
    }

    const updated = [finalSession, ...liveList.filter(l => String(l.id) !== String(finalSession.id))];
    setLiveList(updated);
    try {
      localStorage.setItem("ga_live_classes", JSON.stringify(updated.filter(u => String(u.id).startsWith("live_"))));
    } catch {}
    showToast(
      finalSession.isLiveNow
        ? `🔴 Live Class "${finalSession.title}" started! Students can join now.`
        : `Class "${finalSession.title}" scheduled for students!`
    );
    setShowCreateModal(false);
    if (finalSession.isLiveNow) {
      openLiveSession(finalSession);
    }
  };

  const deleteLiveClass = async (id) => {
    if (!String(id).startsWith("live_")) {
      await api.delete(`/live/${id}`).catch(() => {});
    }
    const updated = liveList.filter(l => String(l.id) !== String(id));
    setLiveList(updated);
    try {
      localStorage.setItem("ga_live_classes", JSON.stringify(updated.filter(u => String(u.id).startsWith("live_"))));
    } catch {}
    showToast("Live session removed.", "info");
  };

  const copyJoinLink = (session) => {
    const joinUrl = `${window.location.origin}/live?join=${session.id}`;
    navigator.clipboard?.writeText(joinUrl);
    showToast("🔗 Class join link copied! Share it with students.");
  };

  return (
    <div>
      <PageTitle
        title="Live Classes"
        subtitle={
          isTeacherOrAdmin
            ? "Start live video classes, track joined students in real time, and auto-save recordings."
            : "Join active teacher broadcasts in real time, ask live doubts, and watch class streams."
        }
        action={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button className="btn secondary" onClick={refreshLiveList} disabled={refreshing}>
              <RefreshCw size={15}/> <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
            {isTeacherOrAdmin && (
              <button className="btn primary" onClick={() => setShowCreateModal(true)}>
                <Radio size={16}/> Go Live / Schedule Class
              </button>
            )}
          </div>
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
              <p style={{ color: "var(--muted)", fontSize: "13px", margin: "6px 0 16px" }}>
                {isTeacherOrAdmin
                  ? "Start a live class now or schedule a lecture for your students."
                  : "Waiting for your teacher to start a live class. Click Refresh anytime."}
              </p>
              {isTeacherOrAdmin && (
                <button className="btn primary" onClick={() => setShowCreateModal(true)}>
                  <Plus size={16}/> Go Live Now
                </button>
              )}
            </div>
          ) : (
            liveList.map(x => (
              <div className="session-card" key={x.id}>
                <div className="session-icon"><Video/></div>
                <div className="flex-1">
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px", flexWrap: "wrap" }}>
                    {x.isLiveNow || x.isHostActive ? (
                      <span className="live-badge-pulsing"><span className="live-badge-dot"></span> LIVE NOW</span>
                    ) : (
                      <span className="live-badge-upcoming">🗓️ Scheduled</span>
                    )}
                    <span className="eyebrow">{x.date} · {x.time}</span>
                    {Number(x.activeStudents) > 0 && (
                      <span className="live-joined-pill">
                        <Users size={11}/> {x.activeStudents} in class
                      </span>
                    )}
                  </div>
                  <h3>{x.title}</h3>
                  <p>
                    {getTeacherName(x.teacher)}
                    {x.broadcastType === "youtube" ? " · 🔴 YouTube" : " · 📹 Live In-App"}
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <button className="btn primary" onClick={() => openLiveSession(x)}>
                    {x.isLiveNow || x.isHostActive ? "🔴 Join Live Now" : "Enter Class"}
                  </button>
                  <button
                    className="btn small secondary"
                    onClick={() => copyJoinLink(x)}
                    title="Copy Join Link for Students"
                  >
                    <Share2 size={14}/>
                  </button>
                  {isTeacherOrAdmin && (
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
            <Feature icon={Users} text="Real-time Student Join Roster & Attendance"/>
            <Feature icon={Video} text="Live Teacher Camera & Audio Streaming (WebRTC)"/>
            <Feature icon={PlayCircle} text="Auto-Records Live Class to Recorded Lectures"/>
            <Feature icon={Monitor} text="Desktop & Window Screen Share to Students"/>
            <Feature icon={MessageCircle} text="Real-Time Multi-Student Live Chat"/>
            <Feature icon={Hand} text="Raise Hand ✋ Teacher Notifier"/>
            <Feature icon={ShieldCheck} text="Instant Alerts for All Online Students"/>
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
          user={user}
          onClose={() => {
            setActiveSession(null);
            refreshLiveList();
          }}
          onSaveRecording={handleSaveRecording}
          showToast={showToast}
        />
      )}
    </div>
  );
}
export default LiveClasses;
