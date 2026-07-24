import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import logo from "@/assets/logo.png";

export default function AuthPage({ onLoginSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register" | "verify"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { user } = await base44.auth.loginViaEmailPassword(email, password);
      onLoginSuccess(user);
    } catch (err) {
      if (err.status === 403) {
        setError("Please verify your email first.");
        setMode("verify");
      } else {
        setError(err.message || "Login failed. Check your details.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await base44.auth.register({ email, password });
      setMode("verify");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await base44.auth.verifyOtp({ email, otpCode });
      const { user } = await base44.auth.loginViaEmailPassword(email, password);
      onLoginSuccess(user);
    } catch (err) {
      setError(err.message || "Verification failed. Check the code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-orange-50/30 px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <img src={logo} alt="Study Room Matcher" className="w-9 h-9 rounded-full" />
            <span className="text-xl font-bold text-slate-900">Study Room Matcher</span>
          </div>
          <p className="text-slate-500 text-sm">
            {mode === "login" && "Log in to find your study group"}
            {mode === "register" && "Create an account to get started"}
            {mode === "verify" && "Enter the code we emailed you"}
          </p>
        </div>

        {mode === "verify" ? (
          <form onSubmit={handleVerify} className="space-y-4">
            <Input
              type="text"
              placeholder="6-digit code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="h-12 bg-white border-slate-200 rounded-xl text-center tracking-widest"
              required
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </Button>
          </form>
        ) : (
          <form onSubmit={mode === "login" ? handleLogin : handleRegister} className="space-y-4">
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 bg-white border-slate-200 rounded-xl"
              required
            />
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 bg-white border-slate-200 rounded-xl"
              required
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Log In"
                : "Create Account"}
            </Button>
          </form>
        )}

        {mode !== "verify" && (
          <p className="text-center text-sm text-slate-500 mt-6">
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
              className="text-accent font-semibold hover:underline"
            >
              {mode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}