import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Activity,
  BrainCircuit,
  LayoutDashboard,
  School,
  Briefcase,
  Headphones,
  CircleDollarSign,
  Settings,
  Building2,
  DollarSign,
  ListTodo,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import MobileSidebar from "../components/MobileSidebar";
import Header from "../components/Header";
import MetricsGrid from "../components/MetricsGrid";
import ActivityCards from "../components/ActivityCards";
import SystemStats from "../components/SystemStats";
import OperationalOverview from "../components/OperationalOverview";
import AiForecastPanel from "../components/AiForecastPanel";
import PortfolioAnalyticsSection from "../components/PortfolioAnalyticsSection";
import SchoolManagementHub from "../components/SchoolManagementHub";
import TaskManagementHub from "../components/TaskManagementHub";
import SupportOverview from "../components/SupportOverview";
import UserManagement from "../components/UserManagement";
import FinanceHub from "../components/FinanceHub";
import AiEffectivenessHub from "../components/AiEffectivenessHub";
import AiRecommendationsHub from "../components/AiRecommendationsHub";
import PortfolioBehavioralAnalyticsHub from "../components/PortfolioBehavioralAnalyticsHub";
import DecisionSupportHub from "../components/DecisionSupportHub";
import { clearAuthSession, getStoredUser } from "../utils/auth";
import {
  getDashboardData,
  type DashboardDataResponse,
} from "../utils/api";
import {
  buildOnboardingMetrics,
  buildAttentionItems,
  buildCustomerSatisfactionMetrics,
  buildCollectionActivityMetrics,
  buildDashboardAlerts,
  buildHeaderNotifications,
  buildProductAdoptionMetrics,
  type CollectionActivityMetrics,
  type OnboardingMetrics,
} from "../utils/dashboardMetrics";
import {
  buildFinanceMetrics,
  buildSchoolManagementProfiles,
  buildTaskManagementMetrics,
} from "../utils/managementHubs";
import { buildAiPortfolioForecastContext } from "../utils/aiForecast";
import {
  buildAiEffectivenessDataset,
  buildAiRecommendationsDataset,
  buildDecisionSupportCases,
  buildPortfolioBehavioralAnalyticsDataset,
  createDefaultAiEffectivenessFilters,
} from "../utils/reportingInsights";

interface User {
  id: string;
  email: string;
  role: "admin" | "sales" | "ops";
}

type OverviewSectionId =
  | "summary"
  | "analytics"
  | "operations"
  | "performance"
  | "data-health"
  | "all";

const navigationItems = [
  {
    id: "overview",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "sales", "ops"],
    group: "Executive",
  },
  {
    id: "ai-effectiveness",
    label: "AI Effectiveness",
    icon: Activity,
    roles: ["admin", "sales", "ops"],
    group: "Insights",
  },
  {
    id: "ai-recommendations",
    label: "AI Recommendations",
    icon: BrainCircuit,
    roles: ["admin", "sales", "ops"],
    group: "Insights",
  },
  {
    id: "decision-support",
    label: "Decision Support",
    icon: ShieldAlert,
    roles: ["admin", "sales", "ops"],
    group: "Insights",
  },
  {
    id: "portfolio-behavioral-analytics",
    label: "Portfolio Behavioral Analytics",
    icon: TrendingUp,
    roles: ["admin", "sales", "ops"],
    group: "Insights",
  },
  {
    id: "schools",
    label: "Schools",
    icon: Building2,
    roles: ["admin", "sales"],
    group: "Platform",
  },
  {
    id: "task-management",
    label: "Task Management",
    icon: ListTodo,
    roles: ["admin", "sales", "ops"],
    group: "Operations",
  },
  {
    id: "support",
    label: "Customer Service",
    icon: Headphones,
    roles: ["admin", "sales", "ops"],
    group: "Operations",
  },
  {
    id: "finance",
    label: "Finance",
    icon: CircleDollarSign,
    roles: ["admin"],
    group: "Platform",
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    roles: ["admin"],
    group: "Admin",
  },
];

const navigationDescriptions: Record<string, string> = {
  overview: "",
  "ai-effectiveness":
    "Modeled attribution, revenue impact, and ROI by AI action segment.",
  "ai-recommendations":
    "School-level AI recommendations and forecasted best outcomes across the portfolio.",
  "decision-support":
    "Scenario-based decision modeling for affordability and application risk.",
  "portfolio-behavioral-analytics":
    "Portfolio health, payment velocity, and churn risk across institutions.",
  schools: "School account health, onboarding movement, and operating context.",
  "task-management": "Queues, operational workload, and follow-up priorities.",
  support: "Support ticket visibility and real-time customer issue tracking.",
  finance: "Collections, payment health, and financial performance signals.",
  settings: "Internal user administration and workspace configuration.",
};

const KPI_TREND_WINDOW_DAYS = 30;
const overviewSections: Array<{
  id: OverviewSectionId;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: "summary",
    label: "Summary",
    description: "KPIs",
    icon: LayoutDashboard,
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Forecasts",
    icon: TrendingUp,
  },
  {
    id: "operations",
    label: "Operations",
    description: "Alerts",
    icon: ShieldAlert,
  },
  {
    id: "performance",
    label: "Performance",
    description: "Revenue",
    icon: CircleDollarSign,
  },
  {
    id: "data-health",
    label: "Data Health",
    description: "Coverage",
    icon: Briefcase,
  },
  {
    id: "all",
    label: "All Sections",
    description: "Everything",
    icon: Activity,
  },
];

const getMetricsData = ({
  totalSchoolsCount,
  onboardingMetrics,
  collectionActivity,
}: {
  totalSchoolsCount: number;
  onboardingMetrics: OnboardingMetrics;
  collectionActivity: CollectionActivityMetrics;
}) => [
  {
    title: "Total Schools",
    value: totalSchoolsCount.toLocaleString(),
    description: "Current workspace",
    icon: School,
    bgColor: "bg-blue-50",
    textColor: "text-blue-600",
  },
  {
    title: "Schools Onboarded",
    value: onboardingMetrics.completedCount.toString(),
    description: `${onboardingMetrics.completedWindowCount} completed in ${KPI_TREND_WINDOW_DAYS} days`,
    icon: School,
    bgColor: "bg-green-50",
    textColor: "text-green-600",
    trend: `${onboardingMetrics.completedTrend >= 0 ? "+" : ""}${onboardingMetrics.completedTrend}%`,
  },
  {
    title: "Schools in Pipeline",
    value: onboardingMetrics.pipelineCount.toString(),
    description: `${onboardingMetrics.inProgressCount} active • ${onboardingMetrics.stalledCount} stalled`,
    icon: Briefcase,
    bgColor: "bg-amber-50",
    textColor: "text-amber-600",
  },
  {
    title: "Collections This Month",
    value: collectionActivity.monthTotalLabel,
    description: `${collectionActivity.todayTotalLabel} today • ${collectionActivity.weekTotalLabel} week`,
    icon: DollarSign,
    bgColor: "bg-emerald-50",
    textColor: "text-emerald-600",
    trend: `${collectionActivity.monthTrend >= 0 ? "+" : ""}${collectionActivity.monthTrend}%`,
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [user] = useState<User | null>(() => {
    const storedUser = getStoredUser();

    if (!storedUser) {
      return null;
    }

    return {
      id: storedUser.id || storedUser.email,
      email: storedUser.email,
      role: storedUser.role || "sales",
    };
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("overview");
  const [activeOverviewSection, setActiveOverviewSection] =
    useState<OverviewSectionId>("summary");
  const [aiEffectivenessFilters, setAiEffectivenessFilters] =
    useState(createDefaultAiEffectivenessFilters);
  const [dashboardData, setDashboardData] = useState<DashboardDataResponse | null>(
    null
  );
  const [lastDashboardRefreshAt, setLastDashboardRefreshAt] = useState<number | null>(
    null
  );

  const schools = dashboardData?.schools || [];
  const billingLearners = dashboardData?.billingLearners || [];
  const paymentRecords = dashboardData?.payments || [];
  const paymentActivities = dashboardData?.paymentActivities || [];
  const supportTickets = dashboardData?.supportTickets || [];
  const supportTicketStats = dashboardData?.supportTicketStats || null;
  const supportTicketEvents = dashboardData?.supportTicketEvents || [];
  const headerNotifications = buildHeaderNotifications(supportTickets);

  const onboardingMetrics = buildOnboardingMetrics(schools);
  const collectionActivity = buildCollectionActivityMetrics(paymentRecords);
  const totalTrackedSchools = schools.length;
  const productAdoption = buildProductAdoptionMetrics({
    schools,
    billingLearners,
    payments: paymentRecords,
    paymentActivities,
    supportTickets,
    supportTicketEvents,
  });
  const customerSatisfaction = buildCustomerSatisfactionMetrics(
    supportTicketStats,
    supportTickets
  );
  const schoolProfiles = buildSchoolManagementProfiles({
    schools,
    billingLearners,
    payments: paymentRecords,
    supportTickets,
  });
  const taskManagementMetrics = buildTaskManagementMetrics({
    onboardingMetrics,
    payments: paymentRecords,
    supportTickets,
  });
  const financeMetrics = buildFinanceMetrics({
    schools,
    billingLearners,
    payments: paymentRecords,
    paymentActivities,
  });
  const aiEffectivenessDataset = buildAiEffectivenessDataset({
    schools,
    payments: paymentRecords,
    supportTickets,
    schoolProfiles,
    onboardingMetrics,
    filters: aiEffectivenessFilters,
  });
  const portfolioBehavioralAnalytics = buildPortfolioBehavioralAnalyticsDataset({
    schools,
    billingLearners,
    payments: paymentRecords,
    supportTickets,
  });
  const aiRecommendationsDataset = buildAiRecommendationsDataset({
    portfolioAnalytics: portfolioBehavioralAnalytics,
  });
  const decisionSupportCases = buildDecisionSupportCases({
    recentStudents: dashboardData?.students.recent || [],
    schools,
    payments: paymentRecords,
  });
  const aiForecastContext = dashboardData
    ? buildAiPortfolioForecastContext({
        schools,
        billingLearners,
        payments: paymentRecords,
        supportTickets,
        supportTicketStats,
        onboardingMetrics,
        collectionActivity,
      })
    : null;
  const suspendedSchoolCount = schools.filter(
    (school) => school.status === "suspended"
  ).length;
  const alerts = buildDashboardAlerts({
    payments: paymentRecords,
    collectionActivity,
    stalledSchoolCount: onboardingMetrics.stalledCount,
    stalledSchoolTimestamp: onboardingMetrics.stalledSchools[0]?.lastActivityAt,
    supportStats: supportTicketStats,
    supportTickets,
  });
  const attentionItems = buildAttentionItems({
    stalledSchoolCount: onboardingMetrics.stalledCount,
    pendingSchoolCount: onboardingMetrics.pipelineCount,
    overduePaymentCount: paymentRecords.filter(
      (payment) => payment.status === "overdue"
    ).length,
    pendingPaymentCount: paymentRecords.filter(
      (payment) => payment.status === "pending"
    ).length,
    supportStats: supportTicketStats,
    suspendedSchoolCount,
  });
  const recentStudents = (dashboardData?.students.recent || []).map(
    (student, index: number) => {
      const colors = [
        "bg-blue-100 text-blue-600",
        "bg-green-100 text-green-600",
        "bg-purple-100 text-purple-600",
      ];
      const initials = `${student.first_name?.charAt(0) || "S"}${
        student.surname?.charAt(0) || "S"
      }`.toUpperCase();
      const fullName = `${student.first_name || ""} ${student.surname || ""}`.trim();

      return {
        id: student.id,
        name: fullName || "Student",
        initials,
        timestamp: student.created_at
          ? new Date(student.created_at).toLocaleDateString()
          : "No date",
        color: colors[index % colors.length],
      };
    }
  );
  const systemStats = [
    {
      label: "Platform Users",
      value: String(dashboardData?.users.totalCount || 0),
      description: `${dashboardData?.users.trend.percentageChange || 0}% vs previous period`,
    },
    {
      label: "Billing Learners",
      value: String(billingLearners.length),
      description: "Live learner records linked to school billing",
    },
    {
      label: "Support Tickets",
      value: String(supportTickets.length),
      description: "Current desktop support ticket records",
    },
    {
      label: "Payment Records",
      value: String(paymentRecords.length),
      description: "Live desktop payment accounts in scope",
    },
  ];

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const liveDashboardData = await getDashboardData();
        setDashboardData(liveDashboardData);
        setLastDashboardRefreshAt(Date.now());
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      }
    };

    void fetchDashboardData();
    const refreshInterval = window.setInterval(() => {
      void fetchDashboardData();
    }, 60000);

    return () => {
      window.clearInterval(refreshInterval);
    };
  }, []);

  const handleLogout = async () => {
    await clearAuthSession();
    navigate("/login", { replace: true });
  };

  const currentNavLabel =
    navigationItems.find((item) => item.id === activeNav)?.label || "Dashboard";
  const currentNavDescription =
    navigationDescriptions[activeNav] || "";

  return (
    <div className="min-h-screen flex page-shell text-slate-900">
      {/* Desktop Sidebar */}
      <Sidebar
        navigationItems={navigationItems}
        activeNav={activeNav}
        onNavChange={setActiveNav}
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        userRole={user?.role}
      />

      {/* Mobile Sidebar */}
      <MobileSidebar
        navigationItems={navigationItems}
        activeNav={activeNav}
        onNavChange={setActiveNav}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        userRole={user?.role}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <Header
          title={currentNavLabel}
          subtitle={currentNavDescription}
          user={user}
          notifications={headerNotifications}
          onMenuClick={() => setMobileMenuOpen(true)}
          onNotificationNavigate={(target) => setActiveNav(target)}
          onLogout={() => {
            void handleLogout();
          }}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6 xl:px-8 xl:py-8">
          <div className="mx-auto max-w-[1480px]">
            {activeNav === "overview" && (
              <div className="space-y-8">
                <header className="surface-card p-6 md:p-8">
                  <div className="section-intro">
                    <div>
                      <span className="eyebrow-label">Executive Summary</span>
                      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 md:text-[2.1rem]">
                        Platform overview
                      </h1>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[24rem]">
                      <div className="surface-panel px-4 py-4">
                        <p className="eyebrow-label">Refresh</p>
                        <p className="mt-2 text-sm font-semibold text-slate-900">
                          Every 60 seconds
                        </p>
                      </div>
                      <div className="surface-panel px-4 py-4">
                        <p className="eyebrow-label">View</p>
                        <p className="mt-2 text-sm font-semibold text-slate-900">
                          Management view
                        </p>
                      </div>
                    </div>
                  </div>
                </header>

                <section className="surface-card p-5 md:p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <span className="eyebrow-label">Dashboard Sections</span>
                      <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                        Focus the overview
                      </h2>
                    </div>
                    <span className="surface-chip">
                      Viewing {overviewSections.find((section) => section.id === activeOverviewSection)?.label}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {overviewSections.map((section) => {
                      const Icon = section.icon;
                      const isActive = activeOverviewSection === section.id;

                      return (
                        <button
                          key={section.id}
                          type="button"
                          onClick={() => setActiveOverviewSection(section.id)}
                          className={`rounded-[22px] border px-4 py-4 text-left transition-all ${
                            isActive
                              ? "border-slate-900/80 bg-slate-950 text-white shadow-[0_22px_45px_-35px_rgba(15,23,42,0.7)]"
                              : "border-slate-200/80 bg-white/85 text-slate-900 hover:border-slate-300 hover:bg-white"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div
                              className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                                isActive
                                  ? "bg-white/10 text-white"
                                  : "bg-slate-100 text-slate-600"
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

                {(activeOverviewSection === "summary" ||
                  activeOverviewSection === "all") && (
                  <section className="space-y-4">
                    <div>
                      <span className="eyebrow-label">Key Metrics</span>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                        Platform snapshot
                      </h2>
                    </div>
                    <MetricsGrid
                      metrics={getMetricsData({
                        totalSchoolsCount: totalTrackedSchools,
                        onboardingMetrics,
                        collectionActivity,
                      })}
                    />
                  </section>
                )}

                {(activeOverviewSection === "analytics" ||
                  activeOverviewSection === "all") && (
                  <section className="space-y-6">
                    <div>
                      <span className="eyebrow-label">Analytics</span>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                        Portfolio trends and AI outlook
                      </h2>
                    </div>

                    <PortfolioAnalyticsSection
                      schools={schools}
                      billingLearners={billingLearners}
                      onboardingMetrics={onboardingMetrics}
                      collectionActivity={collectionActivity}
                      supportTicketStats={supportTicketStats}
                    />

                    <AiForecastPanel context={aiForecastContext} />
                  </section>
                )}

                {(activeOverviewSection === "operations" ||
                  activeOverviewSection === "all") && (
                  <section className="space-y-4">
                    <div>
                      <span className="eyebrow-label">Operations</span>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                        Service health and priorities
                      </h2>
                    </div>
                    <OperationalOverview
                      satisfaction={customerSatisfaction}
                      alerts={alerts}
                      attentionItems={attentionItems}
                      onNavigate={(target) => setActiveNav(target)}
                    />
                  </section>
                )}

                {(activeOverviewSection === "performance" ||
                  activeOverviewSection === "all") && (
                  <section className="space-y-4">
                    <div>
                      <span className="eyebrow-label">Performance</span>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                        Revenue and adoption context
                      </h2>
                    </div>
                    <ActivityCards
                      recentStudents={recentStudents}
                      collectionActivity={collectionActivity}
                      productAdoption={productAdoption}
                    />
                  </section>
                )}

                {(activeOverviewSection === "data-health" ||
                  activeOverviewSection === "all") && (
                  <section className="space-y-4">
                    <div>
                      <span className="eyebrow-label">Data Health</span>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                        Record coverage
                      </h2>
                    </div>
                    <SystemStats stats={systemStats} />
                  </section>
                )}
              </div>
            )}

            {activeNav === "schools" && (
              <SchoolManagementHub initialProfiles={schoolProfiles} />
            )}

            {activeNav === "ai-effectiveness" && (
              <AiEffectivenessHub
                filters={aiEffectivenessFilters}
                dataset={aiEffectivenessDataset}
                onFiltersChange={setAiEffectivenessFilters}
              />
            )}

            {activeNav === "ai-recommendations" && (
              <AiRecommendationsHub
                dataset={aiRecommendationsDataset}
                context={aiForecastContext}
              />
            )}

            {activeNav === "decision-support" && (
              <DecisionSupportHub
                cases={decisionSupportCases}
                onBackToDashboard={() => setActiveNav("overview")}
              />
            )}

            {activeNav === "portfolio-behavioral-analytics" && (
              <PortfolioBehavioralAnalyticsHub
                dataset={portfolioBehavioralAnalytics}
              />
            )}

            {activeNav === "task-management" && (
              <TaskManagementHub metrics={taskManagementMetrics} />
            )}

            {activeNav === "support" && (
              <SupportOverview
                ticketStats={supportTicketStats}
                tickets={supportTickets}
                userRole={user?.role}
              />
            )}

            {activeNav === "settings" && !user && (
              <div className="surface-card p-8 text-center">
                <p className="text-slate-600">Not authenticated</p>
              </div>
            )}

            {activeNav === "settings" && user?.role === "admin" && (
              <UserManagement />
            )}

            {activeNav === "settings" && user && user?.role !== "admin" && (
              <div className="surface-card p-8">
                <div className="text-center">
                  <p className="text-slate-600 mb-4">
                    Settings are only available for admin users.
                  </p>
                  <p className="text-xs text-slate-500">
                    Your role: {user?.role || "unknown"}
                  </p>
                </div>
              </div>
            )}

            {activeNav === "finance" && user?.role === "admin" && (
              <FinanceHub
                metrics={financeMetrics}
                refreshedAt={lastDashboardRefreshAt}
              />
            )}

            {activeNav === "finance" && user?.role !== "admin" && (
              <div className="surface-card p-8 text-center">
                <p className="text-slate-600">
                  Finance is only available for admin users.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
