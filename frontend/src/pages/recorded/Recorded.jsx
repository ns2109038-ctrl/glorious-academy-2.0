import React, { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { PlayCircle, Search, Video, Plus, Edit3 } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import CourseDetailsModal from "../../components/modals/CourseDetailsModal";
import InteractiveVideoPlayerModal from "../../components/modals/InteractiveVideoPlayerModal";
import Modal from "../../components/common/Modal";
import Input from "../../components/common/Input";
import { TEST_MODE_FREE_PAYMENT } from "../../constants/config";

export function Recorded() {
  const { user, courses, recordedList, setRecordedList, showToast } = useOutletContext();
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

  const getVideoPrice = (v) => {
    const match = courses.find(c => (c.title || "").toLowerCase() === (v.course || "").toLowerCase());
    return Math.max(0, Number(match?.price ?? 0));
  };

  const isVideoUnlocked = (v) => {
    if (TEST_MODE_FREE_PAYMENT) return true;
    if (user?.role === "ADMIN" || user?.role === "TEACHER") return true;
    if (user?.subscription?.status === "ACTIVE" && user?.subscription?.plan && user.subscription.plan !== "Free") return true;
    try {
      const match = courses.find(c => (c.title || "").toLowerCase() === (v.course || "").toLowerCase());
      if (match) {
        if (Number(match.price ?? 0) === 0) return true;
        return (
          localStorage.getItem(`ga_paid_course_${match.id}`) === "true" ||
          localStorage.getItem(`ga_paid_course_${encodeURIComponent(match.title)}`) === "true"
        );
      }
      if (v.fromLive) return true;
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
        price: 499
      };
      setPayingCourseForVideo({ video: v, course: match });
      if (showToast) showToast(`🔒 Pehle ₹${Number(match.price ?? 499)} ka payment karein, uske baad lecture start hoga.`);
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
          <option value="Live Recording">Live Recordings</option>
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
                {v.fromLive && (
                  <span className={`recorded-live-tag ${v.isRecordingLive ? "is-live" : ""}`}>
                    {v.isRecordingLive ? "● Recording Live" : "● Live Recording"}
                  </span>
                )}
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
                      {unlocked ? "Watch" : `🔒 Pay ₹${getVideoPrice(v) || 499} to Watch`}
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
          user={user}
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
export default Recorded;
