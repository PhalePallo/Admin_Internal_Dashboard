import { useState } from "react";
import { Search, Eye, Download, AlertCircle } from "lucide-react";

interface Payment {
  id: string;
  date: string;
  amount: number;
  status: "completed" | "pending" | "failed";
  payer: string;
  description: string;
  reference: string;
}

interface PaymentManagementProps {
  initialPayments?: Payment[];
}

const defaultPayments: Payment[] = [
  {
    id: "PAY001",
    date: "2025-01-08",
    amount: 5200,
    status: "completed",
    payer: "Lincoln High School",
    description: "Monthly subscription fee",
    reference: "INV-2025-001",
  },
  {
    id: "PAY002",
    date: "2025-01-07",
    amount: 3800,
    status: "completed",
    payer: "Central Academy",
    description: "Quarterly payment",
    reference: "INV-2025-002",
  },
  {
    id: "PAY003",
    date: "2025-01-06",
    amount: 2500,
    status: "pending",
    payer: "Riverside Prep",
    description: "Monthly subscription fee",
    reference: "INV-2025-003",
  },
  {
    id: "PAY004",
    date: "2025-01-05",
    amount: 4200,
    status: "completed",
    payer: "St. Johns School",
    description: "Annual license renewal",
    reference: "INV-2025-004",
  },
  {
    id: "PAY005",
    date: "2025-01-04",
    amount: 1500,
    status: "failed",
    payer: "Oak Valley High",
    description: "Monthly subscription fee",
    reference: "INV-2025-005",
  },
  {
    id: "PAY006",
    date: "2025-01-03",
    amount: 6100,
    status: "completed",
    payer: "Maple Creek School",
    description: "Quarterly payment",
    reference: "INV-2025-006",
  },
  {
    id: "PAY007",
    date: "2025-01-02",
    amount: 2800,
    status: "pending",
    payer: "Davis International",
    description: "Monthly subscription fee",
    reference: "INV-2025-007",
  },
  {
    id: "PAY008",
    date: "2025-01-01",
    amount: 3300,
    status: "failed",
    payer: "Heritage School",
    description: "Annual subscription",
    reference: "INV-2025-008",
  },
];

export default function PaymentManagement({
  initialPayments = defaultPayments,
}: PaymentManagementProps) {
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  // Filter payments based on search and filters
  const filteredPayments = payments.filter((payment) => {
    const matchesSearch =
      payment.payer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.reference.toLowerCase().includes(searchTerm.toLowerCase());

    const paymentDate = new Date(payment.date);
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    const matchesDateRange =
      (!start || paymentDate >= start) && (!end || paymentDate <= end);

    const matchesStatus =
      filterStatus === "all" || payment.status === filterStatus;

    return matchesSearch && matchesDateRange && matchesStatus;
  });

  // Calculate statistics
  const totalAmount = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const completedAmount = filteredPayments
    .filter((p) => p.status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);
  const failedCount = filteredPayments.filter(
    (p) => p.status === "failed"
  ).length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "failed":
        return "bg-red-100 text-red-700";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const getStatusIcon = (status: string) => {
    return status === "failed" ? "⚠️" : "✓";
  };

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-1 md:mb-2">
          Payment Management
        </h2>
        <p className="text-sm md:text-base text-slate-500">
          Track all payments processed through Knit
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-sm text-slate-600 font-medium">Total Amount</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            R{totalAmount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {filteredPayments.length} transactions
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-sm text-slate-600 font-medium">Completed</p>
          <p className="text-3xl font-bold text-green-600 mt-2">
            R{completedAmount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {filteredPayments.filter((p) => p.status === "completed").length}{" "}
            successful
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-red-200 bg-red-50 shadow-sm">
          <p className="text-sm text-red-700 font-medium">Failed Payments</p>
          <p className="text-3xl font-bold text-red-600 mt-2">{failedCount}</p>
          <p className="text-xs text-red-600 mt-2">Require attention</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400"
              size={20}
            />
            <input
              type="text"
              placeholder="Search by payer or reference..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Date Range and Status Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Filter by Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                  Payer
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                  Reference
                </th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-slate-700">
                  Amount
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-slate-700">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPayments.length > 0 ? (
                filteredPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      payment.status === "failed" ? "bg-red-50" : ""
                    }`}
                  >
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-900">
                        {new Date(payment.date).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-900">{payment.payer}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-mono text-slate-600">
                        {payment.reference}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="text-sm font-semibold text-slate-900">
                        R{payment.amount.toLocaleString()}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                          payment.status
                        )}`}
                      >
                        {payment.status === "failed" && (
                          <AlertCircle size={14} />
                        )}
                        {payment.status.charAt(0).toUpperCase() +
                          payment.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedPayment(payment)}
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="View details"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Download receipt"
                        >
                          <Download size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center">
                    <p className="text-slate-500">No payments found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Summary */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200">
          <p className="text-sm text-slate-600">
            Showing{" "}
            <span className="font-semibold">{filteredPayments.length}</span> of{" "}
            <span className="font-semibold">{payments.length}</span> payments
          </p>
        </div>
      </div>

      {/* Payment Details Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                Payment Details
              </h3>
              <button
                onClick={() => setSelectedPayment(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Payment ID:</span>
                <span className="text-sm font-semibold text-slate-900">
                  {selectedPayment.id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Reference:</span>
                <span className="text-sm font-mono text-slate-900">
                  {selectedPayment.reference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Date:</span>
                <span className="text-sm text-slate-900">
                  {new Date(selectedPayment.date).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Payer:</span>
                <span className="text-sm text-slate-900">
                  {selectedPayment.payer}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Description:</span>
                <span className="text-sm text-slate-900">
                  {selectedPayment.description}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-3">
                <div className="flex justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    Amount:
                  </span>
                  <span className="text-lg font-bold text-slate-900">
                    R{selectedPayment.amount.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Status:</span>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                    selectedPayment.status
                  )}`}
                >
                  {selectedPayment.status.charAt(0).toUpperCase() +
                    selectedPayment.status.slice(1)}
                </span>
              </div>
            </div>

            <button
              onClick={() => setSelectedPayment(null)}
              className="w-full mt-6 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
