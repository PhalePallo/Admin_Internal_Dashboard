interface RecentUser {
  id: string;
  name: string;
  initials: string;
  timestamp: string;
  color: string;
}

interface PaymentStatus {
  status: "Paid" | "Pending" | "Overdue";
  count: number;
  percentage: number;
  color: string;
}

interface TopSchool {
  name: string;
  userCount: number;
  color: string;
}

interface ActivityCardsProps {
  recentUsers: RecentUser[];
  paymentStatus: PaymentStatus[];
  topSchools: TopSchool[];
}

export default function ActivityCards({
  recentUsers,
  paymentStatus,
  topSchools,
}: ActivityCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
      {/* Recent Registrations */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          Recent Registrations
        </h2>
        <div className="space-y-3">
          {recentUsers.map((user, index) => (
            <div
              key={user.id}
              className={`flex items-center gap-3 ${
                index !== recentUsers.length - 1
                  ? "pb-3 border-b border-slate-100"
                  : ""
              }`}
            >
              <div
                className={`w-10 h-10 ${user.color} rounded-full flex items-center justify-center text-sm font-semibold`}
              >
                {user.initials}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500">{user.timestamp}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Status */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          Payment Status
        </h2>
        <div className="space-y-3">
          {paymentStatus.map((status, index) => (
            <div
              key={status.status}
              className={`flex items-center justify-between ${
                index !== paymentStatus.length - 1
                  ? "pb-3 border-b border-slate-100"
                  : ""
              }`}
            >
              <span className="text-sm text-slate-600">{status.status}</span>
              <div className="flex items-center gap-2">
                <div
                  className={`flex-1 h-2 rounded-full`}
                  style={{
                    width: `${status.percentage}px`,
                    backgroundColor: status.color,
                  }}
                />
                <span className="text-sm font-semibold text-slate-900 w-8 text-right">
                  {status.count}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Schools */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          Top Performing Schools
        </h2>
        <div className="space-y-3">
          {topSchools.map((school, index) => (
            <div
              key={school.name}
              className={`flex items-center justify-between ${
                index !== topSchools.length - 1
                  ? "pb-3 border-b border-slate-100"
                  : ""
              }`}
            >
              <p className="text-sm font-medium text-slate-900">
                {school.name}
              </p>
              <span
                className={`text-xs font-semibold ${school.color} px-2 py-1 rounded`}
              >
                {school.userCount} users
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
