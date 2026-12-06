import React, { useState } from "react";
import { GraduationCap, Sun, Moon, KeyRound, ArrowLeft, ShieldCheck, Lock } from "lucide-react";
import Input from "../../components/common/Input";
import { api } from "../../api";

export function Auth({ onLogin, theme, toggleTheme }) {
  const [mode, setMode] = useState("login"); // "login" | "register" | "forgot"
  const [forgotMethod, setForgotMethod] = useState("pin"); // "pin" | "otp"
  const [forgotStep, setForgotStep] = useState(1); // 1: request OTP, 2: enter OTP + new password
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    recoveryPin: "",
    otp: "",
    newPassword: "",
    confirmPassword: "",
    className: "Class 12",
    board: "CBSE"
  });
  const [error, setError] = useState("");
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const switchMode = (newMode) => {
    setMode(newMode);
    setForgotStep(1);
    setError("");
    setAlreadyRegistered(false);
    setSuccess("");
  };

  const validatePasswordClient = (pwd) => {
    if (!pwd || pwd.length < 8) return "Password must be at least 8 characters long.";
    if (!/[a-zA-Z]/.test(pwd) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd)) {
      return "Password must include at least one letter and one number or special character.";
    }
    return "";
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setAlreadyRegistered(false);
    setSuccess("");

    if (mode === "register") {
      const pwdErr = validatePasswordClient(form.password);
      if (pwdErr) {
        setError(pwdErr);
        return;
      }
      if (!/^\d{4,6}$/.test(form.recoveryPin.trim())) {
        setError("Please set a 4 to 6 digit Security Recovery PIN (used if you forget your password).");
        return;
      }
    }

    if (mode === "forgot" && forgotMethod === "pin") {
      if (!/^\d{4,6}$/.test(form.recoveryPin.trim())) {
        setError("Please enter your 4 to 6 digit Security Recovery PIN.");
        return;
      }
      const pwdErr = validatePasswordClient(form.newPassword);
      if (pwdErr) {
        setError(pwdErr);
        return;
      }
      if (form.newPassword !== form.confirmPassword) {
        setError("New password and confirm password do not match.");
        return;
      }
    }

    if (mode === "forgot" && forgotMethod === "otp" && forgotStep === 2) {
      if (!/^\d{6}$/.test(form.otp.trim())) {
        setError("Please enter the 6-digit verification code.");
        return;
      }
      const pwdErr = validatePasswordClient(form.newPassword);
      if (pwdErr) {
        setError(pwdErr);
        return;
      }
      if (form.newPassword !== form.confirmPassword) {
        setError("New password and confirm password do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { data } = await api.post("/auth/login", {
          email: form.email.trim().toLowerCase(),
          password: form.password
        });
        localStorage.setItem("ga_token", data.token);
        localStorage.setItem("ga_user", JSON.stringify(data.user));
        onLogin(data.user);
      } else if (mode === "register") {
        const res = await api.post("/auth/register", {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          recoveryPin: form.recoveryPin.trim(),
          className: form.className || "Class 12",
          board: form.board || "CBSE"
        });

        if (res.data?.token && res.data?.user) {
          localStorage.setItem("ga_token", res.data.token);
          localStorage.setItem("ga_user", JSON.stringify(res.data.user));
          onLogin(res.data.user);
        } else {
          setSuccess("Account registered! Please login with your email and password.");
          setMode("login");
          setForm(prev => ({ ...prev, password: "", recoveryPin: "" }));
        }
      } else if (mode === "forgot" && forgotMethod === "pin") {
        const { data } = await api.post("/auth/reset-with-pin", {
          email: form.email.trim().toLowerCase(),
          recoveryPin: form.recoveryPin.trim(),
          newPassword: form.newPassword
        });
        setSuccess(data.message || "Password reset successfully! Please sign in.");
        setMode("login");
        setForm(prev => ({ ...prev, password: "", recoveryPin: "", newPassword: "", confirmPassword: "" }));
      } else if (mode === "forgot" && forgotMethod === "otp" && forgotStep === 1) {
        const { data } = await api.post("/auth/forgot-password", {
          email: form.email.trim().toLowerCase()
        });
        setSuccess(
          data?.smtpConfigured === false
            ? "6-digit code generated! Enter the code shared by Academy Admin below, or switch to the Security Recovery PIN tab."
            : (data?.message || "Verification code sent! Check your email inbox.")
        );
        setForgotStep(2);
      } else if (mode === "forgot" && forgotMethod === "otp" && forgotStep === 2) {
        const { data } = await api.post("/auth/reset-password", {
          email: form.email.trim().toLowerCase(),
          otp: form.otp.trim(),
          newPassword: form.newPassword
        });
        setSuccess(data.message || "Password reset successfully! Please login with your new password.");
        setMode("login");
        setForgotStep(1);
        setForm(prev => ({ ...prev, password: "", otp: "", newPassword: "", confirmPassword: "" }));
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Authentication failed. Please check your credentials.";
      setError(msg);
      if (err?.response?.status === 409) {
        setAlreadyRegistered(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div style={{ position: "absolute", top: "24px", right: "24px", zIndex: 50 }}>
        {toggleTheme && (
          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
            aria-label="Toggle Theme"
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} color="#f59e0b" />}
          </button>
        )}
      </div>

      <div className="auth-brand">
        <div className="brand-mark"><GraduationCap size={28}/></div>
        <div>
          <h1>GLORIOUS ACADEMY</h1>
          <p>NEXT-GEN EDUCATIONAL & LEARNING ECOSYSTEM</p>
        </div>
      </div>

      <div className="auth-card">
        {mode !== "forgot" ? (
          <div className="auth-tabs">
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")}>Login</button>
            <button type="button" className={mode === "register" ? "active" : ""} onClick={() => switchMode("register")}>Create Account</button>
          </div>
        ) : (
          <button type="button" className="auth-back-link" onClick={() => switchMode("login")}>
            <ArrowLeft size={14}/> Back to Login
          </button>
        )}

        <h2>
          {mode === "login"
            ? "Welcome back 👋"
            : mode === "register"
              ? "Join Glorious Academy"
              : "Reset Your Password"}
        </h2>
        <p className="muted">
          {mode === "login"
            ? "Sign in with your email and password to access courses and live classes."
            : mode === "register"
              ? "Register your student profile with a strong password and Recovery PIN."
              : "Verify using your Security Recovery PIN or a 6-digit verification code."}
        </p>

        {mode === "forgot" && (
          <div className="auth-tabs" style={{ marginBottom: "16px" }}>
            <button
              type="button"
              className={forgotMethod === "pin" ? "active" : ""}
              onClick={() => { setForgotMethod("pin"); setError(""); setSuccess(""); }}
            >
              <Lock size={13} style={{ verticalAlign: "middle", marginRight: "4px" }}/> Recovery PIN
            </button>
            <button
              type="button"
              className={forgotMethod === "otp" ? "active" : ""}
              onClick={() => { setForgotMethod("otp"); setError(""); setSuccess(""); }}
            >
              <KeyRound size={13} style={{ verticalAlign: "middle", marginRight: "4px" }}/> Email / Admin OTP
            </button>
          </div>
        )}

        {success && <div className="success-banner">{success}</div>}
        {error && (
          <div className="error">
            <div>{error}</div>
            {alreadyRegistered && (
              <div className="auth-conflict-actions">
                <button type="button" className="btn small primary" onClick={() => switchMode("login")}>
                  Switch to Login →
                </button>
                <button type="button" className="btn small secondary" onClick={() => switchMode("forgot")}>
                  Reset Password
                </button>
              </div>
            )}
          </div>
        )}

        <form onSubmit={submit} className="form">
          {mode === "register" && (
            <Input
              label="Full Name"
              value={form.name}
              onChange={v => setForm({ ...form, name: v })}
              placeholder="e.g. Rahul Sharma"
              required
            />
          )}

          <Input
            label="Email Address"
            type="email"
            value={form.email}
            onChange={v => setForm({ ...form, email: v })}
            placeholder="name@example.com"
            required
          />

          {mode !== "forgot" && (
            <div>
              <Input
                label="Password"
                type="password"
                value={form.password}
                onChange={v => setForm({ ...form, password: v })}
                placeholder="••••••••"
                required
              />
              {mode === "login" && (
                <div className="forgot-row">
                  <button
                    type="button"
                    className="forgot-link"
                    onClick={() => switchMode("forgot")}
                  >
                    <KeyRound size={12}/> Forgot Password?
                  </button>
                </div>
              )}
              {mode === "register" && (
                <small className="auth-pwd-hint">
                  Minimum 8 characters with at least 1 letter and 1 number or symbol.
                </small>
              )}
            </div>
          )}

          {mode === "register" && (
            <div>
              <Input
                label="Security Recovery PIN (4–6 Digits)"
                value={form.recoveryPin}
                onChange={v => setForm({ ...form, recoveryPin: v.replace(/\D/g, "").slice(0, 6) })}
                placeholder="e.g. 4829"
                required
              />
              <small className="auth-pwd-hint">
                Remember this PIN — it lets you reset a forgotten password instantly.
              </small>
            </div>
          )}

          {mode === "forgot" && forgotMethod === "pin" && (
            <>
              <Input
                label="Security Recovery PIN (4–6 Digits)"
                value={form.recoveryPin}
                onChange={v => setForm({ ...form, recoveryPin: v.replace(/\D/g, "").slice(0, 6) })}
                placeholder="Enter your 4–6 digit Recovery PIN"
                required
              />
              <Input
                label="New Password"
                type="password"
                value={form.newPassword}
                onChange={v => setForm({ ...form, newPassword: v })}
                placeholder="Min 8 chars, letter + number/symbol"
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={form.confirmPassword}
                onChange={v => setForm({ ...form, confirmPassword: v })}
                placeholder="Re-enter new password"
                required
              />
            </>
          )}

          {mode === "forgot" && forgotMethod === "otp" && forgotStep === 2 && (
            <>
              <Input
                label="6-Digit Verification Code (OTP)"
                value={form.otp}
                onChange={v => setForm({ ...form, otp: v.replace(/\D/g, "").slice(0, 6) })}
                placeholder="Enter 6-digit OTP"
                required
              />
              <Input
                label="New Password"
                type="password"
                value={form.newPassword}
                onChange={v => setForm({ ...form, newPassword: v })}
                placeholder="Min 8 chars, letter + number/symbol"
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={form.confirmPassword}
                onChange={v => setForm({ ...form, confirmPassword: v })}
                placeholder="Re-enter new password"
                required
              />
            </>
          )}

          <button className="btn primary full" disabled={loading} style={{ height: "46px", fontSize: "14px", marginTop: "4px" }}>
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign In to Account"
                : mode === "register"
                  ? "Complete Registration"
                  : forgotMethod === "pin"
                    ? "Verify PIN & Reset Password"
                    : forgotStep === 1
                      ? "Get Verification Code"
                      : "Verify OTP & Reset Password"}
          </button>

          {mode === "forgot" && forgotMethod === "otp" && forgotStep === 2 && (
            <button
              type="button"
              className="btn secondary full"
              onClick={() => { setForgotStep(1); setError(""); setSuccess(""); }}
            >
              Resend Code / Change Email
            </button>
          )}
        </form>

        <p className="auth-note">
          <ShieldCheck size={13} style={{ verticalAlign: "middle", marginRight: "4px", color: "var(--green)" }}/>
          Protected with bcrypt hashing, brute-force lockout & JWT verification
        </p>
      </div>
    </div>
  );
}
export default Auth;
