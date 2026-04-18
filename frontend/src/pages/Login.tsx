import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import logo from "../assets/knit-icon.png";
import { getStoredToken, setAuthSession } from "../utils/auth";
import { ApiError, loginUser } from "../utils/api";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (getStoredToken()) {
      navigate("/dashboard", { replace: true });
      return;
    }

    const savedRememberMe = localStorage.getItem("rememberMe");
    const savedEmail = localStorage.getItem("savedEmail");

    if (savedRememberMe === "true" && savedEmail) {
      setRememberMe(true);
      setEmail(savedEmail);
    }
  }, [navigate]);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    if (queryParams.get("reset") === "success") {
      setNotice("Password updated successfully. Sign in with your new password.");
    }

    const hash = location.hash.startsWith("#")
      ? location.hash.slice(1)
      : location.hash;
    if (!hash) return;

    const hashParams = new URLSearchParams(hash);
    const errorCode = hashParams.get("error_code");
    const errorDescription = hashParams.get("error_description");

    if (errorCode === "otp_expired") {
      setError("This password reset link has expired. Request a new one to continue.");
    } else if (errorDescription) {
      setError(errorDescription);
    }

    window.history.replaceState(
      {},
      document.title,
      `${location.pathname}${location.search}`
    );
  }, [location.hash, location.pathname, location.search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const trimmedEmail = email.trim();
    const submittedPassword = password;

    if (!trimmedEmail || !submittedPassword) {
      setError("Please enter both email and password");
      return;
    }

    setLoading(true);

    try {
      const data = await loginUser(trimmedEmail, submittedPassword);

      if (!data.token || !data.user) {
        setError("Invalid response from server");
        return;
      }

      await setAuthSession(data.token, {
        ...data.user,
        role: data.user.role || "sales",
      });

      if (rememberMe) {
        localStorage.setItem("rememberMe", "true");
        localStorage.setItem("savedEmail", trimmedEmail);
      } else {
        localStorage.removeItem("rememberMe");
        localStorage.removeItem("savedEmail");
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError(
          err.message === "Invalid credentials"
            ? "Incorrect email or password. Please try again."
            : err.message
        );
      } else if (err instanceof ApiError && err.status === 429) {
        const retryAfter = err.retryAfter;
        const retryAfterMinutes =
          typeof retryAfter === "number" && retryAfter > 0
            ? Math.max(1, Math.ceil(retryAfter / 60))
            : null;

        setError(
          retryAfterMinutes
            ? `Too many login attempts. Try again in about ${retryAfterMinutes} minute${retryAfterMinutes === 1 ? "" : "s"}.`
            : "Too many login attempts. Please wait before trying again."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Connection error. Is the backend running?"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center justify-center">
        <section className="w-full rounded-[2rem] border border-slate-200 bg-white p-7 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] sm:p-9">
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
                Welcome back
              </h2>
            </div>
          </div>

          <div className="mb-6 space-y-2">
            <p className="text-sm leading-6 text-slate-500">
              Sign in with your authorized staff account to continue to the
              dashboard home.
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="name@company.com"
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-sm text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 disabled:opacity-50"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex items-center gap-2 text-sm text-slate-500">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                Remember me
              </label>

              <Link
                to="/forgot-password"
                className="text-left text-sm font-medium text-sky-700 underline-offset-4 transition hover:text-sky-800 hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                "Login"
              )}
            </button>

            <p className="text-center text-xs leading-5 text-slate-400">
              Password reset and account management are handled outside this
              screen.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
