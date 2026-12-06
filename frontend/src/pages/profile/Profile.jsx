import React, { useState } from "react";
import { Navigate, Link, useOutletContext } from "react-router-dom";
import { BookOpen, FileText, ClipboardCheck, MessageCircle, Bell, Settings, LogOut, ChevronRight, Clock, Lock, Headphones, Video, Plus, Edit3, ShieldCheck, GraduationCap, Upload, Phone, Mail, MapPin, Camera, Key, Globe, Shield, Smartphone, Award, Target, AlertTriangle, ChevronDown, BookMarked, SlidersHorizontal } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import EditProfileModal from "../../components/modals/EditProfileModal";
import SettingInfoModal from "../../components/modals/SettingInfoModal";

export function Profile() {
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

              <div
                className="setting-item-row clickable"
                onClick={() => setModalType("recovery_pin")}
              >
                <div className="setting-item-icon green"><Shield size={18}/></div>
                <div className="setting-item-body">
                  <h4>Security Recovery PIN {user?.hasRecoveryPin ? "✓" : ""}</h4>
                  <p>Set a 4–6 digit PIN to reset your password anytime without email</p>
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
export default Profile;
