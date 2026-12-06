import React, { useState, useEffect } from "react";
import { Clock, CheckCircle2, ExternalLink } from "lucide-react";
import Modal from "../common/Modal";

export function QuizModal({ quiz, close, onComplete }) {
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
export default QuizModal;
