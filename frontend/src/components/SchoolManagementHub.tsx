import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Building2,
  Clock3,
  GraduationCap,
  Headphones,
  LayoutGrid,
  Rows3,
  Search,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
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

type StatusFilter = "all" | SchoolManagementProfile["status"];
type SortOption = "priority" | "recent" | "outstanding" | "name";
type ViewMode = "board" | "cards";
type FocusMode = "all" | "action" | "linkage" | "trial" | "healthy";

const statusTone = {
  active: "bg-emerald-50 text-emerald-700",
  trial: "bg-amber-50 text-amber-700",
  suspended: "bg-rose-50 text-rose-700",
} as const;

const activityStateTone = {
  connected: "bg-emerald-50 text-emerald-700",
  partial: "bg-amber-50 text-amber-700",
  unlinked: "bg-slate-100 text-slate-600",
} as const;

const activityStateLabel = {
  connected: "Fully linked",
  partial: "Partial linkage",
  unlinked: "Awaiting linkage",
} as const;

const riskTone = {
  action: "bg-rose-50 text-rose-700",
  linkage: "bg-amber-50 text-amber-700",
  monitor: "bg-blue-50 text-blue-700",
  healthy: "bg-emerald-50 text-emerald-700",
} as const;

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString() : "Not available";

const formatRefreshLabel = (value: number | null) => {
  if (!value) {
    return "Waiting for live refresh";
  }

  const elapsedMinutes = Math.max(
    0,
    Math.floor((Date.now() - value) / (60 * 1000))
  );

  if (elapsedMinutes < 1) {
    return "Refreshed just now";
  }

  if (elapsedMinutes === 1) {
    return "Refreshed 1 min ago";
  }

  return `Refreshed ${elapsedMinutes} mins ago`;
};

const formatCurrency = (value: number) => `R${value.toLocaleString()}`;

const toTimestamp = (value: string | null) =>
  value ? new Date(value).getTime() : 0;

const daysUntil = (value: string | null) => {
  if (!value) {
    return Number.POSITIVE_INFINITY;
  }

  const target = new Date(value);
  const current = new Date();
  target.setHours(0, 0, 0, 0);
  current.setHours(0, 0, 0, 0);

  return Math.floor((target.getTime() - current.getTime()) / (24 * 60 * 60 * 1000));
};

const getLastActivityLabel = (profile: SchoolManagementProfile) => {
  const lastCollectionTimestamp = toTimestamp(profile.lastCollectionAt);
  const updatedTimestamp = toTimestamp(profile.updatedAt);

  if (lastCollectionTimestamp > updatedTimestamp) {
    return `Collection ${formatDate(profile.lastCollectionAt)}`;
  }

  return `Updated ${formatDate(profile.updatedAt)}`;
};

const getRiskMeta = (profile: SchoolManagementProfile) => {
  if (profile.outstandingBalance > 0 || profile.openSupportCount > 0) {
    return {
      label: "Action needed",
      tone: riskTone.action,
      rank: 4,
    };
  }

  if (profile.activityState === "unlinked") {
    return {
      label: "Linkage gap",
      tone: riskTone.linkage,
      rank: 3,
    };
  }

  if (profile.activityState === "partial" || profile.status === "trial") {
    return {
      label: "Monitor",
      tone: riskTone.monitor,
      rank: 2,
    };
  }

  return {
    label: "Healthy",
    tone: riskTone.healthy,
    rank: 1,
  };
};

const getNextStep = (profile: SchoolManagementProfile) => {
  if (profile.outstandingBalance > 0) {
    return {
      label: "Review outstanding balance",
      note: "Collections follow-up should happen before the balance ages further.",
    };
  }

  if (profile.openSupportCount > 0) {
    return {
      label: "Resolve support backlog",
      note: "An active support issue is still open against this school.",
    };
  }

  if (profile.activityState === "unlinked") {
    return {
      label: "Complete school linkage",
      note: "Learner, payment, or support records are still disconnected.",
    };
  }

  const remainingTrialDays = daysUntil(profile.trialEndsAt);

  if (
    profile.status === "trial" &&
    remainingTrialDays >= 0 &&
    remainingTrialDays <= 7
  ) {
    return {
      label: "Prepare trial conversion",
      note: `Trial ends in ${remainingTrialDays} day${
        remainingTrialDays === 1 ? "" : "s"
      }.`,
    };
  }

  if (profile.activityState === "partial") {
    return {
      label: "Finish data mapping",
      note: "This school has some live activity, but the record set is incomplete.",
    };
  }

  return {
    label: "Routine monitoring",
    note: "Signals are healthy enough to stay in the normal operating flow.",
  };
};

const getRowTint = (profile: SchoolManagementProfile) => {
  const risk = getRiskMeta(profile).label;

  if (risk === "Action needed") {
    return "bg-rose-50/45 hover:bg-rose-50";
  }

  if (risk === "Linkage gap") {
    return "bg-amber-50/35 hover:bg-amber-50";
  }

  return "hover:bg-slate-50";
};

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
  const [lastRefreshedAt, setLastRefreshedAt] = useState<number | null>(
    initialProfiles.length > 0 ? Date.now() : null
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("priority");
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [focusMode, setFocusMode] = useState<FocusMode>("all");
  const [focusedProfileId, setFocusedProfileId] = useState<string | null>(null);
  const cardsSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setProfiles(initialProfiles);
    setLastRefreshedAt(initialProfiles.length > 0 ? Date.now() : null);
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
        setLastRefreshedAt(Date.now());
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

  useEffect(() => {
    if (viewMode !== "cards" || !focusedProfileId) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      const focusedCard = document.getElementById(`school-detail-${focusedProfileId}`);
      const target = focusedCard ?? cardsSectionRef.current;

      if (!target) {
        return;
      }

      target.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [viewMode, focusedProfileId, searchTerm, statusFilter, focusMode, sortBy]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setLoadError(null);

    try {
      const nextProfiles = await fetchSchoolProfiles();
      setProfiles(nextProfiles);
      setLastRefreshedAt(Date.now());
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

  const focusSchool = (profile: SchoolManagementProfile) => {
    setFocusedProfileId(profile.id);
    setSearchTerm(profile.name);
    setStatusFilter("all");
    setFocusMode("all");
    setViewMode("cards");
  };

  const trialSchoolCount = profiles.filter((profile) => profile.status === "trial").length;
  const schoolsWithSupport = profiles.filter(
    (profile) => profile.openSupportCount > 0
  ).length;
  const fullyLinkedSchoolCount = profiles.filter(
    (profile) => profile.activityState === "connected"
  ).length;
  const partiallyLinkedSchoolCount = profiles.filter(
    (profile) => profile.activityState === "partial"
  ).length;
  const unlinkedSchoolCount = profiles.filter(
    (profile) => profile.activityState === "unlinked"
  ).length;
  const learnerLinkedSchoolCount = profiles.filter(
    (profile) => profile.dataSignals.hasLearnerData
  ).length;
  const paymentLinkedSchoolCount = profiles.filter(
    (profile) => profile.dataSignals.hasPaymentData
  ).length;
  const schoolsNeedingActionCount = profiles.filter(
    (profile) => getRiskMeta(profile).label === "Action needed"
  ).length;
  const linkageReviewCount = profiles.filter(
    (profile) => profile.activityState !== "connected"
  ).length;
  const trialsEndingSoonCount = profiles.filter((profile) => {
    if (profile.status !== "trial") {
      return false;
    }

    const remainingDays = daysUntil(profile.trialEndsAt);
    return remainingDays >= 0 && remainingDays <= 7;
  }).length;
  const healthySchoolCount = profiles.filter(
    (profile) => getRiskMeta(profile).label === "Healthy"
  ).length;

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredProfiles = profiles.filter((profile) => {
    const matchesSearch =
      normalizedSearch.length === 0 ||
      profile.name.toLowerCase().includes(normalizedSearch) ||
      profile.code.toLowerCase().includes(normalizedSearch) ||
      profile.adminName?.toLowerCase().includes(normalizedSearch) ||
      profile.adminEmail?.toLowerCase().includes(normalizedSearch);

    const matchesStatus =
      statusFilter === "all" || profile.status === statusFilter;

    const remainingTrialDays = daysUntil(profile.trialEndsAt);

    const matchesFocus =
      focusMode === "all" ||
      (focusMode === "action" && getRiskMeta(profile).label === "Action needed") ||
      (focusMode === "linkage" && profile.activityState !== "connected") ||
      (focusMode === "trial" &&
        profile.status === "trial" &&
        remainingTrialDays >= 0 &&
        remainingTrialDays <= 7) ||
      (focusMode === "healthy" && getRiskMeta(profile).label === "Healthy");

    return matchesSearch && matchesStatus && matchesFocus;
  });

  const sortProfiles = (items: SchoolManagementProfile[]) =>
    [...items].sort((left, right) => {
      if (sortBy === "name") {
        return left.name.localeCompare(right.name);
      }

      if (sortBy === "outstanding") {
        return (
          right.outstandingBalance - left.outstandingBalance ||
          getRiskMeta(right).rank - getRiskMeta(left).rank ||
          toTimestamp(right.updatedAt) - toTimestamp(left.updatedAt)
        );
      }

      if (sortBy === "recent") {
        return (
          toTimestamp(right.updatedAt) - toTimestamp(left.updatedAt) ||
          getRiskMeta(right).rank - getRiskMeta(left).rank
        );
      }

      return (
        getRiskMeta(right).rank - getRiskMeta(left).rank ||
        right.outstandingBalance - left.outstandingBalance ||
        toTimestamp(right.updatedAt) - toTimestamp(left.updatedAt)
      );
    });

  const displayedProfiles = sortProfiles(filteredProfiles);
  const priorityProfiles = sortProfiles(profiles).slice(0, 3);

  const focusOptions: Array<{
    id: FocusMode;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "All schools", count: profiles.length },
    { id: "action", label: "Needs action", count: schoolsNeedingActionCount },
    { id: "linkage", label: "Linkage gaps", count: linkageReviewCount },
    { id: "trial", label: "Trials ending", count: trialsEndingSoonCount },
    { id: "healthy", label: "Healthy", count: healthySchoolCount },
  ];

  return (
    <div className="space-y-6">
      <div className="surface-card relative overflow-hidden p-6 md:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(191,219,254,0.28),transparent_38%),radial-gradient(circle_at_85%_15%,rgba(187,247,208,0.22),transparent_28%),linear-gradient(135deg,rgba(255,255,255,0.92),rgba(248,250,252,0.96))]" />
        <div className="pointer-events-none absolute -right-10 top-0 h-44 w-44 rounded-full bg-emerald-200/20 blur-3xl" />
        <div className="pointer-events-none absolute left-0 top-8 h-36 w-36 rounded-full bg-sky-200/25 blur-3xl" />

        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="surface-chip">Operator board</span>
              <span className="surface-chip">{formatRefreshLabel(lastRefreshedAt)}</span>
              {isRefreshing ? <span className="surface-chip">Refreshing</span> : null}
            </div>
            <div className="mt-4 flex items-start gap-3">
              <div className="rounded-2xl border border-white/70 bg-white/75 p-3 text-slate-700 shadow-sm">
                <Building2 size={24} />
              </div>
              <div>
                <span className="eyebrow-label">Schools</span>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                  School Command Deck
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                  A faster operating view for school health, linkage confidence,
                  and what should happen next.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="surface-chip">
                Learner data {learnerLinkedSchoolCount}/{profiles.length}
              </span>
              <span className="surface-chip">
                Payment links {paymentLinkedSchoolCount}/{profiles.length}
              </span>
              <span className="surface-chip">
                Partial linkage {partiallyLinkedSchoolCount}
              </span>
              <span className="surface-chip">
                Awaiting linkage {unlinkedSchoolCount}
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:w-[34rem]">
            <HeroStat
              label="Immediate action"
              value={schoolsNeedingActionCount}
              note="Schools with open support or outstanding balances."
              tone="bg-rose-50/85 text-rose-700"
            />
            <HeroStat
              label="Fully linked"
              value={fullyLinkedSchoolCount}
              note="Schools with learner, payment, and support signals aligned."
              tone="bg-emerald-50/85 text-emerald-700"
            />
            <HeroStat
              label="Linkage review"
              value={linkageReviewCount}
              note="Schools still missing full record coverage."
              tone="bg-amber-50/85 text-amber-700"
            />
            <HeroStat
              label="Trials ending soon"
              value={trialsEndingSoonCount}
              note="Trial schools ending in the next 7 days."
              tone="bg-sky-50/85 text-sky-700"
            />
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              void handleRefresh();
            }}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/92 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Activity size={16} />
            Refresh portfolio
          </button>
          <p className="text-sm text-slate-500">
            Zero values are now explained as missing linkage or true inactivity,
            rather than left ambiguous.
          </p>
        </div>
      </div>

      {loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="surface-card p-6 xl:col-span-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow-label">Action Queue</span>
              <h3 className="mt-2 text-xl font-bold text-slate-900">
                Highest priority schools
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                The first places an operator should look right now.
              </p>
            </div>
            <p className="text-sm text-slate-500">
              Ranked by risk, outstanding value, and most recent activity.
            </p>
          </div>

          <div className="mt-5 space-y-3">
            {priorityProfiles.map((profile) => {
              const risk = getRiskMeta(profile);
              const nextStep = getNextStep(profile);

              return (
                <div
                  key={profile.id}
                  className="surface-panel flex flex-col gap-4 px-4 py-4 lg:flex-row lg:items-start lg:justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {profile.name}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone[profile.status]}`}
                      >
                        {profile.status}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${risk.tone}`}
                      >
                        {risk.label}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <SignalStat
                        icon={<Wallet size={16} />}
                        label="Outstanding"
                        value={formatCurrency(profile.outstandingBalance)}
                      />
                      <SignalStat
                        icon={<Headphones size={16} />}
                        label="Open support"
                        value={profile.openSupportCount.toString()}
                      />
                      <SignalStat
                        icon={<Clock3 size={16} />}
                        label="Last activity"
                        value={getLastActivityLabel(profile)}
                      />
                    </div>

                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {nextStep.label}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {nextStep.note}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => focusSchool(profile)}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    Open details
                    <ArrowUpRight size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface-card p-6 xl:col-span-4">
          <span className="eyebrow-label">Coverage Readout</span>
          <h3 className="mt-2 text-xl font-bold text-slate-900">
            Data confidence
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Keep the numbers trustworthy by checking what is truly linked.
          </p>

          <div className="mt-5 space-y-3">
            <InsightRow
              icon={<GraduationCap size={16} />}
              label="Learner coverage"
              value={`${learnerLinkedSchoolCount}/${profiles.length}`}
              note="Schools with billing learners attached."
            />
            <InsightRow
              icon={<Wallet size={16} />}
              label="Payment coverage"
              value={`${paymentLinkedSchoolCount}/${profiles.length}`}
              note="Schools currently contributing payment signals."
            />
            <InsightRow
              icon={<Headphones size={16} />}
              label="Linked support"
              value={schoolsWithSupport.toString()}
              note="Schools with mapped support activity."
            />
            <InsightRow
              icon={<Activity size={16} />}
              label="Trial portfolio"
              value={trialSchoolCount.toString()}
              note="Schools still in the trial stage."
            />
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
            <p className="text-sm font-semibold text-slate-900">
              {profiles.length === 0
                ? "Waiting for school records from the live endpoints."
                : `${partiallyLinkedSchoolCount + unlinkedSchoolCount} school${
                    partiallyLinkedSchoolCount + unlinkedSchoolCount === 1
                      ? ""
                      : "s"
                  } still have incomplete learner, payment, or support linkage.`}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              This page refreshes from live school, billing, payment, and support
              endpoints every 60 seconds.
            </p>
          </div>
        </div>
      </div>

      <div className="surface-card p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <span className="eyebrow-label">Operator Controls</span>
            <h3 className="mt-2 text-xl font-bold text-slate-900">
              Work the portfolio
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Search, focus, and switch between the board view and detailed school
              cards.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:min-w-[48rem]">
            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                <Search size={13} />
                Search
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="School, code, or admin"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
              />
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                <SlidersHorizontal size={13} />
                Status
              </span>
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="suspended">Suspended</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                <Activity size={13} />
                Sort by
              </span>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortOption)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
              >
                <option value="priority">Priority</option>
                <option value="recent">Most recent update</option>
                <option value="outstanding">Outstanding balance</option>
                <option value="name">Name</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            {focusOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFocusMode(option.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  focusMode === option.id
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                {option.label}
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    focusMode === option.id
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {option.count}
                </span>
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1">
            <ViewButton
              active={viewMode === "board"}
              icon={<Rows3 size={15} />}
              label="Board"
              onClick={() => setViewMode("board")}
            />
            <ViewButton
              active={viewMode === "cards"}
              icon={<LayoutGrid size={15} />}
              label="Cards"
              onClick={() => setViewMode("cards")}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
          <p>
            Showing {displayedProfiles.length} of {profiles.length} schools.
          </p>
          <p>
            {viewMode === "board"
              ? "Board view is optimized for quick comparison and triage."
              : "Card view keeps the same filters while exposing full school detail."}
          </p>
        </div>
      </div>

      {displayedProfiles.length === 0 ? (
        <div className="surface-card border-dashed p-8 text-center text-sm text-slate-500">
          {profiles.length === 0
            ? "No live school records are available yet."
            : "No schools match the current search and filter settings."}
        </div>
      ) : null}

      {displayedProfiles.length > 0 && viewMode === "board" ? (
        <div className="surface-card overflow-hidden p-0">
          <div className="border-b border-slate-200 px-6 py-5">
            <span className="eyebrow-label">Board View</span>
            <h3 className="mt-2 text-xl font-bold text-slate-900">
              Portfolio comparison table
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Risk-ordered school comparison with quick actions to jump into detail.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1160px]">
              <thead className="border-b border-slate-200 bg-slate-50/95">
                <tr>
                  <th className="px-4 py-4 text-left text-sm font-semibold text-slate-700">
                    School
                  </th>
                  <th className="px-4 py-4 text-left text-sm font-semibold text-slate-700">
                    Status
                  </th>
                  <th className="px-4 py-4 text-left text-sm font-semibold text-slate-700">
                    Signals
                  </th>
                  <th className="px-4 py-4 text-right text-sm font-semibold text-slate-700">
                    Students
                  </th>
                  <th className="px-4 py-4 text-right text-sm font-semibold text-slate-700">
                    Payment Accounts
                  </th>
                  <th className="px-4 py-4 text-right text-sm font-semibold text-slate-700">
                    Outstanding
                  </th>
                  <th className="px-4 py-4 text-right text-sm font-semibold text-slate-700">
                    Open Support
                  </th>
                  <th className="px-4 py-4 text-left text-sm font-semibold text-slate-700">
                    Next Move
                  </th>
                  <th className="px-4 py-4 text-left text-sm font-semibold text-slate-700">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {displayedProfiles.map((profile) => {
                  const risk = getRiskMeta(profile);
                  const nextStep = getNextStep(profile);
                  const trialDaysLeft = daysUntil(profile.trialEndsAt);

                  return (
                    <tr
                      key={profile.id}
                      className={`transition-colors ${getRowTint(profile)}`}
                    >
                      <td className="px-4 py-4 align-top">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              {profile.name}
                            </p>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                              {profile.code}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {profile.adminName || "Primary admin"}
                            {profile.adminEmail ? ` • ${profile.adminEmail}` : ""}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-col gap-2">
                          <span
                            className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone[profile.status]}`}
                          >
                            {profile.status}
                          </span>
                          <span
                            className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${risk.tone}`}
                          >
                            {risk.label}
                          </span>
                          {profile.status === "trial" && trialDaysLeft !== Number.POSITIVE_INFINITY ? (
                            <p className="text-xs text-slate-500">
                              {trialDaysLeft >= 0
                                ? `${trialDaysLeft} day${
                                    trialDaysLeft === 1 ? "" : "s"
                                  } left in trial`
                                : "Trial window ended"}
                            </p>
                          ) : (
                            <p className="text-xs text-slate-500">
                              {getLastActivityLabel(profile)}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-2">
                          <span
                            className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              activityStateTone[profile.activityState]
                            }`}
                          >
                            {activityStateLabel[profile.activityState]}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            <SignalPill
                              active={profile.dataSignals.hasLearnerData}
                              label="Learners"
                            />
                            <SignalPill
                              active={profile.dataSignals.hasPaymentData}
                              label="Payments"
                            />
                            <SignalPill
                              active={profile.dataSignals.hasSupportData}
                              label="Support"
                            />
                          </div>
                          <p className="max-w-[16rem] text-xs text-slate-500">
                            {profile.coverageNote}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right align-top text-sm font-semibold text-slate-900">
                        {profile.studentCount}
                      </td>
                      <td className="px-4 py-4 text-right align-top text-sm font-semibold text-slate-900">
                        {profile.paymentAccountCount}
                      </td>
                      <td className="px-4 py-4 text-right align-top text-sm font-semibold text-slate-900">
                        {formatCurrency(profile.outstandingBalance)}
                      </td>
                      <td className="px-4 py-4 text-right align-top text-sm font-semibold text-slate-900">
                        {profile.openSupportCount}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <p className="text-sm font-medium text-slate-900">
                          {nextStep.label}
                        </p>
                        <p className="mt-1 max-w-[15rem] text-xs text-slate-500">
                          {nextStep.note}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <button
                          type="button"
                          onClick={() => focusSchool(profile)}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          View card
                          <ArrowUpRight size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {displayedProfiles.length > 0 && viewMode === "cards" ? (
        <div ref={cardsSectionRef} className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow-label">Card View</span>
              <h3 className="mt-2 text-xl font-bold text-slate-900">
                {focusedProfileId ? "Focused school detail" : "Detailed school cards"}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {focusedProfileId
                  ? "The selected school is pinned into view below."
                  : "Deep per-school detail using the same filters as the operator board."}
              </p>
            </div>
            {(searchTerm ||
              focusMode !== "all" ||
              statusFilter !== "all" ||
              focusedProfileId) && (
              <button
                type="button"
                onClick={() => {
                  setFocusedProfileId(null);
                  setSearchTerm("");
                  setStatusFilter("all");
                  setFocusMode("all");
                }}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Clear focus
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
            {displayedProfiles.map((profile) => (
              <div
                key={profile.id}
                id={`school-detail-${profile.id}`}
                className={`surface-card p-6 transition ${
                  focusedProfileId === profile.id
                    ? "ring-2 ring-slate-900/12 shadow-[0_28px_65px_-42px_rgba(15,23,42,0.42)]"
                    : ""
                }`}
              >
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
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          activityStateTone[profile.activityState]
                        }`}
                      >
                        {activityStateLabel[profile.activityState]}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      Updated {formatDate(profile.updatedAt)}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">{profile.coverageNote}</p>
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

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <SignalPill
                    active={profile.dataSignals.hasLearnerData}
                    label="Learners"
                  />
                  <SignalPill
                    active={profile.dataSignals.hasPaymentData}
                    label="Payments"
                  />
                  <SignalPill
                    active={profile.dataSignals.hasSupportData}
                    label="Support"
                  />
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <MetricCard
                    label="Students"
                    value={profile.studentCount.toString()}
                    note={
                      profile.dataSignals.hasLearnerData
                        ? "Learner records are linked to this school."
                        : "No linked learners yet."
                    }
                  />
                  <MetricCard
                    label="Payment accounts"
                    value={profile.paymentAccountCount.toString()}
                    note={
                      profile.dataSignals.hasPaymentData
                        ? "Live payment accounts are linked to this school."
                        : "No school-linked payment records yet."
                    }
                  />
                  <MetricCard
                    label="Up to date payments"
                    value={profile.upToDatePaymentCount.toString()}
                    note={
                      profile.dataSignals.hasPaymentData
                        ? "Current count is based on linked payment statuses."
                        : "Awaiting payment linkage."
                    }
                  />
                  <MetricCard
                    label="Collections"
                    value={formatCurrency(profile.collections)}
                    note={
                      profile.dataSignals.hasPaymentData
                        ? "Collections only include linked school payments."
                        : "Collections stay at zero until school payment links exist."
                    }
                  />
                  <MetricCard
                    label="Outstanding"
                    value={formatCurrency(profile.outstandingBalance)}
                    note={
                      profile.dataSignals.hasPaymentData
                        ? "Outstanding balance is based on linked payment accounts."
                        : "Payment linkage is incomplete for this school."
                    }
                  />
                  <MetricCard
                    label="Open support"
                    value={profile.openSupportCount.toString()}
                    note={
                      profile.dataSignals.hasSupportData
                        ? "Open tickets are linked through the school admin account."
                        : "No school-linked support activity yet."
                    }
                  />
                  <MetricCard
                    label="Recent tickets"
                    value={profile.recentTicketCount.toString()}
                    note={
                      profile.dataSignals.hasSupportData
                        ? "Counts are based on tickets updated in the last 30 days."
                        : "Recent ticket activity is waiting for school linkage."
                    }
                  />
                  <MetricCard
                    label="Trial days"
                    value={profile.trialDays.toString()}
                    note="Trial length configured on the school account."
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
                        : "No collections recorded yet."}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {!profile.dataSignals.hasPaymentData
                        ? "No payment accounts are linked to this school yet."
                        : !profile.lastCollectionAt
                        ? "Payment accounts are linked, but no paid collection activity has been recorded yet."
                        : "Latest paid collection recorded against a linked payment account."}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function HeroStat({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: number;
  note: string;
  tone: string;
}) {
  return (
    <div
      className={`rounded-[22px] border border-white/75 p-4 shadow-[0_18px_45px_-34px_rgba(15,23,42,0.28)] ${tone}`}
    >
      <p className="text-sm">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs opacity-80">{note}</p>
    </div>
  );
}

function SignalStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
      <div className="flex items-center gap-2 text-slate-500">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-[0.16em]">
          {label}
        </span>
      </div>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function InsightRow({
  icon,
  label,
  value,
  note,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4">
      <div className="rounded-xl bg-white p-2 text-slate-600 shadow-sm">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <span className="text-sm font-semibold text-slate-900">{value}</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">{note}</p>
      </div>
    </div>
  );
}

function ViewButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition ${
        active
          ? "bg-slate-900 text-white shadow-sm"
          : "text-slate-600 hover:bg-white hover:text-slate-900"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function SignalPill({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      {label}
    </span>
  );
}

function MetricCard({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="surface-panel p-4">
      <p className="eyebrow-label">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
      {note ? <p className="mt-1 text-xs text-slate-500">{note}</p> : null}
    </div>
  );
}
