import { useEffect, useRef, useState } from "react";
import { Menu, Bell, LogOut } from "lucide-react";
import type {
  DashboardNavTarget,
  HeaderNotification,
} from "../utils/dashboardMetrics";

interface User {
  email: string;
  role: string;
}

interface HeaderProps {
  title: string;
  subtitle?: string;
  user: User | null;
  notifications: HeaderNotification[];
  onMenuClick: () => void;
  onNotificationNavigate: (target: DashboardNavTarget) => void;
  onLogout: () => void;
}

export default function Header({
  title,
  subtitle,
  user,
  notifications,
  onMenuClick,
  onNotificationNavigate,
  onLogout,
}: HeaderProps) {
  const displayName = user?.email ? user.email.split("@")[0] : "User";
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const initials = displayName
    .split(/[.\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "U";

  useEffect(() => {
    if (!notificationsOpen) {
      return undefined;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/80 bg-white/70 backdrop-blur-2xl shadow-[0_10px_35px_-26px_rgba(15,23,42,0.35)]">
      <div className="h-[80px] px-4 md:px-8 xl:px-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="md:hidden flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-95"
          >
            <Menu size={20} strokeWidth={2.3} />
          </button>

          <div className="flex flex-col justify-center">
            <span className="eyebrow-label mb-1 hidden md:block">
              Management Console
            </span>
            <h2 className="text-lg font-semibold leading-none tracking-tight text-slate-950 md:text-[1.35rem]">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 hidden text-sm text-slate-500 md:block">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4">
          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => setNotificationsOpen((current) => !current)}
              aria-expanded={notificationsOpen}
              aria-haspopup="dialog"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/88 text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-700"
            >
              <Bell size={19} />
              {notifications.length > 0 && (
                <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[22rem] rounded-[26px] border border-slate-200/90 bg-white/96 p-4 shadow-[0_24px_50px_-24px_rgba(15,23,42,0.35)] backdrop-blur-2xl">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow-label">Notifications</p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">
                      Recent support activity
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Current updates from support ticket records.
                    </p>
                  </div>
                  <span className="surface-chip">{notifications.length} live</span>
                </div>

                {notifications.length > 0 ? (
                  <div className="space-y-2">
                    {notifications.map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          onNotificationNavigate(notification.targetNav);
                        }}
                        className="surface-panel w-full p-3 text-left transition-colors hover:border-slate-300"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {notification.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {notification.description}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${notification.badgeClass}`}
                          >
                            {notification.badgeLabel}
                          </span>
                        </div>
                        <p className="mt-3 text-xs text-slate-400">
                          {notification.timestamp}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="surface-panel border-dashed px-4 py-8 text-center text-sm text-slate-500">
                    No live support notifications are available yet.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="h-8 w-px bg-slate-200/80" />

          <div className="flex items-center gap-3 rounded-[22px] border border-slate-200/80 bg-white/88 px-3 py-2 shadow-sm">
            <div className="hidden h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold text-white sm:flex">
              {initials}
            </div>
            <div className="hidden min-w-0 sm:flex flex-col items-start">
              <p className="truncate text-sm font-semibold leading-tight text-slate-900">
                {displayName}
              </p>
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                {user?.role || "member"}
              </span>
            </div>

            <button
              onClick={onLogout}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-slate-500 shadow-sm transition-all hover:bg-rose-50 hover:text-rose-600 active:scale-95"
              title="Sign Out"
            >
              <LogOut size={20} strokeWidth={2.3} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
