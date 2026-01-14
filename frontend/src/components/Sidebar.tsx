import { ChevronLeft, ChevronRight } from "lucide-react";
import logo from "../assets/knit-icon.png";

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ElementType;
  roles: string[];
}

interface SidebarProps {
  navigationItems: NavigationItem[];
  activeNav: string;
  onNavChange: (id: string) => void;
  sidebarOpen: boolean;
  onToggle: () => void;
  userRole: string | undefined;
}

export default function Sidebar({
  navigationItems,
  activeNav,
  onNavChange,
  sidebarOpen,
  onToggle,
  userRole,
}: SidebarProps) {
  return (
    <aside
      className={`${
        sidebarOpen ? "w-72" : "w-20"
      } hidden md:flex flex-col bg-white border-r border-slate-200 transition-all duration-300 ease-in-out`}
    >
      <div className="h-20 flex items-center px-6 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md border border-slate-200">
            <img src={logo} alt="logo" className="w-6" />
          </div>
          {sidebarOpen && (
            <span className="font-bold text-xl tracking-tight">Knit</span>
          )}
        </div>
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
                onClick={() => onNavChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
                  isActive
                    ? "bg-indigo-50 text-indigo-600 shadow-sm"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={20} strokeWidth={2} />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          {sidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
        </button>
      </div>
    </aside>
  );
}
