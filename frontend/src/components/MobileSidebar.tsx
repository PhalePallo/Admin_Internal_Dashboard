import { X } from "lucide-react";
import logo from "../assets/knit-icon.png";

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ElementType;
  roles: string[];
  group?: string;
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
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm md:hidden"
        onClick={onClose}
      />
      <aside className="fixed left-0 top-0 z-50 flex h-screen w-72 flex-col overflow-y-auto border-r border-white/70 bg-white/86 backdrop-blur-2xl">
        <div className="flex h-[84px] items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <img src={logo} alt="logo" className="h-7 w-7 object-contain" />
            </div>
            <div>
              <span className="block text-[1.05rem] font-semibold tracking-tight text-slate-950">
                Knit
              </span>
              <span className="text-xs text-slate-400">Management Console</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/92 text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 pb-5">
          {groupedItems.map((group) => (
            <div key={group.group} className="mb-6">
              <p className="nav-group-label">{group.group}</p>
              <div className="space-y-1.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onNavChange(item.id);
                        onClose();
                      }}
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
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
