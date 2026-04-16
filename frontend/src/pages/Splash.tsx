import logo from "../assets/knit-icon.png";

export default function Splash() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white overflow-hidden relative">
      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 sm:top-20 left-5 sm:left-10 w-40 sm:w-72 h-40 sm:h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-20 sm:top-40 right-5 sm:right-10 w-40 sm:w-72 h-40 sm:h-72 bg-sky-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-4 sm:-bottom-8 left-1/2 w-40 sm:w-72 h-40 sm:h-72 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* Main content */}
      <div className="flex flex-col items-center gap-6 sm:gap-8 relative z-10 px-4">
        {/* Logo Container with animations */}
        <div className="relative">
          {/* Outer ring animation */}
          <div
            className="absolute inset-0 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-blue-400 to-sky-400 opacity-0 animate-spin-slow"
            style={{ animation: "spin 3s linear infinite" }}
          ></div>

          {/* Main logo box */}
          <div
            className="w-24 sm:w-32 h-24 sm:h-32 bg-white rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-2xl ring-6 sm:ring-8 ring-blue-100 relative animate-bounce"
            style={{ animationDuration: "2s" }}
          >
            <div className="relative">
              <img
                src={logo}
                alt="knit logo"
                className="h-12 w-12 object-contain sm:h-20 sm:w-20 animate-pulse"
                style={{ animationDuration: "2s" }}
              />
              {/* Glow effect */}
              <div
                className="absolute inset-0 rounded-full bg-blue-400 opacity-0 blur-lg animate-pulse"
                style={{ animationDuration: "2s" }}
              ></div>
            </div>
          </div>
        </div>

        {/* Text content with animation */}
        <div className="text-center space-y-3 animate-fadeInUp">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-blue-600 to-sky-600 bg-clip-text text-transparent">
            Knit Admin
          </h1>

          {/* Animated loading dots */}
          <div className="flex items-center justify-center gap-1.5 mt-4">
            <p className="text-slate-500 text-sm sm:text-base">Loading</p>
            <span className="inline-flex gap-1">
              <span
                className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"
                style={{ animationDelay: "0s" }}
              ></span>
              <span
                className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"
                style={{ animationDelay: "0.2s" }}
              ></span>
              <span
                className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"
                style={{ animationDelay: "0.4s" }}
              ></span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
