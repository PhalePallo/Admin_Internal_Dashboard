interface WorkspaceSectionTab {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
}

interface WorkspaceSectionTabsProps {
  eyebrowLabel?: string;
  title?: string;
  description?: string;
  sections: WorkspaceSectionTab[];
  activeSection: string;
  onChange: (sectionId: string) => void;
}

export default function WorkspaceSectionTabs({
  eyebrowLabel = "Page Sections",
  title = "Focus this page",
  description = "Switch between sub-sections to reduce scrolling and make the page easier to scan.",
  sections,
  activeSection,
  onChange,
}: WorkspaceSectionTabsProps) {
  const currentSection =
    sections.find((section) => section.id === activeSection) || sections[0];

  return (
    <section className="surface-card p-5 md:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="eyebrow-label">{eyebrowLabel}</span>
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
            {title}
          </h3>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">{description}</p>
        </div>
        {currentSection ? (
          <span className="surface-chip">Viewing {currentSection.label}</span>
        ) : null}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {sections.map((section) => {
          const Icon = section.icon;
          const isActive = activeSection === section.id;

          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onChange(section.id)}
              className={`rounded-[22px] border px-4 py-4 text-left transition-all ${
                isActive
                  ? "border-slate-900/80 bg-slate-950 text-white shadow-[0_22px_45px_-35px_rgba(15,23,42,0.7)]"
                  : "border-slate-200/80 bg-white/85 text-slate-900 hover:border-slate-300 hover:bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    isActive ? "bg-white/10 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Icon size={20} />
                </div>
                {isActive ? (
                  <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">
                    Active
                  </span>
                ) : null}
              </div>
              <p className="mt-4 text-sm font-semibold">{section.label}</p>
              <p
                className={`mt-2 text-sm leading-6 ${
                  isActive ? "text-slate-300" : "text-slate-500"
                }`}
              >
                {section.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
