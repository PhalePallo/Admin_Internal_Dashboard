import { Menu, Bell, LogOut } from "lucide-react";

interface User {
  email: string;
  role: string;
}

interface HeaderProps {
  title: string;
  user: User | null;
  onMenuClick: () => void;
  onLogout: () => void;
}

export default function Header({
  title,
  user,
  onMenuClick,
  onLogout,
}: HeaderProps) {
  return (
    <header className="h-20 bg-white border-b border-slate-200 sticky top-0 z-40 px-4 md:px-8 flex items-center justify-between shadow-sm">
      {/* Left Side: Navigation Info */}
      <div className="flex items-center gap-3">
        {/* Menu Button: Clearly visible with a border on mobile */}
        <button
          onClick={onMenuClick}
          className="md:hidden p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-100 active:scale-95 transition-all"
        >
          <Menu size={20} strokeWidth={2.5} />
        </button>

        <div className="flex flex-col justify-center">
          <h2 className="text-lg md:text-xl font-extrabold text-slate-900 leading-none">
            {title}
          </h2>
        </div>
      </div>

      {/* Right Side: Actions & User */}
      <div className="flex items-center gap-3 md:gap-6">
        {/* Notifications: Larger and higher contrast */}
        <button className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors relative">
          <Bell size={22} />
          <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
        </button>

        {/* Vertical Divider: Visible on all screens */}
        <div className="h-8 w-[1px] bg-slate-200" />

        {/* User Profile Area: Always visible, optimized for space */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <p className="text-sm font-bold text-slate-900 leading-tight">
              {user?.email ? user.email.split("@")[0] : "User"}
            </p>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 uppercase mt-1 border border-slate-200">
              {user?.role}
            </span>
          </div>

          {/* Logout: High-contrast red action button */}
          <button
            onClick={onLogout}
            className="p-2.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl transition-all shadow-sm shadow-red-100 active:scale-95"
            title="Sign Out"
          >
            <LogOut size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
