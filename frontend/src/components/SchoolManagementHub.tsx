import { useEffect, useState } from "react";
import {
  getAllBillingLearners,
  getAllPayments,
  getAllSchools,
  getAllSupportTickets,
} from "../utils/api";
import {
  buildSchoolManagementProfiles,
  type SchoolManagementProfile,
} from "../utils/managementHubs";

interface SchoolManagementHubProps {
  initialProfiles: SchoolManagementProfile[];
}

const statusTone = {
  active: "bg-emerald-50 text-emerald-700",
  trial: "bg-amber-50 text-amber-700",
  suspended: "bg-rose-50 text-rose-700",
} as const;

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString() : "Not available";

async function fetchSchoolProfiles() {
  const [schoolsResponse, learnersResponse, paymentsResponse, ticketsResponse] =
    await Promise.all([
      getAllSchools(),
      getAllBillingLearners(),
      getAllPayments(),
      getAllSupportTickets(),
    ]);

  return buildSchoolManagementProfiles({
    schools: schoolsResponse.data || [],
    billingLearners: learnersResponse.data || [],
    payments: paymentsResponse.data || [],
    supportTickets: ticketsResponse.data || [],
  });
}

export default function SchoolManagementHub({
  initialProfiles,
}: SchoolManagementHubProps) {
  const [profiles, setProfiles] = useState<SchoolManagementProfile[]>(initialProfiles);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setProfiles(initialProfiles);
  }, [initialProfiles]);

  useEffect(() => {
    let isActive = true;

    const refreshProfiles = async () => {
      setIsRefreshing(true);
      setLoadError(null);

      try {
        const nextProfiles = await fetchSchoolProfiles();

        if (!isActive) {
          return;
        }

        setProfiles(nextProfiles);
      } catch (error) {
        if (!isActive) {
          return;
        }

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to refresh school records right now."
        );
      } finally {
        if (isActive) {
          setIsRefreshing(false);
        }
      }
    };

    void refreshProfiles();
    const refreshInterval = window.setInterval(() => {
      void refreshProfiles();
    }, 60000);

    return () => {
      isActive = false;
      window.clearInterval(refreshInterval);
    };
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setLoadError(null);

    try {
      const nextProfiles = await fetchSchoolProfiles();
      setProfiles(nextProfiles);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to refresh school records right now."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const trialSchoolCount = profiles.filter((profile) => profile.status === "trial").length;
  const schoolsWithSupport = profiles.filter(
    (profile) => profile.openSupportCount > 0
  ).length;
  const schoolsWithOutstandingBalances = profiles.filter(
    (profile) => profile.outstandingBalance > 0
  ).length;

  return (
    <div className="space-y-6">
      <div className="surface-card p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <span className="eyebrow-label">Schools</span>
            <h2 className="text-2xl font-bold text-slate-900">
              School Management Hub
            </h2>
            <p className="mt-1 text-slate-500">
              Live school, learner, payment, and recent support ticket data from
              Supabase.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isRefreshing ? <span className="surface-chip">Refreshing</span> : null}
            <button
              type="button"
              onClick={() => {
                void handleRefresh();
              }}
              disabled={isRefreshing}
              className="rounded-full border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="surface-panel p-4">
            <p className="text-sm text-slate-500">Total schools</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {profiles.length}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-100/80 bg-emerald-50/80 p-4">
            <p className="text-sm text-slate-500">Active schools</p>
            <p className="mt-2 text-3xl font-bold text-emerald-700">
              {profiles.filter((profile) => profile.status === "active").length}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-100/80 bg-amber-50/80 p-4">
            <p className="text-sm text-slate-500">Trial schools</p>
            <p className="mt-2 text-3xl font-bold text-amber-700">
              {trialSchoolCount}
            </p>
          </div>
          <div className="rounded-2xl border border-rose-100/80 bg-rose-50/80 p-4">
            <p className="text-sm text-slate-500">Schools with open support</p>
            <p className="mt-2 text-3xl font-bold text-rose-700">
              {schoolsWithSupport}
            </p>
          </div>
        </div>
      </div>

      {loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="surface-panel p-4">
          <p className="eyebrow-label">Outstanding balance coverage</p>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {schoolsWithOutstandingBalances} school
            {schoolsWithOutstandingBalances === 1 ? "" : "s"} currently show an
            outstanding balance.
          </p>
        </div>
        <div className="surface-panel p-4">
          <p className="eyebrow-label">Recent ticket tracking</p>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            Recent ticket totals are sourced from support tickets updated in the
            last 30 days.
          </p>
        </div>
        <div className="surface-panel p-4">
          <p className="eyebrow-label">Data source</p>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            This page refreshes directly from school, billing, payment, and support
            endpoints.
          </p>
        </div>
      </div>

      {profiles.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 items-start">
          {profiles.map((profile) => (
            <div key={profile.id} className="surface-card p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {profile.name}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone[profile.status]}`}
                    >
                      {profile.status}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      {profile.code}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    Updated {formatDate(profile.updatedAt)}
                  </p>
                  {profile.adminName || profile.adminEmail ? (
                    <p className="mt-2 text-sm text-slate-500">
                      {profile.adminName || "Primary admin"}
                      {profile.adminEmail ? ` • ${profile.adminEmail}` : ""}
                    </p>
                  ) : null}
                </div>
                <div className="surface-panel px-4 py-3">
                  <p className="eyebrow-label">Trial window</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {profile.status === "trial"
                      ? `${formatDate(profile.trialStartsAt)} to ${formatDate(
                          profile.trialEndsAt
                        )}`
                      : "Not in trial"}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MetricCard label="Students" value={profile.studentCount.toString()} />
                <MetricCard
                  label="Payment accounts"
                  value={profile.paymentAccountCount.toString()}
                />
                <MetricCard
                  label="Up to date payments"
                  value={profile.upToDatePaymentCount.toString()}
                />
                <MetricCard
                  label="Collections"
                  value={`R${profile.collections.toLocaleString()}`}
                />
                <MetricCard
                  label="Outstanding"
                  value={`R${profile.outstandingBalance.toLocaleString()}`}
                />
                <MetricCard
                  label="Open support"
                  value={profile.openSupportCount.toString()}
                />
                <MetricCard
                  label="Recent tickets"
                  value={profile.recentTicketCount.toString()}
                />
                <MetricCard
                  label="Trial days"
                  value={profile.trialDays.toString()}
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="eyebrow-label">School record</p>
                  <p className="mt-2 text-sm text-slate-600">
                    Created {formatDate(profile.createdAt)} and last updated{" "}
                    {formatDate(profile.updatedAt)}.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="eyebrow-label">Latest collection</p>
                  <p className="mt-2 text-sm text-slate-600">
                    {profile.lastCollectionAt
                      ? `Most recent paid activity on ${formatDate(
                          profile.lastCollectionAt
                        )}.`
                      : "No paid collection activity linked yet."}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="surface-card border-dashed p-8 text-center text-sm text-slate-500">
          No live school records are available yet.
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-panel p-4">
      <p className="eyebrow-label">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
