import { useEffect, useState } from "react";
import {
  ApiError,
  getAllSupportTickets,
  getSupportTicketStatistics,
  updateSupportTicketStatus,
  type SupportTicketRecord,
  type SupportTicketStatistics,
  type SupportTicketStatus,
} from "../utils/api";

interface SupportOverviewProps {
  ticketStats: SupportTicketStatistics | null;
  tickets: SupportTicketRecord[];
  userRole?: "admin" | "sales" | "ops";
}

const statusTone = {
  Open: "bg-rose-50 text-rose-700",
  Pending: "bg-amber-50 text-amber-700",
  Resolved: "bg-emerald-50 text-emerald-700",
  Closed: "bg-slate-100 text-slate-700",
} as const;

async function fetchSupportOverviewData() {
  const [ticketResponse, ticketStats] = await Promise.all([
    getAllSupportTickets(),
    getSupportTicketStatistics(),
  ]);

  return {
    tickets: ticketResponse.data || [],
    ticketStats,
  };
}

function getNextSupportAction(
  status: SupportTicketStatus
): { label: string; nextStatus: SupportTicketStatus } | null {
  if (status === "Open" || status === "Pending") {
    return {
      label: "Mark resolved",
      nextStatus: "Resolved",
    };
  }

  if (status === "Resolved") {
    return {
      label: "Close ticket",
      nextStatus: "Closed",
    };
  }

  return null;
}

function sortTicketsByNewestActivity(tickets: SupportTicketRecord[]) {
  return [...tickets].sort(
    (left, right) =>
      new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime()
  );
}

export default function SupportOverview({
  ticketStats,
  tickets,
  userRole,
}: SupportOverviewProps) {
  const [liveTicketStats, setLiveTicketStats] =
    useState<SupportTicketStatistics | null>(ticketStats);
  const [liveTickets, setLiveTickets] = useState<SupportTicketRecord[]>(tickets);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [ticketActionInFlight, setTicketActionInFlight] = useState<string | null>(
    null
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  const canManageStatuses = userRole === "admin" || userRole === "ops";
  const sortedTickets = sortTicketsByNewestActivity(liveTickets);

  useEffect(() => {
    setLiveTicketStats(ticketStats);
  }, [ticketStats]);

  useEffect(() => {
    setLiveTickets(tickets);
  }, [tickets]);

  useEffect(() => {
    let isActive = true;

    const refreshSupportData = async () => {
      setIsRefreshing(true);
      setLoadError(null);

      try {
        const nextState = await fetchSupportOverviewData();

        if (!isActive) {
          return;
        }

        setLiveTickets(nextState.tickets);
        setLiveTicketStats(nextState.ticketStats);
      } catch (error) {
        if (!isActive) {
          return;
        }

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to refresh support tickets right now."
        );
      } finally {
        if (isActive) {
          setIsRefreshing(false);
        }
      }
    };

    void refreshSupportData();

    return () => {
      isActive = false;
    };
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setLoadError(null);

    try {
      const nextState = await fetchSupportOverviewData();
      setLiveTickets(nextState.tickets);
      setLiveTicketStats(nextState.ticketStats);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to refresh support tickets right now."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleTicketStatusUpdate = async (
    ticketId: string,
    nextStatus: SupportTicketStatus
  ) => {
    setTicketActionInFlight(ticketId);
    setLoadError(null);

    try {
      const updatedTicket = await updateSupportTicketStatus(ticketId, nextStatus);

      setLiveTickets((currentTickets) =>
        currentTickets.map((ticket) =>
          ticket.id === ticketId ? updatedTicket : ticket
        )
      );

      const refreshedStats = await getSupportTicketStatistics();
      setLiveTicketStats(refreshedStats);
    } catch (error) {
      const message =
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Unable to update the ticket status right now.";
      setLoadError(message);
    } finally {
      setTicketActionInFlight(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6">
        <span className="eyebrow-label">Customer Service</span>
        <h2 className="text-2xl font-bold text-slate-900">Support Overview</h2>
        <p className="mt-1 text-slate-500">
          Live support queue visibility with current ticket status and follow-up
          actions.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="surface-panel p-4">
            <p className="text-sm text-slate-500">Total tickets</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {liveTicketStats?.total_tickets ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-rose-100/80 bg-rose-50/80 p-4">
            <p className="text-sm text-slate-500">Open</p>
            <p className="mt-2 text-3xl font-bold text-rose-700">
              {liveTicketStats?.open_count ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-100/80 bg-amber-50/80 p-4">
            <p className="text-sm text-slate-500">Pending</p>
            <p className="mt-2 text-3xl font-bold text-amber-700">
              {liveTicketStats?.pending_count ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-100/80 bg-emerald-50/80 p-4">
            <p className="text-sm text-slate-500">Resolved / closed</p>
            <p className="mt-2 text-3xl font-bold text-emerald-700">
              {(liveTicketStats?.resolved_count ?? 0) +
                (liveTicketStats?.closed_count ?? 0)}
            </p>
          </div>
        </div>
      </div>

      <div className="surface-card p-6">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Support Tickets</h3>
            <p className="mt-1 text-sm text-slate-500">
              All recent tickets ordered by latest activity so new issues stay
              visible.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isRefreshing ? <span className="surface-chip">Refreshing</span> : null}
            <span className="surface-chip">
              {sortedTickets.length} {sortedTickets.length === 1 ? "ticket" : "tickets"}
            </span>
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

        {loadError ? (
          <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {loadError}
          </div>
        ) : null}

        {sortedTickets.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {sortedTickets.map((ticket) => {
              const nextAction = getNextSupportAction(ticket.status);
              const isUpdating = ticketActionInFlight === ticket.id;

              return (
                <div key={ticket.id} className="surface-panel p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-slate-900">
                        {ticket.subject}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">{ticket.category}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone[ticket.status]}`}
                    >
                      {ticket.status}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-slate-500">
                    {ticket.description}
                  </p>

                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-1 text-xs text-slate-400">
                      <div>{ticket.ticket_code || `#${ticket.seq}`}</div>
                      <div>
                        Updated {new Date(ticket.updated_at).toLocaleString()}
                      </div>
                    </div>

                    {canManageStatuses && nextAction ? (
                      <button
                        type="button"
                        onClick={() => {
                          void handleTicketStatusUpdate(
                            ticket.id,
                            nextAction.nextStatus
                          );
                        }}
                        disabled={isUpdating}
                        className="rounded-full border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isUpdating ? "Saving..." : nextAction.label}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="surface-panel border-dashed px-4 py-8 text-center text-sm text-slate-500">
            No support tickets have been returned yet.
          </div>
        )}
      </div>
    </div>
  );
}
