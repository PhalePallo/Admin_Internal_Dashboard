import { X } from "lucide-react";
import logo from "../assets/knit-icon.png";

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ElementType;
  roles: string[];
}

interface MobileSidebarProps {
  navigationItems: NavigationItem[];
  activeNav: string;
  onNavChange: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  userRole: string | undefined;
}

export default function MobileSidebar({
  navigationItems,
  activeNav,
  onNavChange,
  isOpen,
  onClose,
  userRole,
}: MobileSidebarProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 md:hidden z-40"
        onClick={onClose}
      />
      {/* Mobile Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-72 bg-white border-r border-slate-200 z-50 overflow-y-auto flex flex-col">
        <div className="h-20 flex items-center justify-between px-6 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center shadow-md border border-slate-200">
              <img src={logo} alt="logo" className="w-5" />
            </div>
            <span className="font-bold text-xl tracking-tight">Knit</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1.5">
          {navigationItems
            .filter((item) => !userRole || item.roles.includes(userRole))
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavChange(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
                    isActive
                      ? "bg-indigo-50 text-indigo-600 shadow-sm"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={20} strokeWidth={2} />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>
      </aside>
    </>
  );
}
