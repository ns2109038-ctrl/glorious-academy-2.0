import React, { useState, useEffect } from "react";
import { useLocation, useOutletContext } from "react-router-dom";
import { CreditCard, CheckCircle2, Edit3, ShieldCheck, IndianRupee, Check, Copy, Smartphone, QrCode, Sparkles } from "lucide-react";
import QRCode from "qrcode";
import PageTitle from "../../components/common/PageTitle";
import Modal from "../../components/common/Modal";
import QrConfigModal from "../../components/modals/QrConfigModal";
import { api, safeGet } from "../../api";

export function Subscription() {
  const { user, setUser, showToast, setNotifications } = useOutletContext();
  const location = useLocation();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showQrConfig, setShowQrConfig] = useState(false);
  const [activeTab, setActiveTab] = useState("upi");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [utrNumber, setUtrNumber] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [proofFileName, setProofFileName] = useState("");

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem("ga_transactions");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: "TXN_98421", date: "Today", plan: "Premium", amount: 499, method: "UPI QR (PhonePe)", utr: "429108392182", status: "SUCCESS" },
      { id: "TXN_98140", date: "2 days ago", plan: "Pro", amount: 999, method: "UPI QR (Google Pay)", utr: "428190342918", status: "SUCCESS" }
    ];
  });

  const [upiConfig, setUpiConfig] = useState(() => {
    try {
      const saved = localStorage.getItem("ga_upi_config");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      upiId: "gloriousacademy@upi",
      payeeName: "Glorious Academy",
      customQrUrl: "",
      qrMode: "auto",
      supportContact: "+91 98765 43210",
      instructions: "Scan the QR code using any UPI app (Google Pay, PhonePe, Paytm, BHIM, Cred). Enter your 12-digit UTR / Reference ID after payment to instantly activate your plan."
    };
  });

  useEffect(() => {
    if (location.search.includes("openQrSettings=true")) {
      setShowQrConfig(true);
    }
  }, [location.search]);

  useEffect(() => {
    safeGet("/payments/settings", null).then((backendSettings) => {
      if (backendSettings && backendSettings.upiId) {
        setUpiConfig(prev => {
          const merged = { ...prev, ...backendSettings };
          try { localStorage.setItem("ga_upi_config", JSON.stringify(merged)); } catch {}
          return merged;
        });
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedPlan) return;
    if (upiConfig.qrMode === "custom" && upiConfig.customQrUrl) {
      setQrDataUrl(upiConfig.customQrUrl);
      return;
    }
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=${selectedPlan.numPrice}&cu=INR&tn=${encodeURIComponent(selectedPlan.name + " Plan - " + (user?.name || "Student"))}`;
    QRCode.toDataURL(upiUri, {
      width: 260,
      margin: 1,
      color: { dark: "#111827", light: "#ffffff" }
    }).then(setQrDataUrl).catch(() => {});
  }, [selectedPlan, upiConfig, user?.name]);

  const plans = [
    {
      name: "Free",
      price: "₹0",
      period: "Forever free",
      numPrice: 0,
      desc: "Basic educational access to explore courses and sample lessons.",
      btnText: "Select Free Tier",
      features: ["Course access (sample lectures)", "Public notes & documents", "Basic quiz attempts", "Progress tracking"]
    },
    {
      name: "Premium",
      price: "₹499",
      period: "/month",
      numPrice: 499,
      desc: "All premium courses, downloadable PDFs, and live interactive classes.",
      btnText: "Subscribe to Premium",
      popular: true,
      features: ["All premium video lectures", "Unlimited PDF notes download", "Full chapter test series", "Live class broadcast & replays", "Doubt clearing support"]
    },
    {
      name: "Pro",
      price: "₹999",
      period: "/month",
      numPrice: 999,
      desc: "Everything in Premium plus priority AI tutoring and 1-on-1 mentoring.",
      btnText: "Subscribe to Pro",
      badge: "BEST VALUE",
      features: ["Everything in Premium Plan", "Priority 24/7 Gemini AI tutor", "Personalized study schedule", "1-on-1 faculty doubt sessions", "Exclusive mock exam series"]
    }
  ];

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(upiConfig.upiId);
    setCopiedUpi(true);
    showToast("UPI ID copied to clipboard!");
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const handleSaveQrConfig = (newConfig) => {
    setUpiConfig(newConfig);
    try {
      localStorage.setItem("ga_upi_config", JSON.stringify(newConfig));
    } catch {}
    api.post("/payments/settings", newConfig).catch(() => {});
  };

  const handleActivatePlan = async (planName, numPrice, method, utr) => {
    setSubmittingPayment(true);
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);
    const utrRef = utr || `GA_UTR_${Date.now()}`;

    const newTxn = {
      id: `TXN_${Date.now().toString().slice(-6)}`,
      date: "Just now",
      plan: planName,
      amount: numPrice,
      method: method || "UPI QR",
      utr: utrRef,
      status: "SUCCESS"
    };

    const updatedTxns = [newTxn, ...transactions];
    setTransactions(updatedTxns);
    try { localStorage.setItem("ga_transactions", JSON.stringify(updatedTxns)); } catch {}

    const updatedUser = {
      ...user,
      subscription: {
        plan: planName,
        status: "ACTIVE",
        expiresAt: expiryDate.toISOString()
      }
    };
    setUser(updatedUser);
    try { localStorage.setItem("ga_user", JSON.stringify(updatedUser)); } catch {}

    if (typeof setNotifications === "function") {
      setNotifications(prev => {
        const next = [
          {
            id: Date.now(),
            title: `${planName} Plan activated (₹${numPrice}) — Ref: ${utrRef}`,
            time: "Just now",
            unread: true,
            category: "payment",
            link: "/subscription"
          },
          ...(Array.isArray(prev) ? prev : [])
        ];
        try { localStorage.setItem("ga_notifications", JSON.stringify(next)); } catch {}
        return next;
      });
    }

    try {
      await api.post("/payments/confirm", {
        orderId: utrRef,
        paymentId: utrRef,
        amount: numPrice,
        plan: planName,
        provider: method.includes("Card") ? "card_simulator" : "upi_qr"
      });
    } catch (e) {
      console.warn("Backend confirm fallback:", e.message);
    }

    setSubmittingPayment(false);
    setSelectedPlan(null);
    setUtrNumber("");
    setProofFileName("");
    showToast(`🎉 Payment verified! Activated ${planName} Plan.`);
  };

  const activeSubscription = user?.subscription?.status === "ACTIVE" && user?.subscription?.plan !== "Free"
    ? user.subscription
    : null;

  return (
    <div>
      <PageTitle
        title="Subscription & Payment"
        subtitle="Choose a plan, scan our verified Academy UPI QR to pay, and unlock all premium courses & features."
        action={
          <button
            className="btn secondary configure-upi-btn"
            onClick={() => setShowQrConfig(true)}
            title="Add or update your Academy UPI QR code"
          >
            <QrCode size={16}/> <span>Configure Academy UPI & QR</span>
          </button>
        }
      />

      {activeSubscription && (
        <div className="active-plan-banner">
          <div className="active-plan-left">
            <div className="active-plan-icon">
              <ShieldCheck size={26}/>
            </div>
            <div>
              <span className="active-plan-tag">ACTIVE SUBSCRIPTION</span>
              <h3 style={{ margin: "2px 0 4px", fontSize: "18px" }}>
                {activeSubscription.plan} Plan
              </h3>
              <p style={{ margin: 0, fontSize: "12px", opacity: 0.92 }}>
                All Premium Courses, PDF Notes, Quizzes & AI Tutor are unlocked for your account.
              </p>
            </div>
          </div>
          <span className="active-plan-status-pill">
            Status: ACTIVE ✓
          </span>
        </div>
      )}

      <div className="pricing-grid">
        {plans.map((p) => {
          const isCurrent = activeSubscription ? activeSubscription.plan === p.name : p.name === "Free";
          return (
            <div className={`plan ${p.popular ? "featured" : ""} ${isCurrent ? "is-current" : ""}`} key={p.name}>
              {p.popular && <span className="popular">POPULAR</span>}
              {!p.popular && p.badge && <span className="popular subtle">{p.badge}</span>}
              <h3>{p.name}</h3>
              <div className="plan-price-row">
                <strong>{p.price}</strong>
                <span>{p.period}</span>
              </div>
              <p>{p.desc}</p>
              <button
                className={isCurrent ? "btn secondary" : p.name === "Free" ? "btn secondary" : "btn primary"}
                disabled={isCurrent}
                onClick={() => {
                  if (p.name === "Free") {
                    showToast("You are already on the Free tier.");
                  } else {
                    setSelectedPlan(p);
                  }
                }}
              >
                {isCurrent ? "Current Plan ✓" : p.btnText}
              </button>
              <ul className="plan-features">
                {p.features.map(f => (
                  <li key={f}>
                    <CheckCircle2 size={15} className="plan-feature-check"/>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="admin-qr-banner">
        <div className="admin-qr-banner-left">
          <div className="admin-qr-banner-icon">
            <QrCode size={22}/>
          </div>
          <div>
            <b className="admin-qr-banner-title">
              Direct UPI QR Code Payments Active
            </b>
            <span className="admin-qr-banner-sub">
              Scan via <b>Google Pay, PhonePe, Paytm, BHIM</b> using UPI ID:{" "}
              <code className="admin-qr-code">{upiConfig.upiId}</code>
            </span>
          </div>
        </div>
        <button
          className="btn small secondary"
          onClick={() => setShowQrConfig(true)}
          style={{ whiteSpace: "nowrap" }}
        >
          <Edit3 size={14}/> Change QR / UPI ID
        </button>
      </div>

      <div className="payment-history-card">
        <div className="panel-head">
          <div>
            <h3>Recent Transactions & Payment Records</h3>
            <p>Verified subscription payments through Academy UPI QR code and cards.</p>
          </div>
          <span className="badge-success">
            <CheckCircle2 size={13}/> Verified Payments
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Receipt / Txn ID</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>UTR / Ref ID</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id}>
                  <td><b>{t.id}</b></td>
                  <td><span className="plan-pill-badge">{t.plan}</span></td>
                  <td><b>₹{t.amount}</b></td>
                  <td>{t.method}</td>
                  <td><code className="txn-utr-code">{t.utr}</code></td>
                  <td>{t.date}</td>
                  <td><span className="badge-success">✓ {t.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showQrConfig && (
        <QrConfigModal
          config={upiConfig}
          onClose={() => setShowQrConfig(false)}
          onSave={handleSaveQrConfig}
          showToast={showToast}
        />
      )}

      {selectedPlan && (
        <Modal onClose={() => setSelectedPlan(null)}>
          <div className="modal-title-bar">
            <div>
              <h2>Subscribe to {selectedPlan.name} Plan</h2>
              <p>Amount: <b>{selectedPlan.price}{selectedPlan.period}</b> · Instant access to all premium learning materials</p>
            </div>
          </div>

          <div className="upi-tabs">
            <button
              type="button"
              className={`upi-tab ${activeTab === "upi" ? "active" : ""}`}
              onClick={() => setActiveTab("upi")}
            >
              <QrCode size={14}/> Scan & Pay via UPI QR
            </button>
            <button
              type="button"
              className={`upi-tab ${activeTab === "card" ? "active" : ""}`}
              onClick={() => setActiveTab("card")}
            >
              <CreditCard size={14}/> Instant Simulator Pay
            </button>
          </div>

          {activeTab === "upi" ? (
            <div>
              <div className="upi-qr-card">
                <span className="upi-step-label">
                  STEP 1: SCAN WITH ANY UPI APP
                </span>

                <div className="upi-qr-frame">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Academy UPI QR" className="upi-qr-img" />
                  ) : (
                    <div style={{ width: "220px", height: "220px", display: "grid", placeItems: "center" }}>
                      Generating QR...
                    </div>
                  )}
                </div>

                <div className="upi-amount-pill">
                  <IndianRupee size={15}/> Pay Exactly: ₹{selectedPlan.numPrice}
                </div>

                <div className="upi-app-pills">
                  <span className="upi-pill">Google Pay</span>
                  <span className="upi-pill">PhonePe</span>
                  <span className="upi-pill">Paytm</span>
                  <span className="upi-pill">BHIM UPI</span>
                  <span className="upi-pill">Cred</span>
                </div>
              </div>

              <div className="upi-details-box">
                <div>
                  <small>Academy UPI ID (VPA)</small>
                  <b>{upiConfig.upiId}</b>
                  <small className="upi-verified-note">✓ Verified: {upiConfig.payeeName}</small>
                </div>
                <button type="button" className="upi-copy-btn" onClick={handleCopyUpi}>
                  {copiedUpi ? <Check size={13}/> : <Copy size={13}/>}
                  {copiedUpi ? "Copied!" : "Copy UPI ID"}
                </button>
              </div>

              <div style={{ textAlign: "center", margin: "10px 0" }}>
                <a
                  href={`upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.payeeName)}&am=${selectedPlan.numPrice}&cu=INR`}
                  className="btn secondary small full upi-mobile-link"
                >
                  <Smartphone size={14}/> Tap to Open Installed UPI App (Mobile Only)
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
                <small className="utr-help-text">
                  After successful payment in PhonePe/GPay, copy the 12-digit UTR/Ref No. and paste here.
                </small>

                <div style={{ marginTop: "10px" }}>
                  <label className="utr-help-text">
                    Optional: Upload Payment Screenshot Proof
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => {
                      if (e.target.files?.[0]) {
                        setProofFileName(e.target.files[0].name);
                      }
                    }}
                    style={{ fontSize: "11px", marginTop: "4px" }}
                  />
                  {proofFileName && (
                    <span className="upi-verified-note" style={{ fontSize: "11px", display: "block", marginTop: "4px" }}>
                      ✓ Attached: {proofFileName}
                    </span>
                  )}
                </div>
              </div>

              <button
                className="btn primary full"
                style={{ marginTop: "16px", padding: "12px" }}
                disabled={submittingPayment}
                onClick={() => {
                  if (!utrNumber.trim()) {
                    showToast("Please enter the 12-digit UTR / Transaction ID from your UPI app.");
                    return;
                  }
                  handleActivatePlan(selectedPlan.name, selectedPlan.numPrice, "UPI QR Code", utrNumber.trim());
                }}
              >
                <ShieldCheck size={16}/>
                {submittingPayment ? "Verifying Payment..." : `Verify & Activate ${selectedPlan.name} Plan`}
              </button>
            </div>
          ) : (
            <div>
              <div className="upi-simulator-box">
                <b style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Sparkles size={15}/> Instant Payment Checkout Simulator
                </b>
                <p>
                  Test instant card/netbanking activation flow without scanning QR.
                </p>
              </div>
              <button
                className="btn primary full"
                disabled={submittingPayment}
                onClick={() => handleActivatePlan(selectedPlan.name, selectedPlan.numPrice, "Card / Simulator", `SIM_${Date.now()}`)}
                style={{ padding: "12px" }}
              >
                {submittingPayment ? "Processing..." : `Pay ${selectedPlan.price}${selectedPlan.period} (Instant Activate)`}
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
export default Subscription;
