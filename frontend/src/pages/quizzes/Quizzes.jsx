import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ClipboardCheck, Search, Plus, Edit3, Trash2, ExternalLink } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import CreateQuizModal from "../../components/modals/CreateQuizModal";
import QuizModal from "../../components/modals/QuizModal";

export function Quizzes() {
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
export default Quizzes;
