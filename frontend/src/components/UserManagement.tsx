import { useState, useEffect } from "react";
import {
  Search,
  ToggleRight,
  AlertCircle,
  CheckCircle,
  Loader,
  Filter,
  User,
  X,
  ChevronDown,
  Mail,
  Ban,
  RotateCw,
} from "lucide-react";
import {
  getAllUsers,
  getPendingInvitations,
  updateUserStatus,
  inviteUser as inviteUserApi,
  cancelPendingInvitation as cancelPendingInvitationApi,
  resendPendingInvitation as resendPendingInvitationApi,
  ApiError,
} from "../utils/api";
import AddUserModal from "./AddUserModal";

interface User {
  email: string; // Primary key
  role: "admin" | "sales" | "ops";
  status: "active" | "inactive";
  created_at?: string | null;
}

interface PendingInvitation {
  id: string;
  email: string;
  role: "admin" | "sales" | "ops";
  invited_at: string | null;
  created_at: string;
  confirmation_sent_at?: string | null;
  has_profile: boolean;
}

const RESEND_COOLDOWN_MS = 5 * 60 * 1000;

interface UserManagementProps {
  initialUsers?: User[];
}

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
  const [users, setUsers] = useState<User[]>(initialUsers || []);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invitationError, setInvitationError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserRole, setNewUserRole] = useState<"admin" | "sales" | "ops">(
    "ops"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [addUserError, setAddUserError] = useState<string | null>(null);
  const [pendingInvitations, setPendingInvitations] = useState<PendingInvitation[]>(
    []
  );
  const [cancelingInvitationId, setCancelingInvitationId] = useState<string | null>(
    null
  );
  const [resendingInvitationId, setResendingInvitationId] = useState<string | null>(
    null
  );
  const [now, setNow] = useState(() => Date.now());

  const loadUsers = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getAllUsers();
      setUsers(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      console.error("Fetch users failed:", err);
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      setUsers([]);
      setError("Unable to load users right now. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const loadPendingInvitations = async () => {
    setInvitationsLoading(true);
    setInvitationError(null);

    try {
      console.log("Fetching pending invitations...");
      const response = await getPendingInvitations();
      console.log("Pending invitations response:", response);
      const invitations = Array.isArray(response?.data) ? response.data : [];
      console.log("Setting pending invitations:", invitations);
      setPendingInvitations(invitations);
    } catch (err) {
      console.error("Fetch pending invitations failed:", err);
      console.error("Error details:", {
        message: err instanceof Error ? err.message : "Unknown error",
        status: err instanceof ApiError ? err.status : "N/A"
      });
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      setPendingInvitations([]);
      setInvitationError(
        err instanceof Error
          ? err.message
          : "Unable to load pending invitations right now."
      );
    } finally {
      setInvitationsLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
    void loadPendingInvitations();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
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
      const response = await updateUserStatus(user.email, newStatus);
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

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!newUserEmail) {
      setAddUserError("Email is required.");
      return;
    }

    const normalizedEmail = newUserEmail.trim().toLowerCase();
    const existingPendingInvitation = pendingInvitations.find(
      (invitation) => invitation.email.trim().toLowerCase() === normalizedEmail
    );

    if (existingPendingInvitation) {
      setAddUserError(
        "An invitation is already pending for this email. Ask the user to check their inbox, or cancel the pending invite before sending another."
      );
      return;
    }

    setAddUserError(null);
    setIsSubmitting(true);
    try {
      const response = await inviteUserApi(normalizedEmail, newUserRole);
      setAddUserError(null);
      setShowAddModal(false);
      setNewUserEmail("");
      setNewUserRole("ops");
      await loadPendingInvitations();
      setSuccess(
        response.message ||
          "Invitation sent successfully. It now appears under Pending Invitations."
      );
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error("Invite user failed:", err);
      setAddUserError(
        err instanceof Error ? err.message : "Failed to send invitation"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenAddModal = () => {
    setAddUserError(null);
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    setAddUserError(null);
    setShowAddModal(false);
  };

  const handleCancelInvitation = async (invitation: PendingInvitation) => {
    const confirmed = window.confirm(
      `Cancel the pending invitation for ${invitation.email}?`
    );

    if (!confirmed) {
      return;
    }

    setInvitationError(null);
    setCancelingInvitationId(invitation.id);

    try {
      const response = await cancelPendingInvitationApi(invitation.id);
      setPendingInvitations((prev) =>
        prev.filter((pending) => pending.id !== invitation.id)
      );
      setSuccess(
        response.message || `Invitation cancelled for ${invitation.email}.`
      );
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error("Cancel invitation failed:", err);
      setInvitationError(
        err instanceof Error ? err.message : "Unable to cancel this invitation."
      );
    } finally {
      setCancelingInvitationId(null);
    }
  };

  const getInvitationLastSentAt = (invitation: PendingInvitation) =>
    invitation.confirmation_sent_at || invitation.invited_at || invitation.created_at;

  const getResendCooldownRemainingMs = (invitation: PendingInvitation) => {
    const lastSentAt = getInvitationLastSentAt(invitation);
    const lastSentTimestamp = new Date(lastSentAt).getTime();

    if (Number.isNaN(lastSentTimestamp)) {
      return 0;
    }

    return Math.max(0, lastSentTimestamp + RESEND_COOLDOWN_MS - now);
  };

  const formatCooldownLabel = (remainingMs: number) => {
    const totalMinutes = Math.ceil(remainingMs / 60000);
    if (totalMinutes <= 1) {
      return "Available in under a minute";
    }

    return `Available in ${totalMinutes} minutes`;
  };

  const handleResendInvitation = async (invitation: PendingInvitation) => {
    const cooldownRemaining = getResendCooldownRemainingMs(invitation);

    if (cooldownRemaining > 0) {
      setInvitationError(
        `This invite was sent recently. ${formatCooldownLabel(
          cooldownRemaining
        )} before resending.`
      );
      return;
    }

    setInvitationError(null);
    setResendingInvitationId(invitation.id);

    try {
      const response = await resendPendingInvitationApi(invitation.id);
      setPendingInvitations((prev) =>
        prev.map((pending) =>
          pending.id === invitation.id ? response.data ?? pending : pending
        )
      );
      setNow(Date.now());
      setSuccess(response.message || `Invitation resent to ${invitation.email}.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error("Resend invitation failed:", err);
      setInvitationError(
        err instanceof Error ? err.message : "Unable to resend this invitation."
      );
    } finally {
      setResendingInvitationId(null);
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
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              User Management
            </h2>
            <p className="text-gray-600 mt-1">
              Manage internal users and access roles
            </p>
          </div>
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <User size={18} />
            Invite User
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

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="border-b border-gray-100 px-6 py-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">
                  Pending Invitations
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Invitations waiting for recipients to accept and finish setting up their accounts.
                </p>
              </div>
              <span className="inline-flex w-fit items-center rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
                {pendingInvitations.length} pending
              </span>
            </div>
          </div>

          {invitationError && (
            <div className="border-b border-red-100 bg-red-50 px-6 py-4">
              <p className="text-sm font-medium text-red-700">{invitationError}</p>
            </div>
          )}

          {invitationsLoading ? (
            <div className="flex items-center justify-center p-10">
              <div className="flex flex-col items-center gap-3">
                <Loader className="animate-spin text-indigo-600" size={28} />
                <p className="text-sm text-gray-600">Loading invitations...</p>
              </div>
            </div>
          ) : pendingInvitations.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                <Mail className="text-gray-400" size={22} />
              </div>
              <h4 className="text-lg font-semibold text-gray-900">
                No pending invitations
              </h4>
              <p className="mt-2 text-sm text-gray-600">
                New invitations will appear here until the recipient completes setup.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {pendingInvitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="truncate text-base font-semibold text-gray-900">
                        {invitation.email}
                      </p>
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          roleColors[invitation.role]
                        }`}
                      >
                        {invitation.role.charAt(0).toUpperCase() +
                          invitation.role.slice(1)}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
                        Pending
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-gray-600">
                      Sent {formatDate(invitation.invited_at || invitation.created_at)}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Resend is available 5 minutes after the latest invite email.
                    </p>
                    {getResendCooldownRemainingMs(invitation) > 0 && (
                      <p className="mt-1 text-sm text-amber-700">
                        {formatCooldownLabel(getResendCooldownRemainingMs(invitation))}
                      </p>
                    )}
                    {invitation.has_profile && (
                      <p className="mt-1 text-sm text-amber-700">
                        This record is linked to an internal profile and cannot be cancelled automatically.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleResendInvitation(invitation)}
                      disabled={
                        resendingInvitationId === invitation.id ||
                        invitation.has_profile ||
                        getResendCooldownRemainingMs(invitation) > 0
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {resendingInvitationId === invitation.id ? (
                        <>
                          <Loader size={16} className="animate-spin" />
                          Resending...
                        </>
                      ) : (
                        <>
                          <RotateCw size={16} />
                          Resend Invite
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleCancelInvitation(invitation)}
                      disabled={
                        cancelingInvitationId === invitation.id || invitation.has_profile
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {cancelingInvitationId === invitation.id ? (
                        <>
                          <Loader size={16} className="animate-spin" />
                          Cancelling...
                        </>
                      ) : (
                        <>
                          <Ban size={16} />
                          Cancel Invite
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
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
        onClose={handleCloseAddModal}
        onSubmit={handleAddUser}
        email={newUserEmail}
        setEmail={setNewUserEmail}
        role={newUserRole}
        setRole={setNewUserRole}
        isSubmitting={isSubmitting}
        error={addUserError}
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
