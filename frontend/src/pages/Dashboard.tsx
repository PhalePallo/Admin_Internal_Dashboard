import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  School,
  Briefcase,
  Headphones,
  CircleDollarSign,
  Settings,
  Building2,
  DollarSign,
  ListTodo,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import MobileSidebar from "../components/MobileSidebar";
import Header from "../components/Header";
import MetricsGrid from "../components/MetricsGrid";
import ActivityCards from "../components/ActivityCards";
import SystemStats from "../components/SystemStats";
import OperationalOverview from "../components/OperationalOverview";
import SchoolManagementHub from "../components/SchoolManagementHub";
import TaskManagementHub from "../components/TaskManagementHub";
import SupportOverview from "../components/SupportOverview";
import UserManagement from "../components/UserManagement";
import FinanceHub from "../components/FinanceHub";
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

interface User {
  id: string;
  email: string;
  role: "admin" | "sales" | "ops";
}

const navigationItems = [
  {
    id: "overview",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "sales", "ops"],
    group: "Executive",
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
  overview: "Executive summary of growth, revenue, service health, and risk.",
  schools: "School account health, onboarding movement, and operating context.",
  "task-management": "Queues, operational workload, and follow-up priorities.",
  support: "Support ticket visibility and real-time customer issue tracking.",
  finance: "Collections, payment health, and financial performance signals.",
  settings: "Internal user administration and workspace configuration.",
};

const KPI_TREND_WINDOW_DAYS = 30;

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
    description: "School accounts from the current desktop Supabase workspace",
    icon: School,
    bgColor: "bg-blue-50",
    textColor: "text-blue-600",
  },
  {
    title: "Schools Onboarded",
    value: onboardingMetrics.completedCount.toString(),
    description: `${onboardingMetrics.completedWindowCount} moved beyond trial in the last ${KPI_TREND_WINDOW_DAYS} days`,
    icon: School,
    bgColor: "bg-green-50",
    textColor: "text-green-600",
    trend: `${onboardingMetrics.completedTrend >= 0 ? "+" : ""}${onboardingMetrics.completedTrend}%`,
  },
  {
    title: "Schools in Pipeline",
    value: onboardingMetrics.pipelineCount.toString(),
    description: `${onboardingMetrics.inProgressCount} active trial schools • ${onboardingMetrics.stalledCount} stalled beyond 14 days`,
    icon: Briefcase,
    bgColor: "bg-amber-50",
    textColor: "text-amber-600",
  },
  {
    title: "Collections This Month",
    value: collectionActivity.monthTotalLabel,
    description: `Based on successful payments • ${collectionActivity.todayTotalLabel} today • ${collectionActivity.weekTotalLabel} last 7 days`,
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
  const [dashboardData, setDashboardData] = useState<DashboardDataResponse | null>(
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

      return {
        id: student.id,
        name: `${student.first_name} ${student.surname}`,
        initials,
        timestamp: new Date(student.created_at).toLocaleDateString(),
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
    navigationDescriptions[activeNav] ||
    "Leadership-level visibility across the platform.";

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
                      <p className="mt-3 section-copy md:text-[15px]">
                        Growth, revenue, adoption, and operational priorities in
                        one consolidated management view.
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[24rem]">
                      <div className="surface-panel px-4 py-4">
                        <p className="eyebrow-label">Refresh cadence</p>
                        <p className="mt-2 text-sm font-semibold text-slate-900">
                          Every 60 seconds
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Payments, support, and school summaries stay current.
                        </p>
                      </div>
                      <div className="surface-panel px-4 py-4">
                        <p className="eyebrow-label">Focus</p>
                        <p className="mt-2 text-sm font-semibold text-slate-900">
                          Management view
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          High-level summaries first, workflows second.
                        </p>
                      </div>
                    </div>
                  </div>
                </header>

                <section className="space-y-4">
                  <div>
                    <span className="eyebrow-label">Key Metrics</span>
                    <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                      Platform snapshot
                    </h2>
                    <p className="mt-2 section-copy">
                      School growth, onboarding movement, and collections at a
                      glance.
                    </p>
                  </div>
                  <MetricsGrid
                    metrics={getMetricsData({
                      totalSchoolsCount: totalTrackedSchools,
                      onboardingMetrics,
                      collectionActivity,
                    })}
                  />
                </section>

                <section className="space-y-4">
                  <div>
                    <span className="eyebrow-label">Operations</span>
                    <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                      Service health and priorities
                    </h2>
                    <p className="mt-2 section-copy">
                      Customer experience, current alerts, and the highest-value
                      actions for today.
                    </p>
                  </div>
                  <OperationalOverview
                    satisfaction={customerSatisfaction}
                    alerts={alerts}
                    attentionItems={attentionItems}
                    onNavigate={(target) => setActiveNav(target)}
                  />
                </section>

                <section className="space-y-4">
                  <div>
                    <span className="eyebrow-label">Performance</span>
                    <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                      Revenue and adoption context
                    </h2>
                    <p className="mt-2 section-copy">
                      Financial activity and product usage context in a focused
                      summary.
                    </p>
                  </div>
                  <ActivityCards
                    recentStudents={recentStudents}
                    collectionActivity={collectionActivity}
                    productAdoption={productAdoption}
                  />
                </section>

                <section className="space-y-4">
                  <div>
                    <span className="eyebrow-label">Data Health</span>
                    <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                      Record coverage
                    </h2>
                    <p className="mt-2 section-copy">
                      Live record totals to help validate current dashboard
                      coverage at a glance.
                    </p>
                  </div>
                  <SystemStats stats={systemStats} />
                </section>
              </div>
            )}

            {activeNav === "schools" && (
              <SchoolManagementHub initialProfiles={schoolProfiles} />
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
              <FinanceHub metrics={financeMetrics} />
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
