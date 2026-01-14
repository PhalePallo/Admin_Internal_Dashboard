import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/knit-icon.png";

interface AuthResponse {
  token?: string;
  user?: {
    id: string;
    email: string;
    role: "admin" | "sales" | "ops";
    created_at: string;
    updated_at: string;
  };
  message?: string;
  error?: string;
  details?: string;
}

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email || !password) {
      setError("Please enter both email and password");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`http://localhost:3000/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data: AuthResponse = await response.json();

      if (!response.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }

      // Validate token and user data exist
      if (!data.token || !data.user) {
        setError("Invalid response from server");
        setLoading(false);
        return;
      }

      // Store token in localStorage
      localStorage.setItem("authToken", data.token);

      // Ensure user has a role (default to 'sales' if missing)
      const userWithRole = {
        ...data.user,
        role: data.user.role || "sales",
      };
      localStorage.setItem("user", JSON.stringify(userWithRole));

      // Optional: store "remember me" preference
      if (rememberMe) {
        localStorage.setItem("rememberMe", "true");
        localStorage.setItem("savedEmail", email);
      }

      // Navigate to dashboard (adjust route as needed)
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Connection error. Is the backend running?"
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-gradient-to-b from-blue-50 to-white">
      <div className="w-full max-w-sm sm:max-w-md lg:max-w-lg bg-white rounded-2xl sm:rounded-3xl shadow-xl p-6 sm:p-8 lg:p-10 flex flex-col gap-6 sm:gap-7 animate-fadeIn">
        {/* Logo */}
        <div className="flex justify-center -mt-12 sm:-mt-16 mb-1">
          <div className="w-20 sm:w-24 lg:w-28 h-20 sm:h-24 lg:h-28 bg-white rounded-2xl lg:rounded-3xl flex items-center justify-center shadow-xl ring-4 ring-white transition-transform duration-300 hover:scale-105">
            <img src={logo} alt="knit logo" className="w-10 sm:w-14 lg:w-16" />
          </div>
        </div>

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
            Welcome Back
          </h1>
          <p className="text-xs sm:text-sm lg:text-base text-slate-500">
            Admin access only — please enter your credentials
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs sm:text-sm">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
          {/* Email */}
          <div className="space-y-2">
            <label className="font-semibold text-slate-700 text-xs sm:text-sm lg:text-base">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              className="w-full px-3 sm:px-4 py-3 sm:py-4 rounded-lg sm:rounded-xl border border-slate-200 bg-blue-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all duration-200 text-xs sm:text-sm lg:text-base disabled:opacity-50"
              placeholder="Enter your email"
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label className="font-semibold text-slate-700 text-xs sm:text-sm lg:text-base">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="w-full px-3 sm:px-4 py-3 sm:py-4 rounded-lg sm:rounded-xl border border-slate-200 bg-blue-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all duration-200 text-xs sm:text-sm lg:text-base pr-10 disabled:opacity-50"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex flex-col gap-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={loading}
              />
              <span className="text-slate-500 text-xs sm:text-sm lg:text-base">
                Remember me
              </span>
            </label>

            <p className="text-xs sm:text-sm text-slate-400">
              Forgot your password? Contact the system administrator.
            </p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-b from-blue-700 to-sky-500 text-white py-3 sm:py-4 rounded-lg sm:rounded-xl font-bold shadow-lg hover:shadow-xl hover:from-blue-800 hover:to-sky-600 active:scale-[0.99] transition-all duration-200 text-xs sm:text-sm lg:text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Loading..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
