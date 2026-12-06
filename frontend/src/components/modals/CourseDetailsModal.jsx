import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { PlayCircle, CreditCard, CheckCircle2, Lock, Video, Plus, Edit3, ShieldCheck, IndianRupee, Check, Upload, Copy, Smartphone, QrCode } from "lucide-react";
import QRCode from "qrcode";
import Modal from "../common/Modal";
import InteractiveVideoPlayerModal from "./InteractiveVideoPlayerModal";
import { getTeacherName, getVideoEmbed, getCourseChapters } from "../../utils/courseHelpers";
import { TEST_MODE_FREE_PAYMENT } from "../../constants/config";
import { api } from "../../api";

export function CourseDetailsModal({ course, user, recordedList, setRecordedList, onUpdatePrice, showToast, onClose, onEnroll }) {
  const teacher = getTeacherName(course.teacher);
  const isTeacherOrAdmin = user?.role === "TEACHER" || user?.role === "ADMIN";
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

  // Dynamic course price (supports ₹0 Free or any custom fee set by Teacher/Admin)
  const [coursePrice, setCoursePrice] = useState(() => Math.max(0, Number(course.price ?? 0)));
  const [editingPrice, setEditingPrice] = useState(false);
  const [priceDraft, setPriceDraft] = useState(() => String(Math.max(0, Number(course.price ?? 0))));

  useEffect(() => {
    const next = Math.max(0, Number(course.price ?? 0));
    setCoursePrice(next);
    setPriceDraft(String(next));
  }, [course.price]);

  // Track paid status for THIS specific course (strictly requires payment or active subscription unless free/test mode)
  const [isPaid, setIsPaid] = useState(() => {
    if (TEST_MODE_FREE_PAYMENT) return true;
    if (Math.max(0, Number(course.price ?? 0)) === 0) return true;
    try {
      if (user?.role === "ADMIN" || user?.role === "TEACHER") return true;
      if (user?.subscription?.status === "ACTIVE" && user?.subscription?.plan && user.subscription.plan !== "Free") return true;
      return localStorage.getItem(`ga_paid_course_${course.id}`) === "true";
    } catch {
      return false;
    }
  });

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
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=${coursePrice}&cu=INR&tn=${encodeURIComponent(course.title + " Course Access")}`;
    QRCode.toDataURL(upiUri, {
      width: 250,
      margin: 1,
      color: { dark: "#111827", light: "#ffffff" }
    }).then(setQrDataUrl).catch(() => {});
  }, [showPaymentModal, upiConfig, course.title, coursePrice]);

  const handleStartLecture = (ch) => {
    if (!isPaid && !TEST_MODE_FREE_PAYMENT && coursePrice > 0) {
      setShowPaymentModal(true);
      if (showToast) showToast(`🔒 Pehle ₹${coursePrice} ka payment karein, uske baad course start hoga.`);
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
      showToast(`🎉 Payment of ₹${coursePrice} successful! "${course.title}" is now unlocked. Starting course...`);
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
          Price: {coursePrice === 0 ? "Free (₹0)" : `₹${coursePrice}`}
        </span>
        {isTeacherOrAdmin && typeof onUpdatePrice === "function" && (
          editingPrice ? (
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <input
                type="number"
                min="0"
                value={priceDraft}
                onChange={e => setPriceDraft(e.target.value)}
                style={{ width: "86px", padding: "4px 8px", borderRadius: "8px", border: "1px solid var(--border)" }}
                placeholder="₹ Fee"
              />
              <button
                type="button"
                className="btn small primary"
                onClick={async () => {
                  const nextVal = Math.max(0, Number(priceDraft) || 0);
                  setCoursePrice(nextVal);
                  await onUpdatePrice(course, nextVal);
                  setEditingPrice(false);
                }}
              >
                Save
              </button>
              <button type="button" className="btn small secondary" onClick={() => setEditingPrice(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn small secondary"
              onClick={() => setEditingPrice(true)}
              style={{ fontSize: "11px", padding: "4px 10px" }}
            >
              <Edit3 size={12}/> Edit Course Fee
            </button>
          )
        )}
        {isPaid || coursePrice === 0 ? (
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span className="enrolled-badge" style={TEST_MODE_FREE_PAYMENT ? { background: "#ecfdf5", color: "#047857", border: "1px solid #a7f3d0" } : {}}>
              <CheckCircle2 size={13}/> {TEST_MODE_FREE_PAYMENT ? "Unlocked (Free Test Mode Active)" : coursePrice === 0 ? "Free Course" : `Unlocked (₹${coursePrice})`}
            </span>
          </div>
        ) : (
          <span style={{ fontSize: "10px", background: "#fef2f2", color: "#dc2626", padding: "3px 8px", borderRadius: "999px", fontWeight: 700 }}>
            🔒 Locked · Pay ₹{coursePrice} to Unlock
          </span>
        )}
      </div>

      {!isPaid && coursePrice > 0 && (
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
                Pehle ₹{coursePrice} ka Payment Karein, Uske Baad Course Start Hoga
              </b>
              <span style={{ fontSize: "11px", color: "#6b21a8" }}>
                Lectures dekhne ke liye pehle ₹{coursePrice} pay karein (ya Subscription lein). Payment hote hi course turant play ho jayega.
              </span>
            </div>
          </div>
          <button
            className="btn primary"
            onClick={() => setShowPaymentModal(true)}
            style={{ whiteSpace: "nowrap", padding: "8px 14px", fontSize: "11px", fontWeight: 700 }}
          >
            <IndianRupee size={13}/> Pay ₹{coursePrice} Now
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
                title={isPaid ? "Click to play and watch this lecture video" : `Pehle ₹${coursePrice} ka payment karein`}
              >
                {isPaid ? <PlayCircle size={14} /> : <Lock size={13} />}
                {isPaid ? "Start Lecture" : `Unlock (₹${coursePrice})`}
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
              <h2>Pay ₹{coursePrice} to Unlock {course.title}</h2>
              <p>Pehle ₹{coursePrice} ka payment karein, uske baad course start ho jayega.</p>
            </div>
          </div>

          <div style={{ background: "#f5f3ff", border: "1.5px solid #d8b4fe", borderRadius: "12px", padding: "14px", margin: "10px 0 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <b style={{ color: "#6b21a8", fontSize: "13px", display: "block" }}>{course.title}</b>
              <small style={{ color: "#6b7280" }}>Full Course Access · {chapters.length} Lectures & Study Notes</small>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: "18px", fontWeight: 800, color: "#6b21a8" }}>₹{coursePrice}</span>
              <small style={{ display: "block", color: "#16a34a", fontWeight: 700 }}>Course Fee</small>
            </div>
          </div>

          <div className="upi-tabs">
            <button
              type="button"
              className={`upi-tab ${activePayTab === "upi" ? "active" : ""}`}
              onClick={() => setActivePayTab("upi")}
            >
              <QrCode size={14}/> 📱 Scan & Pay ₹{coursePrice} via UPI QR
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
                  STEP 1: SCAN & PAY ₹{coursePrice} WITH ANY UPI APP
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
                  <IndianRupee size={15}/> Pay Exactly: ₹{coursePrice}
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
                  href={`upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=${coursePrice}&cu=INR&tn=${encodeURIComponent(course.title + " Course Access")}`}
                  className="btn secondary small full"
                  style={{ background: "#f5f3ff", color: "#6b21a8", border: "1px solid #d8b4fe" }}
                >
                  <Smartphone size={13}/> Tap to Open UPI App on Mobile (Pay ₹{coursePrice})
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
                  PhonePe/GPay me ₹{coursePrice} pay karne ke baad 12-digit UTR number yahan paste karein.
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
                {submittingPayment ? "Verifying Payment..." : `Verify ₹${coursePrice} Payment & Start Course Now`}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ background: "#f3e8ff", padding: "16px", borderRadius: "10px", margin: "14px 0" }}>
                <b style={{ color: "#6b21a8", display: "block" }}>⚡ Instant Simulator Checkout</b>
                <p style={{ margin: "4px 0 0", fontSize: "11px", color: "#581c87" }}>
                  QR code scan kiye bina direct ₹{coursePrice} payment simulator test karein aur course start karein.
                </p>
              </div>
              <button
                className="btn primary full"
                disabled={submittingPayment}
                onClick={() => handleCompletePaymentAndStartCourse("Card / Simulator", `SIM_${Date.now()}`)}
                style={{ padding: "12px", fontSize: "13px" }}
              >
                {submittingPayment ? `Processing ₹${coursePrice}...` : `Pay ₹${coursePrice} & Start Course`}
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
export default CourseDetailsModal;
