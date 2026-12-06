import React, { useState, useEffect, useMemo, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { Settings, Sparkles, Send, Check, Volume2, VolumeX, Copy, Bot, RotateCcw, Lightbulb, Key } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import FormattedMarkdown from "../../components/common/FormattedMarkdown";
import Modal from "../../components/common/Modal";
import Input from "../../components/common/Input";
import { askGloriousAI, getAcademicKnowledgeAnswer } from "../../aiEngine";
import { api } from "../../api";

export function AIChat() {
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
export default AIChat;
