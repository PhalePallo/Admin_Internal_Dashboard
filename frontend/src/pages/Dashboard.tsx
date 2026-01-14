import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  School,
  Briefcase,
  BarChart3,
  Headphones,
  CircleDollarSign,
  Settings,
  Users,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import MobileSidebar from "../components/MobileSidebar";
import Header from "../components/Header";
import MetricsGrid from "../components/MetricsGrid";
import ActivityCards from "../components/ActivityCards";
import SystemStats from "../components/SystemStats";
import UserManagement from "../components/UserManagement";
import PaymentManagement from "../components/PaymentManagement";
import {
  getAllUsers,
  getUserTrend,
  getAllSchools,
  getPaymentStatistics,
  getSchoolTrend,
  getPaymentTrend,
  getRecentStudents,
  getTopSchools,
  getApplicationStats,
} from "../utils/api";

interface User {
  id: string;
  email: string;
  role: "admin" | "sales" | "ops";
}

const navigationItems = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    roles: ["admin", "sales", "ops"],
  },
  { id: "schools", label: "Schools", icon: School, roles: ["admin", "sales"] },
  {
    id: "sales-crm",
    label: "Sales CRM",
    icon: Briefcase,
    roles: ["admin", "sales"],
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: BarChart3,
    roles: ["admin", "ops"],
  },
  {
    id: "support",
    label: "Support",
    icon: Headphones,
    roles: ["admin", "sales", "ops"],
  },
  { id: "finance", label: "Finance", icon: CircleDollarSign, roles: ["admin"] },
  { id: "settings", label: "Settings", icon: Settings, roles: ["admin"] },
];

const getMetricsData = (
  totalUsersCount: number,
  userTrend: number,
  totalSchools: number,
  schoolsTrend: number,
  totalPaymentsAmount: number,
  paymentsTrend: number
) => [
  {
    title: "Total Users",
    value: totalUsersCount.toLocaleString(),
    description: "Active users in the system",
    icon: Users,
    bgColor: "bg-blue-50",
    textColor: "text-blue-600",
    trend: `${userTrend >= 0 ? "+" : ""}${userTrend}%`,
  },
  {
    title: "Total Schools",
    value: totalSchools.toString(),
    description: "Active schools/clients",
    icon: School,
    bgColor: "bg-green-50",
    textColor: "text-green-600",
    trend: `${schoolsTrend >= 0 ? "+" : ""}${schoolsTrend}%`,
  },
  {
    title: "Payments Received",
    value: `R${totalPaymentsAmount.toLocaleString()}`,
    description: "This month",
    icon: DollarSign,
    bgColor: "bg-emerald-50",
    textColor: "text-emerald-600",
    trend: `${paymentsTrend >= 0 ? "+" : ""}${paymentsTrend}%`,
  },
  {
    title: "Pending Actions",
    value: "12",
    description: "Require your attention",
    icon: AlertCircle,
    bgColor: "bg-amber-100",
    textColor: "text-amber-600",
    isAlert: true,
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("overview");
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [userTrend, setUserTrend] = useState(0);
  const [totalSchools, setTotalSchools] = useState(0);
  const [schoolsTrend, setSchoolsTrend] = useState(0);
  const [totalPaymentsAmount, setTotalPaymentsAmount] = useState(0);
  const [paymentsTrend, setPaymentsTrend] = useState(0);
  const [paymentStatusData, setPaymentStatusData] = useState<
    Array<{
      status: "Paid" | "Pending" | "Overdue";
      count: number;
      percentage: number;
      color: string;
    }>
  >([
    { status: "Paid", count: 0, percentage: 0, color: "#22c55e" },
    { status: "Pending", count: 0, percentage: 0, color: "#eab308" },
    { status: "Overdue", count: 0, percentage: 0, color: "#ef4444" },
  ]);
  const [recentUsers, setRecentUsers] = useState<
    Array<{
      id: string;
      name: string;
      initials: string;
      timestamp: string;
      color: string;
    }>
  >([]);
  const [topSchools, setTopSchools] = useState<
    Array<{ name: string; userCount: number; color: string }>
  >([]);
  const [systemStats, setSystemStats] = useState<
    Array<{ label: string; value: string; description: string }>
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      const parsedUser = JSON.parse(userData);
      if (!parsedUser.role) parsedUser.role = "sales";
      setUser(parsedUser);
    }
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [
          usersResponse,
          userTrendData,
          schoolsResponse,
          paymentsData,
          schoolTrendData,
          paymentTrendData,
          recentStudentsData,
          topSchoolsData,
          appStats,
        ] = await Promise.all([
          getAllUsers(),
          getUserTrend(),
          getAllSchools(),
          getPaymentStatistics(),
          getSchoolTrend(),
          getPaymentTrend(),
          getRecentStudents(),
          getTopSchools(),
          getApplicationStats(),
        ]);
        setTotalUsersCount(usersResponse.count || 0);
        setUserTrend(userTrendData.percentageChange || 0);
        setTotalSchools(schoolsResponse.count || 0);
        setSchoolsTrend(schoolTrendData.percentageChange || 0);
        setTotalPaymentsAmount(paymentsData.total_amount_paid || 0);
        setPaymentsTrend(paymentTrendData.percentageChange || 0);

        // Calculate payment status data from statistics
        const totalPayments =
          (paymentsData.up_to_date_count || 0) +
          (paymentsData.pending_count || 0) +
          (paymentsData.overdue_count || 0);
        const paidPercentage =
          totalPayments > 0
            ? Math.round(
                ((paymentsData.up_to_date_count || 0) / totalPayments) * 100
              )
            : 0;
        const pendingPercentage =
          totalPayments > 0
            ? Math.round(
                ((paymentsData.pending_count || 0) / totalPayments) * 100
              )
            : 0;
        const overduePercentage =
          totalPayments > 0
            ? Math.round(
                ((paymentsData.overdue_count || 0) / totalPayments) * 100
              )
            : 0;

        setPaymentStatusData([
          {
            status: "Paid",
            count: paymentsData.up_to_date_count || 0,
            percentage: paidPercentage,
            color: "#22c55e",
          },
          {
            status: "Pending",
            count: paymentsData.pending_count || 0,
            percentage: pendingPercentage,
            color: "#eab308",
          },
          {
            status: "Overdue",
            count: paymentsData.overdue_count || 0,
            percentage: overduePercentage,
            color: "#ef4444",
          },
        ]);

        // Format recent students data
        const formattedRecentUsers = (recentStudentsData || []).map(
          (student: any, index: number) => {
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
        setRecentUsers(formattedRecentUsers);

        // Format top schools (grades) data
        const formattedTopSchools = (topSchoolsData || []).map(
          (school: any, index: number) => {
            const colors = [
              "text-blue-600 bg-blue-50",
              "text-green-600 bg-green-50",
              "text-purple-600 bg-purple-50",
            ];
            return {
              name: `Grade ${school.grade}`,
              userCount: school.count,
              color: colors[index % colors.length],
            };
          }
        );
        setTopSchools(formattedTopSchools);

        // Format system stats
        const stats = [
          {
            label: "Total Applications",
            value: (appStats?.total_applications || 0).toString(),
            description: "Submitted and in progress",
          },
          {
            label: "Total Students",
            value: (appStats?.total_students || 0).toString(),
            description: "Enrolled in system",
          },
          {
            label: "Completed",
            value: (appStats?.completed_count || 0).toString(),
            description: "Applications processed",
          },
        ];
        setSystemStats(stats);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
        setTotalUsersCount(0);
        setUserTrend(0);
        setTotalSchools(0);
        setSchoolsTrend(0);
        setTotalPaymentsAmount(0);
        setPaymentsTrend(0);
        setPaymentStatusData([
          { status: "Paid", count: 0, percentage: 0, color: "#22c55e" },
          { status: "Pending", count: 0, percentage: 0, color: "#eab308" },
          { status: "Overdue", count: 0, percentage: 0, color: "#ef4444" },
        ]);
        setRecentUsers([]);
        setTopSchools([]);
        setSystemStats([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const currentNavLabel =
    navigationItems.find((item) => item.id === activeNav)?.label || "Dashboard";

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] font-sans text-slate-900">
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
          user={user}
          onMenuClick={() => setMobileMenuOpen(true)}
          onLogout={handleLogout}
        />

        {/* Main Content */}
        <main className="p-4 overflow-y-auto flex-1">
          <div className="max-w-5xl mx-auto">
            {activeNav === "overview" && (
              <>
                {/* Welcome Section */}
                <header className="mb-8">
                  <h1 className="text-3xl font-bold text-slate-900 mb-2">
                    Welcome back!
                  </h1>
                  <p className="text-slate-500">
                    Here's what's happening with your dashboard today.
                  </p>
                </header>

                {/* Key Metrics */}
                <MetricsGrid
                  metrics={getMetricsData(
                    totalUsersCount,
                    userTrend,
                    totalSchools,
                    schoolsTrend,
                    totalPaymentsAmount,
                    paymentsTrend
                  )}
                />

                {/* Activity Cards */}
                <ActivityCards
                  recentUsers={recentUsers}
                  paymentStatus={paymentStatusData}
                  topSchools={topSchools}
                />

                {/* System Stats */}
                <SystemStats stats={systemStats} />
              </>
            )}

            {activeNav === "settings" && !user && (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center">
                <p className="text-slate-600">Not authenticated</p>
              </div>
            )}

            {activeNav === "settings" && user?.role === "admin" && (
              <UserManagement />
            )}

            {activeNav === "settings" && user && user?.role !== "admin" && (
              <div className="bg-white p-8 rounded-2xl border border-slate-200">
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
              <PaymentManagement />
            )}

            {activeNav === "finance" && user?.role !== "admin" && (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center">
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
