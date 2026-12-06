import React, { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { BookOpen, Plus } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import CourseCard from "./CourseCard";
import AddCourseModal from "../../components/modals/AddCourseModal";
import CourseDetailsModal from "../../components/modals/CourseDetailsModal";
import { normalizeCourse } from "../../utils/courseHelpers";
import { api } from "../../api";

export function Courses() {
  const { user, courses, setCourses, recordedList, setRecordedList, showToast } = useOutletContext();
  const [filter, setFilter] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalTab, setModalTab] = useState("create");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const isTeacherOrAdmin = user?.role === "TEACHER" || user?.role === "ADMIN";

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

  const handleUpdateCoursePrice = async (courseToUpdate, newPrice) => {
    const cleanPrice = Math.max(0, Number(newPrice) || 0);
    try {
      await api.patch(`/courses/${courseToUpdate.id}`, { price: cleanPrice });
    } catch (err) {
      console.warn("Course price sync notice:", err?.message);
    }

    try {
      const savedPrices = JSON.parse(localStorage.getItem("ga_course_prices") || "{}");
      savedPrices[courseToUpdate.id] = cleanPrice;
      localStorage.setItem("ga_course_prices", JSON.stringify(savedPrices));
    } catch {}

    setCourses(prev => prev.map(c => c.id === courseToUpdate.id ? { ...c, price: cleanPrice, isPremium: cleanPrice > 0 } : c));
    setSelectedCourse(prev => prev && prev.id === courseToUpdate.id ? { ...prev, price: cleanPrice, isPremium: cleanPrice > 0 } : prev);
    showToast(`💰 Course fee updated to ${cleanPrice === 0 ? "Free (₹0)" : `₹${cleanPrice}`}!`);
  };

  return (
    <div>
      <PageTitle
        title="Courses"
        subtitle="Browse, enroll, or publish new courses across subjects and boards."
        action={
          <div style={{ display: "flex", gap: "10px" }}>
            {isTeacherOrAdmin && (
              <button
                className="btn primary"
                onClick={() => { setModalTab("create"); setShowAddModal(true); }}
                title="Click here to add a new course"
              >
                <Plus size={16}/> Add Course
              </button>
            )}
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
            user={user}
            key={c.id}
            onOpen={() => setSelectedCourse(c)}
            onDelete={isTeacherOrAdmin ? handleDeleteCourse : null}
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
          onUpdatePrice={isTeacherOrAdmin ? handleUpdateCoursePrice : null}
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
export default Courses;
