import { ChevronLeft, ChevronRight } from "lucide-react";
import logo from "../assets/knit-icon.png";

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ElementType;
  roles: string[];
  group?: string;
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
  const visibleItems = navigationItems.filter(
    (item) => !userRole || item.roles.includes(userRole)
  );
  const groupedItems = visibleItems.reduce<
    Array<{ group: string; items: NavigationItem[] }>
  >((accumulator, item) => {
    const group = item.group || "Workspace";
    const existingGroup = accumulator.find((entry) => entry.group === group);

    if (existingGroup) {
      existingGroup.items.push(item);
    } else {
      accumulator.push({ group, items: [item] });
    }

    return accumulator;
  }, []);

  return (
    <aside
      className={`${
        sidebarOpen ? "w-[18rem]" : "w-[5.75rem]"
      } hidden border-r border-white/70 bg-white/62 backdrop-blur-2xl transition-all duration-300 ease-in-out md:flex md:flex-col`}
    >
      <div className="flex h-[92px] items-center px-5">
        <div
          className={`flex w-full items-center ${
            sidebarOpen ? "justify-between gap-3" : "justify-center"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/92 shadow-sm">
              <img src={logo} alt="logo" className="h-7 w-7 object-contain" />
            </div>
            {sidebarOpen && (
              <div>
                <span className="block text-[1.05rem] font-semibold tracking-tight text-slate-950">
                  Knit
                </span>
                <span className="text-xs text-slate-400">
                  Management Console
                </span>
              </div>
            )}
          </div>
          {sidebarOpen && (
            <button
              onClick={onToggle}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/92 text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-700"
            >
              <ChevronLeft size={18} />
            </button>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 pb-6">
        {groupedItems.map((group) => (
          <div key={group.group} className="mb-6 last:mb-0">
            {sidebarOpen && (
              <p className="nav-group-label">{group.group}</p>
            )}
            <div className="space-y-1.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavChange(item.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                      isActive
                        ? "border border-slate-200/85 bg-white text-slate-950 shadow-[0_14px_28px_-22px_rgba(15,23,42,0.32)]"
                        : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
                    }`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon
                      size={18}
                      strokeWidth={2}
                      className={isActive ? "text-slate-900" : "text-slate-400"}
                    />
                    {sidebarOpen && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {!sidebarOpen && (
        <div className="border-t border-white/70 p-4">
          <button
            onClick={onToggle}
            className="flex h-12 w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white/92 text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-700"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </aside>
  );
}
