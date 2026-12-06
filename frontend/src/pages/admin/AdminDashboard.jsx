import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Radio, CreditCard, Users, IndianRupee, KeyRound } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import Stat from "../../components/common/Stat";
import Management from "./Management";
import ManagementDialog from "../../components/modals/ManagementDialog";
import { api } from "../../api";

export function AdminDashboard() {
  const { showToast, user } = useOutletContext();
  const navigate = useNavigate();
  const [activeItem, setActiveItem] = useState(null);
  const [resetEmail, setResetEmail] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetting, setResetting] = useState(false);
  const [generatedOtpInfo, setGeneratedOtpInfo] = useState(null);

  const handleAdminPasswordReset = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetPassword) return;
    setResetting(true);
    setGeneratedOtpInfo(null);
    try {
      const { data } = await api.post("/auth/admin-reset-password", {
        email: resetEmail.trim().toLowerCase(),
        newPassword: resetPassword
      });
      showToast(data?.message || "Password reset completed!");
      setResetEmail("");
      setResetPassword("");
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to reset password", "info");
    } finally {
      setResetting(false);
    }
  };

  const handleAdminGenerateOtp = async () => {
    if (!resetEmail.trim()) {
      showToast("Enter the student's registered email first.", "info");
      return;
    }
    setResetting(true);
    try {
      const { data } = await api.post("/auth/admin-generate-otp", {
        email: resetEmail.trim().toLowerCase()
      });
      setGeneratedOtpInfo(data);
      showToast(`Generated 6-digit OTP for ${data.email}`);
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to generate OTP", "info");
    } finally {
      setResetting(false);
    }
  };

  const handleManagementSelect = (item) => {
    if (item === "PDF/notes management") {
      navigate("/pdfs");
      return;
    }
    if (item === "Subject/chapter management") {
      navigate("/courses");
      return;
    }
    if (item === "Quiz management") {
      navigate("/quizzes");
      return;
    }
    if (item === "Live class management") {
      navigate("/live");
      return;
    }
    if (item === "Subscription management") {
      navigate("/subscription");
      return;
    }
    if (item === "Payment management") {
      navigate("/subscription?openQrSettings=true");
      return;
    }
    if (item === "Student management") {
      navigate("/progress");
      return;
    }
    setActiveItem(item);
  };

  return (
    <div>
      <PageTitle title="Admin Dashboard" subtitle="Platform statistics, management and revenue overview."/>
      <div className="stats-grid">
        <Stat label="Total Students" value="12,840" icon={Users}/>
        <Stat label="Active Subscriptions" value="4,291" icon={CreditCard}/>
        <Stat label="Monthly Revenue" value="₹18.6L" icon={IndianRupee}/>
        <Stat label="Live Sessions" value="126" icon={Radio}/>
      </div>
      <div className="admin-grid">
        <Management
          title="User Management"
          items={["Student management", "Teacher management", "Admin management", "Role-based access"]}
          onSelect={handleManagementSelect}
        />
        <Management
          title="Content Management"
          items={["Subject/chapter management", "PDF/notes management", "Quiz management", "Live class management"]}
          onSelect={handleManagementSelect}
        />
        <Management
          title="Payments & Reports"
          items={["Subscription management", "Payment management", "Revenue reports", "Settings"]}
          onSelect={handleManagementSelect}
        />
      </div>

      {user?.role === "ADMIN" && (
        <section className="panel" style={{ marginTop: "20px" }}>
          <div className="panel-head">
            <div>
              <h3><KeyRound size={16} style={{ verticalAlign: "middle", marginRight: "6px" }}/> Admin Security: Reset User Password</h3>
              <p>Directly reset a student or teacher password if email SMTP is not configured.</p>
            </div>
          </div>
          <form onSubmit={handleAdminPasswordReset} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "10px", alignItems: "end" }}>
            <label className="field" style={{ margin: 0 }}>
              <span>Registered Email</span>
              <input
                type="email"
                value={resetEmail}
                onChange={e => setResetEmail(e.target.value)}
                placeholder="student@example.com"
                required
              />
            </label>
            <label className="field" style={{ margin: 0 }}>
              <span>New Password (Min 8 chars, letter + number/symbol)</span>
              <input
                type="password"
                value={resetPassword}
                onChange={e => setResetPassword(e.target.value)}
                placeholder="New strong password"
                required
              />
            </label>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="submit" className="btn primary" disabled={resetting} style={{ height: "42px" }}>
                {resetting ? "Working..." : "Reset Password"}
              </button>
              <button type="button" className="btn secondary" disabled={resetting} onClick={handleAdminGenerateOtp} style={{ height: "42px" }}>
                Generate 6-Digit OTP
              </button>
            </div>
          </form>
          {generatedOtpInfo && (
            <div className="success-banner" style={{ marginTop: "12px", marginBottom: 0 }}>
              One-Time 6-Digit Code for <b>{generatedOtpInfo.email}</b>: <b style={{ fontSize: "16px", letterSpacing: "2px" }}>{generatedOtpInfo.otp}</b> (valid {generatedOtpInfo.expiresInMinutes} min)
            </div>
          )}
        </section>
      )}

      {activeItem && (
        <ManagementDialog
          title={activeItem}
          onClose={() => setActiveItem(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
export default AdminDashboard;
