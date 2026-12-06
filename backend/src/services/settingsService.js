import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");
const SETTINGS_FILE = path.join(DATA_DIR, "payment-settings.json");

const DEFAULT_SETTINGS = {
  upiId: "gloriousacademy@upi",
  payeeName: "Glorious Academy",
  customQrUrl: "",
  qrMode: "auto",
  supportContact: "+91 98765 43210",
  instructions: "Scan the QR code using any UPI app (Google Pay, PhonePe, Paytm, BHIM, Cred). Enter your 12-digit UTR / Reference ID after payment to instantly activate your plan."
};

/**
 * Get current UPI / payment settings from disk or default.
 */
export function getPaymentSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const content = fs.readFileSync(SETTINGS_FILE, "utf8");
      return { ...DEFAULT_SETTINGS, ...JSON.parse(content) };
    }
  } catch (err) {
    console.warn("Could not read payment-settings.json, using defaults:", err.message);
  }
  return { ...DEFAULT_SETTINGS };
}

/**
 * Update payment settings and persist permanently to disk.
 */
export function updatePaymentSettings(newSettings) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const current = getPaymentSettings();
    const merged = { ...current, ...newSettings };
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), "utf8");
    return merged;
  } catch (err) {
    console.error("Failed to persist payment settings to disk:", err);
    return { ...DEFAULT_SETTINGS, ...newSettings };
  }
}
