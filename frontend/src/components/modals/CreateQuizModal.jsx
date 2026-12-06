import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardCheck, Plus, Trash2, Target } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";

export function CreateQuizModal({ onClose, onSave, showToast, initialData = null }) {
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
export default CreateQuizModal;
