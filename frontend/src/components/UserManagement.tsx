import { useState, useEffect } from "react";
import {
  Search,
  Edit2,
  Trash2,
  ToggleRight,
  AlertCircle,
  CheckCircle,
  Loader,
  MoreVertical,
  Filter,
  User,
  Check,
  X,
  ChevronDown,
} from "lucide-react";
import {
  getAllUsers,
  updateUserStatus,
  deleteUser as deleteUserApi,
  createUser as createUserApi,
} from "../utils/api";
import AddUserModal from "./AddUserModal";

interface User {
  email: string; // Primary key
  role: "admin" | "sales" | "ops";
  status: "active" | "inactive";
  created_at?: string | null;
}

interface UserManagementProps {
  initialUsers?: User[];
}

const defaultUsers: User[] = [
  {
    email: "admin@knit.com",
    role: "admin",
    status: "active",
    created_at: "2025-01-01",
  },
];

const roleColors: Record<User["role"], string> = {
  admin: "bg-purple-100 text-purple-800",
  sales: "bg-blue-100 text-blue-800",
  ops: "bg-emerald-100 text-emerald-800",
};

const statusColors: Record<User["status"], string> = {
  active: "bg-green-100 text-green-800",
  inactive: "bg-gray-100 text-gray-800",
};

export default function UserManagement({ initialUsers }: UserManagementProps) {
  const [users, setUsers] = useState<User[]>(initialUsers || defaultUsers);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | number | null>(
    null
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"admin" | "sales" | "ops">(
    "ops"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await getAllUsers();
        console.log("RAW API RESPONSE:", response);
        console.log("API data property:", response?.data);

        const apiUsers = Array.isArray(response?.data) ? response.data : [];
        console.log("Parsed apiUsers:", apiUsers);

        if (apiUsers.length > 0) {
          console.log("Setting users from API:", apiUsers);
          setUsers(apiUsers);
        } else {
          console.warn("No users from API, keeping defaults");
        }
      } catch (err) {
        console.error("Fetch users failed:", err);
        setError("Failed to fetch users. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const filteredUsers = users.filter((user) => {
    const matchesSearch = user.email
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === "all" || user.role === filterRole;
    const matchesStatus =
      filterStatus === "all" || user.status === filterStatus;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const toggleUserStatus = async (userId: string | number) => {
    const user = users.find((u) => u.email === String(userId));
    if (!user) return;

    const newStatus = user.status === "active" ? "inactive" : "active";

    try {
      // Use email as the identifier since it's the primary key
      console.log(
        `[Status Toggle] Updating user ${user.email} to ${newStatus}`
      );
      const response = await updateUserStatus(user.email, newStatus);
      console.log(`[Status Toggle] Response:`, response);
      setUsers((prev) =>
        prev.map((u) =>
          u.email === user.email
            ? { ...u, status: response?.data?.status ?? newStatus }
            : u
        )
      );
      const message = `${user.email}'s status updated to ${newStatus}`;
      if (newStatus === "active") {
        setSuccess(message);
        setTimeout(() => setSuccess(null), 2000);
      } else {
        setError(message);
        setTimeout(() => setError(null), 2000);
      }
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to update user status";
      console.error("Toggle status failed:", err);
      setError(errorMsg);
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleDeleteUser = async (userId: string | number) => {
    try {
      const user = users.find((u) => u.email === String(userId));
      if (!user) return;
      // Use email as the identifier since it's the primary key
      await deleteUserApi(user.email);
      setUsers((prev) => prev.filter((u) => u.email !== user.email));
      setDeleteConfirm(null);
    } catch (err) {
      console.error("Delete user failed:", err);
      setError("Failed to delete user");
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!newUserEmail || !newUserPassword) {
      setError("Email and password are required");
      setTimeout(() => setError(null), 3000);
      return;
    }

    if (newUserPassword.length < 6) {
      setError("Password must be at least 6 characters");
      setTimeout(() => setError(null), 3000);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await createUserApi(
        newUserEmail,
        newUserPassword,
        newUserRole
      );

      // Add the new user to the list
      const newUser: User = {
        email: response.data.email,
        role: response.data.role,
        status: response.data.status,
        created_at: response.data.created_at,
      };

      setUsers((prev) => [newUser, ...prev]);
      setShowAddModal(false);
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserRole("ops");
      setError("User created successfully!");
      setTimeout(() => setError(null), 3000);
    } catch (err) {
      console.error("Create user failed:", err);
      setError(err instanceof Error ? err.message : "Failed to create user");
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date?: string | null) => {
    if (!date) return "—";
    const d = new Date(date);
    return isNaN(d.getTime())
      ? "—"
      : d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              User Management
            </h2>
            <p className="text-gray-600 mt-1">
              Manage team members and permissions
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <User size={18} />
            Add User
          </button>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 rounded-r-lg p-4 animate-fadeIn">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="text-red-500 flex-shrink-0 mt-0.5"
                size={20}
              />
              <div className="flex-1">
                <p className="text-red-800 font-medium">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-500 hover:text-red-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 rounded-r-lg p-4 animate-fadeIn">
            <div className="flex items-start gap-3">
              <CheckCircle
                className="text-green-500 flex-shrink-0 mt-0.5"
                size={20}
              />
              <div className="flex-1">
                <p className="text-green-800 font-medium">{success}</p>
              </div>
              <button
                onClick={() => setSuccess(null)}
                className="text-green-500 hover:text-green-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}

        {/* CONTROLS CARD */}
        <div className="bg-white rounded-2xl shadow-sm border p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* SEARCH */}
            <div className="flex-1 relative">
              <Search
                className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                placeholder="Search by email address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* FILTERS */}
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <select
                  className="appearance-none pl-4 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="sales">Sales</option>
                  <option value="ops">Operations</option>
                </select>
                <ChevronDown
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"
                  size={20}
                />
              </div>

              <div className="relative">
                <select
                  className="appearance-none pl-4 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <Filter
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"
                  size={18}
                />
              </div>
            </div>
          </div>
        </div>

        {/* TABLE CARD */}
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <div className="flex flex-col items-center gap-4">
                <Loader className="animate-spin text-indigo-600" size={32} />
                <p className="text-gray-600">Loading users...</p>
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="border-b">
                      <th className="text-left p-6 font-semibold text-gray-700">
                        User
                      </th>
                      <th className="text-left p-6 font-semibold text-gray-700">
                        Role
                      </th>
                      <th className="text-left p-6 font-semibold text-gray-700">
                        Status
                      </th>
                      <th className="text-left p-6 font-semibold text-gray-700">
                        Joined
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredUsers.map((user) => (
                      <tr
                        key={user.email}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="p-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                              <span className="font-semibold text-indigo-600">
                                {user.email.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-6">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                              roleColors[user.role]
                            }`}
                          >
                            {user.role.charAt(0).toUpperCase() +
                              user.role.slice(1)}
                          </span>
                        </td>
                        <td className="p-6">
                          <div className="flex items-center gap-3">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                                statusColors[user.status]
                              }`}
                            >
                              {user.status === "active" ? (
                                <>
                                  <div className="w-2 h-2 rounded-full bg-green-500 mr-2"></div>
                                  Active
                                </>
                              ) : (
                                <>
                                  <div className="w-2 h-2 rounded-full bg-gray-400 mr-2"></div>
                                  Inactive
                                </>
                              )}
                            </span>
                            <button
                              onClick={() => toggleUserStatus(user.email)}
                              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Toggle Status"
                            >
                              <ToggleRight
                                size={28}
                                className={
                                  user.status === "active"
                                    ? "text-green-600"
                                    : "text-gray-400"
                                }
                              />
                            </button>
                          </div>
                        </td>
                        <td className="p-6 text-gray-600">
                          {formatDate(user.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* EMPTY STATE */}
              {filteredUsers.length === 0 && (
                <div className="text-center py-16">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                    <User className="text-gray-400" size={24} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No users found
                  </h3>
                  <p className="text-gray-600 max-w-sm mx-auto">
                    {searchTerm ||
                    filterRole !== "all" ||
                    filterStatus !== "all"
                      ? "Try adjusting your search or filters"
                      : "No users in the system yet"}
                  </p>
                </div>
              )}

              {/* SUMMARY FOOTER */}
              <div className="border-t bg-gray-50 px-6 py-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-sm text-gray-600">
                  <p>
                    Showing{" "}
                    <span className="font-semibold">
                      {filteredUsers.length}
                    </span>{" "}
                    of <span className="font-semibold">{users.length}</span>{" "}
                    users
                  </p>
                  {searchTerm && (
                    <button
                      onClick={() => {
                        setSearchTerm("");
                        setFilterRole("all");
                        setFilterStatus("all");
                      }}
                      className="text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ADD USER MODAL */}
      <AddUserModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddUser}
        email={newUserEmail}
        setEmail={setNewUserEmail}
        password={newUserPassword}
        setPassword={setNewUserPassword}
        role={newUserRole}
        setRole={setNewUserRole}
        isSubmitting={isSubmitting}
      />

      {/* Add CSS animation */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
    </div>
  );
}
