import { answerDoubt } from "../services/aiEngine.js";

/**
 * Handle AI Academic doubt solving queries.
 */
export async function chatDoubt(req, res) {
  const message = String(req.body.message || "").trim();
  const subject = String(req.body.subject || "General");
  const customApiKey = String(req.headers["x-gemini-key"] || req.body.apiKey || "").trim();

  if (!message) {
    return res.status(400).json({ message: "Message is required" });
  }

  const reply = await answerDoubt(message, subject, customApiKey);
  res.json({ reply });
}
