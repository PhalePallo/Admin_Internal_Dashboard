import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import logo from "../assets/knit-icon.png";
import { clearAuthSession } from "../utils/auth";
import { resetPasswordWithRecovery } from "../utils/api";
import {
  getPasswordChecks,
  getPasswordStrength,
  meetsPasswordRequirements,
  PASSWORD_REQUIREMENTS_MESSAGE,
} from "../utils/passwordRequirements";

type RecoveryTokens = {
  accessToken: string;
  refreshToken: string;
};

function getResetErrorMessage(errorCode: string | null, description: string | null) {
  if (errorCode === "otp_expired") {
    return "This password reset link has expired. Request a new one to continue.";
  }

  if (description) {
    return description;
  }

  return "This password reset link is invalid or incomplete. Request a new one to continue.";
}

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [recoveryTokens, setRecoveryTokens] = useState<RecoveryTokens | null>(
    null
  );
  const passwordChecks = getPasswordChecks(password);
  const passwordStrength = getPasswordStrength(password);
  const passwordIsStrongEnough = meetsPasswordRequirements(password);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const parsedHash = useMemo(() => {
    const hash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : window.location.hash;
    return new URLSearchParams(hash);
  }, []);

  useEffect(() => {
    const accessToken = parsedHash.get("access_token");
    const refreshToken = parsedHash.get("refresh_token");
    const errorCode = parsedHash.get("error_code");
    const errorDescription = parsedHash.get("error_description");
    const type = parsedHash.get("type");

    if (accessToken && refreshToken && type === "recovery") {
      setRecoveryTokens({ accessToken, refreshToken });
      window.history.replaceState({}, document.title, "/reset-password");
      return;
    }

    if (errorCode || errorDescription) {
      setError(getResetErrorMessage(errorCode, errorDescription));
      window.history.replaceState({}, document.title, "/reset-password");
      return;
    }

    setError(
      "Open the latest password reset link from your email to choose a new password."
    );
  }, [parsedHash]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!recoveryTokens) {
      setError("Open a valid password reset link from your email to continue.");
      return;
    }

    if (!password || !confirmPassword) {
      setError("Please enter and confirm your new password.");
      return;
    }

    if (!passwordIsStrongEnough) {
      setError(PASSWORD_REQUIREMENTS_MESSAGE);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await resetPasswordWithRecovery(
        recoveryTokens.accessToken,
        recoveryTokens.refreshToken,
        password
      );
      await clearAuthSession();
      setSuccess(
        response.message ||
          "Password updated successfully. Please sign in with your new password."
      );
      setTimeout(() => {
        navigate("/login?reset=success", { replace: true });
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reset your password. Request a new link and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center justify-center">
        <section className="w-full rounded-[2rem] border border-slate-200 bg-white p-7 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] sm:p-9">
          <Link
            to="/forgot-password"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft size={16} />
            Back to forgot password
          </Link>

          <div className="mb-8 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-slate-300/40">
              <img
                src={logo}
                alt="Knit logo"
                className="h-10 w-10 object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                Internal Dashboard
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
                Reset your password
              </h2>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                New password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading || !recoveryTokens}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Enter your new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading || !recoveryTokens}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 disabled:opacity-50"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <ShieldCheck size={16} className="text-sky-700" />
                    Password strength
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${passwordStrength.className}`}
                  >
                    {passwordStrength.label}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Use a password that includes the following:
                </p>
                <ul className="mt-3 space-y-2">
                  {passwordChecks.map((requirement) => (
                    <li
                      key={requirement.label}
                      className={`flex items-center gap-2 text-xs ${
                        requirement.passed
                          ? "text-emerald-700"
                          : "text-slate-500"
                      }`}
                    >
                      {requirement.passed ? (
                        <CheckCircle2 size={14} />
                      ) : (
                        <Circle size={14} />
                      )}
                      <span>{requirement.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Confirm new password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading || !recoveryTokens}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  disabled={loading || !recoveryTokens}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 disabled:opacity-50"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
              {passwordsMatch && (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                  <CheckCircle2 size={14} />
                  Passwords match
                </div>
              )}
              {passwordsMismatch && (
                <div className="flex items-center gap-2 text-xs font-medium text-red-600">
                  <AlertCircle size={14} />
                  Passwords do not match yet
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !recoveryTokens}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Updating password...
                </>
              ) : (
                "Update password"
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
